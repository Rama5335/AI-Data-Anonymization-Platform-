"""Username rules, the session cookie and admin password resets."""

from datetime import datetime, timedelta, timezone

import jwt
import pytest
from fastapi.testclient import TestClient

from app.api.auth import SESSION_COOKIE
from app.core.config import get_settings
from app.database.session import session_scope
from app.main import app
from app.models.entities import AuditLog, User
from app.security.passwords import hash_password

NFC, NFD = "\u00d6zg\u00fcr", "O\u0308zgu\u0308r"


@pytest.fixture
def browser(app_env):
    """A client with its own cookie jar, like one browser."""
    with TestClient(app) as c:
        yield c


def _register(c, username, password="password-1"):
    return c.post("/auth/register", json={"username": username, "password": password})


def _login(c, username, password="password-1", **kw):
    return c.post("/auth/login", json={"username": username, "password": password}, **kw)


@pytest.mark.parametrize(
    "name", ["   ", "ab ", " ab", "\u00d6z", "O\u0308z", "a\u200bb\u200bc", "x" * 129, "\tab\n"]
)
def test_invalid_usernames_are_rejected_everywhere(browser, seed_user, auth_headers, name):
    admin, _ = seed_user("root", role="admin")
    assert _register(browser, name).status_code == 422
    r = browser.post(
        "/users", headers=auth_headers(admin), json={"username": name, "password": "password-1"}
    )
    assert r.status_code == 422


@pytest.mark.parametrize("name", ["abc", "x" * 128, "Test \u00f6\u011frenci"])
def test_valid_usernames_are_accepted(browser, name):
    r = _register(browser, name)
    assert r.status_code == 201 and r.json()["username"] == name


def test_unicode_forms_and_outer_spaces_are_one_user(browser):
    assert _register(browser, f"  {NFD} ").json()["username"] == NFC
    assert _register(browser, NFC).status_code == 409
    for typed in (NFC, NFD, f" {NFC} "):
        assert _login(browser, typed).status_code == 200


def test_accounts_created_before_the_rules_can_still_sign_in(browser):
    with session_scope() as session:
        session.add(User(username="ab ", password_hash=hash_password("password-1")))
        session.add(User(username=NFD, password_hash=hash_password("password-1")))
        session.commit()
    assert _login(browser, "ab ").status_code == 200
    assert _login(browser, NFD).status_code == 200


def test_refresh_restores_the_session_and_logout_ends_it(browser):
    _register(browser, "alice")
    assert browser.post("/auth/refresh").status_code == 401
    cookie = _login(browser, "alice").headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=strict" in cookie and "secure" not in cookie

    r = browser.post("/auth/refresh")
    assert r.status_code == 200 and r.json()["user"]["username"] == "alice"
    me = browser.get("/users/me", headers={"Authorization": f"Bearer {r.json()['access_token']}"})
    assert me.status_code == 200

    assert browser.post("/auth/logout").status_code == 204
    r = browser.post("/auth/refresh")
    assert (r.status_code, r.json()["code"]) == (401, "session_expired")


def test_cookie_is_secure_behind_https(browser):
    _register(browser, "alice")
    r = _login(browser, "alice", headers={"X-Forwarded-Proto": "https"})
    assert "secure" in r.headers["set-cookie"].lower()


def test_session_and_access_tokens_are_not_interchangeable(browser):
    _register(browser, "alice")
    access = _login(browser, "alice").json()["access_token"]
    session_token = browser.cookies[SESSION_COOKIE]
    r = browser.get("/users/me", headers={"Authorization": f"Bearer {session_token}"})
    assert r.status_code == 401
    browser.cookies.clear()
    r = browser.post("/auth/refresh", headers={"Cookie": f"{SESSION_COOKIE}={access}"})
    assert r.status_code == 401


def test_expired_or_forged_session_is_rejected(browser):
    _register(browser, "alice")
    _login(browser, "alice")
    secret = get_settings().jwt_secret_key.get_secret_value()
    claims = jwt.decode(browser.cookies[SESSION_COOKIE], secret, algorithms=["HS256"])
    browser.cookies.clear()
    old = {**claims, "exp": datetime.now(timezone.utc) - timedelta(minutes=1)}
    for token in (jwt.encode(old, secret), jwt.encode(claims, "y" * 40), "garbage"):
        r = browser.post("/auth/refresh", headers={"Cookie": f"{SESSION_COOKIE}={token}"})
        assert r.status_code == 401


def test_deactivated_user_cannot_refresh(browser):
    _register(browser, "alice")
    _login(browser, "alice")
    with session_scope() as session:
        session.query(User).filter_by(username="alice").one().is_active = False
        session.commit()
    assert browser.post("/auth/refresh").status_code == 401


def test_admin_resets_a_forgotten_password(browser, seed_user, auth_headers):
    admin, _ = seed_user("root", role="admin")
    user_id = _register(browser, "alice").json()["id"]
    _login(browser, "alice")

    url = f"/users/{user_id}/password"
    assert browser.post(url, json={"password": "new-pass-1"}).status_code == 401
    r = browser.post(url, headers=auth_headers(user_id), json={"password": "new-pass-1"})
    assert r.status_code == 403
    r = browser.post(url, headers=auth_headers(admin), json={"password": "short"})
    assert r.status_code == 422
    r = browser.post(url, headers=auth_headers(admin), json={"password": "new-pass-1"})
    assert r.status_code == 204

    # The old saved session and the old password stop working.
    assert browser.post("/auth/refresh").status_code == 401
    assert _login(browser, "alice").status_code == 401
    assert _login(browser, "alice", "new-pass-1").status_code == 200

    with session_scope() as session:
        row = session.query(AuditLog).filter_by(event_type="auth.password_reset").one()
        assert row.details == {"username": "alice"} and row.user_id == admin


def test_reset_for_unknown_user_is_404(browser, seed_user, auth_headers):
    admin, _ = seed_user("root", role="admin")
    r = browser.post(
        "/users/nope/password", headers=auth_headers(admin), json={"password": "new-pass-1"}
    )
    assert (r.status_code, r.json()["code"]) == (404, "user_not_found")


def test_user_list_is_admin_only_and_has_no_hashes(browser, seed_user, auth_headers):
    admin, _ = seed_user("root", role="admin")
    plain, _ = seed_user("alice")
    assert browser.get("/users", headers=auth_headers(plain)).status_code == 403
    r = browser.get("/users", headers=auth_headers(admin))
    assert [u["username"] for u in r.json()] == ["alice", "root"]
    assert "hash" not in r.text
