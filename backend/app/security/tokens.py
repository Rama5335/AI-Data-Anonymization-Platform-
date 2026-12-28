"""JWT issue and verification helpers."""

import hashlib
import hmac
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt

# Marks the long-lived cookie token, so it can never be used as a bearer token.
_SESSION_TYPE = "session"


def create_access_token(
    subject: str, secret: str, expires_in_minutes: int, algorithm: str = "HS256"
) -> str:
    """Issue a signed, expiring access token for one application user."""
    if not subject:
        raise ValueError("Token subject must not be empty.")
    now = datetime.now(timezone.utc)
    payload: dict[str, Any] = {
        "sub": subject,
        "iat": now,
        "exp": now + timedelta(minutes=expires_in_minutes),
    }
    return jwt.encode(payload, secret, algorithm=algorithm)


def verify_access_token(token: str, secret: str, algorithm: str = "HS256") -> str:
    """Verify a token and return its subject."""
    payload = jwt.decode(token, secret, algorithms=[algorithm])
    if payload.get("typ") == _SESSION_TYPE:
        raise jwt.InvalidTokenError("A session token is not an access token.")
    subject = payload.get("sub")
    if not isinstance(subject, str) or not subject:
        raise jwt.InvalidTokenError("Token subject is missing.")
    return subject


def _password_fingerprint(password_hash: str, secret: str) -> str:
    return hmac.new(secret.encode(), password_hash.encode(), hashlib.sha256).hexdigest()[:32]


def create_session_token(
    subject: str,
    password_hash: str,
    secret: str,
    expires_in_minutes: int,
    algorithm: str = "HS256",
) -> str:
    """Issue the token kept in the HttpOnly session cookie.

    It is bound to the current password: changing or resetting the
    password ends every session that was opened with the old one.
    """
    now = datetime.now(timezone.utc)
    payload: dict[str, Any] = {
        "sub": subject,
        "typ": _SESSION_TYPE,
        "pwd": _password_fingerprint(password_hash, secret),
        "iat": now,
        "exp": now + timedelta(minutes=expires_in_minutes),
    }
    return jwt.encode(payload, secret, algorithm=algorithm)


def read_session_token(token: str, secret: str, algorithm: str = "HS256") -> tuple[str, str]:
    """Verify a session token and return ``(subject, password fingerprint)``."""
    payload = jwt.decode(token, secret, algorithms=[algorithm])
    subject, fingerprint = payload.get("sub"), payload.get("pwd")
    if payload.get("typ") != _SESSION_TYPE or not subject or not isinstance(fingerprint, str):
        raise jwt.InvalidTokenError("Not a session token.")
    return subject, fingerprint


def session_matches_password(fingerprint: str, password_hash: str, secret: str) -> bool:
    """True while the user's password is still the one the session began with."""
    return hmac.compare_digest(fingerprint, _password_fingerprint(password_hash, secret))
