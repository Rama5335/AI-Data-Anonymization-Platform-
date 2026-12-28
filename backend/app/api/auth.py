"""Auth API (Item 1).

* ``POST /auth/login`` — verify password, issue JWT.
* ``POST /users`` — create a new user (admin-only by default; bootstrapping
  uses the first-ever-user path via ``BOOTSTRAP_ADMIN_USERNAME``).
* ``POST /auth/refresh`` — exchange the session cookie for a new JWT, so a
  page reload does not sign the user out.
* ``POST /auth/logout`` — clear the session cookie.
* ``GET  /users`` / ``POST /users/{id}/password`` — admin: list users and set
  a new password for someone who forgot theirs.
* ``GET  /users/me`` — return the current user.
"""

from __future__ import annotations

import os
from datetime import datetime
from typing import Annotated

import jwt
from fastapi import APIRouter, Depends, Request, Response, status
from pydantic import AfterValidator, BaseModel, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.api.errors import ApiError
from app.core.config import get_settings
from app.database.session import session_scope
from app.models.entities import User
from app.security.deps import get_current_user, require_role
from app.security.passwords import hash_password, verify_password
from app.security.tokens import (
    create_access_token,
    create_session_token,
    read_session_token,
    session_matches_password,
)
from app.security.usernames import normalize_username, validate_username

router = APIRouter(tags=["auth"])


SESSION_COOKIE = "anonymizer_session"


class CreateUserRequest(BaseModel):
    username: Annotated[str, AfterValidator(validate_username)]
    password: str = Field(min_length=8, max_length=256)
    role: str = Field(default="user", pattern="^(user|admin)$")


class ResetPasswordRequest(BaseModel):
    password: str = Field(min_length=8, max_length=256)


