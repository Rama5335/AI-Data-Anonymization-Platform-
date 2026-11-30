"""Test for instructor test account creation and verification."""

import pytest


@pytest.fixture
def test_env(monkeypatch, tmp_path):
    """Set up clean test environment."""
    db = tmp_path / "instructor_test.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite+pysqlite:///{db}")
    monkeypatch.setenv("JWT_SECRET_KEY", "x" * 40)
    monkeypatch.setenv(
        "CREDENTIAL_ENCRYPTION_KEY",
        "O7ZpK9d3v8s2eRfTjYwHxLqBnVcMgUaI0pEhKlS9XzAo=",
    )
    monkeypatch.delenv("BOOTSTRAP_ADMIN_USERNAME", raising=False)
    monkeypatch.delenv("BOOTSTRAP_ADMIN_PASSWORD", raising=False)
    from app.core import config as cfg
    from app.database import session as sess

    cfg.get_settings.cache_clear()
    sess.get_engine.cache_clear()
    sess.get_session_factory.cache_clear()
    from app.models import Base
    Base.metadata.create_all(sess.get_engine())


def test_create_test_user_via_register(test_env):
    """Create test user 'Test öğrenci' via register endpoint."""
    from fastapi.testclient import TestClient
    from app.main import app
    
    client = TestClient(app)
    
    # Register the test user
    response = client.post(
        "/auth/register",
        json={
            "username": "Test öğrenci",
            "password": "Test1234",
        },
    )
    
    assert response.status_code == 201, response.text
    body = response.json()
    
    # Verify response
    assert body["username"] == "Test öğrenci"
    assert body["role"] == "user"
    assert body["is_active"] is True
    assert "id" in body
    assert "created_at" in body


def test_test_user_can_login(test_env):
    """Verify test user can log in successfully."""
    from fastapi.testclient import TestClient
    from app.main import app
    
    client = TestClient(app)
    
    # Create user first
    client.post(
        "/auth/register",
        json={
            "username": "Test öğrenci",
            "password": "Test1234",
        },
    )
    
    # Try to login
    response = client.post(
        "/auth/login",
        json={
            "username": "Test öğrenci",
            "password": "Test1234",
        },
    )
    
    assert response.status_code == 200, response.text
    body = response.json()
    
    # Verify token and user data
    assert body["token_type"] == "bearer"
    assert "access_token" in body
    assert body["expires_in"] > 0
    assert body["user"]["username"] == "Test öğrenci"
    assert body["user"]["role"] == "user"
    assert body["user"]["is_active"] is True


def test_test_user_has_normal_user_permissions(test_env):
    """Verify test user has normal user role, not admin."""
    from fastapi.testclient import TestClient
    from app.main import app
    
    client = TestClient(app)
    
    # Create and login as test user
    client.post(
        "/auth/register",
        json={
            "username": "Test öğrenci",
            "password": "Test1234",
        },
    )
    
    login_response = client.post(
        "/auth/login",
        json={
            "username": "Test öğrenci",
            "password": "Test1234",
        },
    )
    
    token = login_response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    
    # Test user should be able to access /users/me
    me_response = client.get("/users/me", headers=headers)
    assert me_response.status_code == 200
    assert me_response.json()["role"] == "user"
    
    # Test user should NOT be able to create other users (admin-only)
    create_user_response = client.post(
        "/users",
        headers=headers,
        json={
            "username": "another_user",
            "password": "Password1234",
            "role": "user",
        },
    )
    assert create_user_response.status_code == 403, "Normal user should not create users"


def test_username_with_space_is_supported(test_env):
    """Verify that usernames with spaces are supported."""
    from fastapi.testclient import TestClient
    from app.main import app
    
    client = TestClient(app)
    
    # Register user with space in username
    response = client.post(
        "/auth/register",
        json={
            "username": "User With Space",
            "password": "Password1234",
        },
    )
    
    assert response.status_code == 201
    assert response.json()["username"] == "User With Space"
    
    # Login should work
    login_response = client.post(
        "/auth/login",
        json={
            "username": "User With Space",
            "password": "Password1234",
        },
    )
    
    assert login_response.status_code == 200


def test_username_with_turkish_characters_is_supported(test_env):
    """Verify that Turkish characters (ö, ğ, etc.) are supported in username."""
    from fastapi.testclient import TestClient
    from app.main import app
    
    client = TestClient(app)
    
    # Register user with Turkish characters
    response = client.post(
        "/auth/register",
        json={
            "username": "Öğrenci Kullanıcı",
            "password": "Password1234",
        },
    )
    
    assert response.status_code == 201
    assert response.json()["username"] == "Öğrenci Kullanıcı"
    
    # Login should work
    login_response = client.post(
        "/auth/login",
        json={
            "username": "Öğrenci Kullanıcı",
            "password": "Password1234",
        },
    )
    
    assert login_response.status_code == 200