class LoginRequest(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    id: str
    username: str
    role: str
    is_active: bool
    created_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserOut


def _user_to_out(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        username=user.username,
        role=user.role,
        is_active=user.is_active,
        created_at=user.created_at,
    )


def _ensure_bootstrap_admin() -> None:
    """Ensure the operator-configured bootstrap admin is usable.

    When ``BOOTSTRAP_ADMIN_USERNAME`` and ``BOOTSTRAP_ADMIN_PASSWORD``
    are both set:

    * if the user does not exist yet, it is created as an active
      ``admin``;
    * if the user already exists but the configured password does not
      match the stored hash, the hash is updated.

    The second branch lets an operator recover from a mistyped or
    shell-mangled first-run bootstrap password without deleting the
    account. Existing users are never deleted or deactivated, and their
    role is never changed. Unset both variables after the first
    successful login; while they remain set they are the source of
    truth for this account's password.
    """
    username = os.environ.get("BOOTSTRAP_ADMIN_USERNAME")
    password = os.environ.get("BOOTSTRAP_ADMIN_PASSWORD")
    if not username or not password:
        return
    session = session_scope()
    try:
        existing = session.execute(
            select(User).where(User.username == username)
        ).scalar_one_or_none()
        if existing is None:
            session.add(
                User(
                    username=username,
                    password_hash=hash_password(password),
                    is_active=True,
                    role="admin",
                )
            )
            session.commit()
        elif not verify_password(password, existing.password_hash):
            existing.password_hash = hash_password(password)
            session.commit()
    finally:
        session.close()


def _audit_login(
    session,
    *,
    outcome: str,
    user_id: str | None,
    username: str,
    reason: str | None = None,
) -> None:
    """Record an authentication outcome; never raises over the login flow."""
    try:
        from app.agents.audit import AuditAgent

        AuditAgent(session).write(
            event_type="auth.login",
            outcome=outcome,
            user_id=user_id,
            details={"username": username, "reason": reason},
        )
    except Exception:  # noqa: BLE001 - audit trouble must not mask login behavior
        pass


def _find_user(session, username: str) -> User | None:
    """Find a user by the exact name, then by its normalized form.

    The exact lookup comes first so accounts created before names were
    normalized can still sign in.
    """
    for name in dict.fromkeys((username, normalize_username(username))):
        user = session.execute(select(User).where(User.username == name)).scalar_one_or_none()
        if user is not None:
            return user
    return None


def _is_https(request: Request) -> bool:
    forwarded = request.headers.get("x-forwarded-proto", "").split(",")[0].strip()
    return (forwarded or request.url.scheme) == "https"


def _access_token(user: User) -> TokenOut:
    settings = get_settings()
    token = create_access_token(
        subject=user.id,
        secret=settings.jwt_secret_key.get_secret_value(),
        expires_in_minutes=settings.jwt_access_token_minutes,
        algorithm=settings.jwt_algorithm,
    )
    return TokenOut(
        access_token=token,
        token_type="bearer",
        expires_in=settings.jwt_access_token_minutes * 60,
        user=_user_to_out(user),
    )


def _set_session_cookie(request: Request, response: Response, user: User) -> None:
    settings = get_settings()
    minutes = settings.session_hours * 60
    response.set_cookie(
        SESSION_COOKIE,
        create_session_token(
            user.id,
            user.password_hash,
            settings.jwt_secret_key.get_secret_value(),
            minutes,
            settings.jwt_algorithm,
        ),
        max_age=minutes * 60,
        httponly=True,
        samesite="strict",
        secure=_is_https(request),
        path="/",
    )


@router.post("/auth/login", response_model=TokenOut)
def login(req: LoginRequest, request: Request, response: Response) -> TokenOut:
    _ensure_bootstrap_admin()
    session = session_scope()
    try:
        user = _find_user(session, req.username)
        if (
            user is None
            or not user.is_active
            or not verify_password(req.password, user.password_hash)
        ):
            # Audit the failure (no password or hash ever recorded).
            _audit_login(
                session,
                outcome="failure",
                user_id=None,
                username=req.username,
                reason="invalid_credentials",
            )
            raise ApiError(
                status.HTTP_401_UNAUTHORIZED, "invalid_credentials", "Invalid credentials."
            )
        _audit_login(
            session,
            outcome="success",
            user_id=user.id,
            username=user.username,
        )
        _set_session_cookie(request, response, user)
        return _access_token(user)
    finally:
        session.close()


@router.post("/auth/refresh", response_model=TokenOut)
def refresh(request: Request) -> TokenOut:
    """Issue a new access token from the session cookie.

    The session's own end time is not extended.
    """
    expired = ApiError(status.HTTP_401_UNAUTHORIZED, "session_expired", "Session expired.")
    settings = get_settings()
    secret = settings.jwt_secret_key.get_secret_value()
    try:
        user_id, fingerprint = read_session_token(
            request.cookies.get(SESSION_COOKIE, ""), secret, settings.jwt_algorithm
        )
    except jwt.InvalidTokenError as exc:
        raise expired from exc
    session = session_scope()
    try:
        user = session.get(User, user_id)
        if (
            user is None
            or not user.is_active
            or not session_matches_password(fingerprint, user.password_hash, secret)
        ):
            raise expired
        return _access_token(user)
    finally:
        session.close()


@router.post("/auth/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(request: Request, response: Response) -> None:
    response.delete_cookie(
        SESSION_COOKIE, path="/", httponly=True, samesite="strict", secure=_is_https(request)
    )


@router.get("/users", response_model=list[UserOut])
def list_users(_admin: Annotated[User, Depends(require_role("admin"))]) -> list[UserOut]:
    session = session_scope()
    try:
        users = session.execute(select(User).order_by(User.username)).scalars()
        return [_user_to_out(user) for user in users]
    finally:
        session.close()


@router.post("/users/{user_id}/password", status_code=status.HTTP_204_NO_CONTENT)
def reset_password(
    user_id: str,
    req: ResetPasswordRequest,
    admin: Annotated[User, Depends(require_role("admin"))],
) -> None:
    """Set a new password for a user. Ends that user's saved sessions."""
    from app.agents.audit import AuditAgent

    session = session_scope()
    try:
        user = session.get(User, user_id)
        if user is None:
            raise ApiError(status.HTTP_404_NOT_FOUND, "user_not_found", "User not found.")
        user.password_hash = hash_password(req.password)
        username = user.username
        session.commit()
        AuditAgent(session).write(
            event_type="auth.password_reset",
            outcome="success",
            user_id=admin.id,
            details={"username": username},
        )
    finally:
        session.close()


@router.post("/users", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(
    req: CreateUserRequest,
    _admin: Annotated[User, Depends(require_role("admin"))],
) -> UserOut:
    session = session_scope()
    try:
        user = User(
            username=req.username,
            password_hash=hash_password(req.password),
            is_active=True,
            role=req.role,
        )
        session.add(user)
        try:
            session.commit()
        except IntegrityError as exc:
            session.rollback()
            raise ApiError(
                status.HTTP_409_CONFLICT,
                "username_taken",
                f"Username {req.username!r} already exists.",
            ) from exc
        session.refresh(user)
        try:
            from app.agents.audit import AuditAgent

            AuditAgent(session).write(
                event_type="auth.user_create",
                outcome="success",
                user_id=_admin.id,
                details={"username": user.username, "role": user.role},
            )
        except Exception:  # noqa: BLE001 - never mask user creation
            pass
        return _user_to_out(user)
    finally:
        session.close()


@router.post("/auth/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(req: CreateUserRequest) -> UserOut:
    """Public registration endpoint.

    Always assigns role="user" regardless of the request payload.
    Prevents duplicate usernames.
    """
    session = session_scope()
    try:
        # Force role to "user" for public registration
        user = User(
            username=req.username,
            password_hash=hash_password(req.password),
            is_active=True,
            role="user",  # Always "user" for public registration
        )
        session.add(user)
        try:
            session.commit()
        except IntegrityError as exc:
            session.rollback()
            raise ApiError(
                status.HTTP_409_CONFLICT,
                "username_taken",
                f"Username {req.username!r} already exists.",
            ) from exc
        session.refresh(user)
        try:
            from app.agents.audit import AuditAgent

            AuditAgent(session).write(
                event_type="auth.user_register",
                outcome="success",
                user_id=user.id,
                details={"username": user.username, "role": user.role},
            )
        except Exception:  # noqa: BLE001 - never mask user creation
            pass
        return _user_to_out(user)
    finally:
        session.close()


@router.get("/users/me", response_model=UserOut)
def get_me(user: Annotated[User, Depends(get_current_user)]) -> UserOut:
    return _user_to_out(user)
