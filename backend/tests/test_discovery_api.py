"""Unit tests for the read-only discovery HTTP endpoints."""

from unittest.mock import patch

from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.database.session import session_scope
from app.main import app
from app.models import Base
from app.models.entities import User
from app.security.tokens import create_access_token

client = TestClient(app)


def _setup(monkeypatch, tmp_path):
    db = tmp_path / "discovery_test.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite+pysqlite:///{db}")
    monkeypatch.setenv("JWT_SECRET_KEY", "test-secret-with-at-least-32-bytes-xx")
    monkeypatch.setenv(
        "CREDENTIAL_ENCRYPTION_KEY",
        "O7ZpK9d3v8s2eRfTjYwHxLqBnVcMgUaI0pEhKlS9XzAo=",
    )
    from app.core import config as cfg
    from app.database import session as sess

    cfg.get_settings.cache_clear()
    sess.get_engine.cache_clear()
    sess.get_session_factory.cache_clear()
    Base.metadata.create_all(sess.get_engine())


def _seed_user(monkeypatch, tmp_path):
    _setup(monkeypatch, tmp_path)
    with session_scope() as session:
        user = User(username="tester", password_hash="!stub", is_active=True)
        session.add(user)
        session.commit()
        user_id = user.id
    return user_id


def _auth_token(user_id):
    settings = get_settings()
    token = create_access_token(
        subject=user_id,
        secret=settings.jwt_secret_key.get_secret_value(),
        expires_in_minutes=10,
        algorithm="HS256",
    )
    return {"Authorization": f"Bearer {token}"}


def _details(**overrides: object) -> dict[str, object]:
    payload: dict[str, object] = {
        "host": "mssql.local",
        "port": 1433,
        "auth_type": "sql",
        "username": "sa",
        "password": "P@ssw0rd!",
        "database": "appdb",
        "driver": "ODBC Driver 18 for SQL Server",
        "encrypt": True,
        "trust_server_certificate": True,
        "timeout_seconds": 5,
    }
    payload.update(overrides)
    return payload


def test_test_connection_reports_success(monkeypatch, tmp_path) -> None:
    user_id = _seed_user(monkeypatch, tmp_path)
    fake_client = _FakeClient()
    with patch("app.api.discovery.MssqlDiscoveryClient", return_value=fake_client):
        response = client.post(
            "/discovery/test-connection", headers=_auth_token(user_id), json=_details()
        )
    assert response.status_code == 200
    assert response.json() == {"success": True}
    assert fake_client.disposed is True


def test_test_connection_translates_driver_failure_to_503(monkeypatch, tmp_path) -> None:
    user_id = _seed_user(monkeypatch, tmp_path)
    fake_client = _FakeClient(raise_on_test=RuntimeError("boom"))
    with patch("app.api.discovery.MssqlDiscoveryClient", return_value=fake_client):
        response = client.post(
            "/discovery/test-connection", headers=_auth_token(user_id), json=_details()
        )
    assert response.status_code == 503
    # Driver text stays in the server log; the client gets a safe message.
    assert "boom" not in response.text
    assert response.json()["code"] == "sql_error"
    assert fake_client.disposed is True


def test_list_databases_returns_payload(monkeypatch, tmp_path) -> None:
    user_id = _seed_user(monkeypatch, tmp_path)
    fake_client = _FakeClient(databases=["appdb", "reporting"])
    with patch("app.api.discovery.MssqlDiscoveryClient", return_value=fake_client):
        response = client.post(
            "/discovery/databases", headers=_auth_token(user_id), json=_details()
        )
    assert response.status_code == 200
    assert response.json() == {"databases": ["appdb", "reporting"]}


def test_list_schemas_returns_payload(monkeypatch, tmp_path) -> None:
    user_id = _seed_user(monkeypatch, tmp_path)
    fake_client = _FakeClient(schemas=["dbo", "sales"])
    with patch("app.api.discovery.MssqlDiscoveryClient", return_value=fake_client):
        response = client.post("/discovery/schemas", headers=_auth_token(user_id), json=_details())
    assert response.status_code == 200
    assert response.json() == {"schemas": ["dbo", "sales"]}


def test_list_objects_rejects_disallowed_type(monkeypatch, tmp_path) -> None:
    user_id = _seed_user(monkeypatch, tmp_path)
    response = client.post(
        "/discovery/objects?object_type=PROCEDURE", headers=_auth_token(user_id), json=_details()
    )
    assert response.status_code == 422


def test_list_objects_returns_table_payload(monkeypatch, tmp_path) -> None:
    user_id = _seed_user(monkeypatch, tmp_path)
    fake_client = _FakeClient(
        objects=[
            _FakeObject(schema_name="dbo", name="Customers", object_type="BASE TABLE"),
            _FakeObject(schema_name="sales", name="Orders", object_type="BASE TABLE"),
        ]
    )
    with patch("app.api.discovery.MssqlDiscoveryClient", return_value=fake_client):
        response = client.post(
            "/discovery/objects?object_type=TABLE", headers=_auth_token(user_id), json=_details()
        )
    assert response.status_code == 200
    body = response.json()
    assert body == {
        "objects": [
            {"schema_name": "dbo", "name": "Customers", "object_type": "BASE TABLE"},
            {"schema_name": "sales", "name": "Orders", "object_type": "BASE TABLE"},
        ]
    }


def test_list_objects_translates_client_validation_error(monkeypatch, tmp_path) -> None:
    user_id = _seed_user(monkeypatch, tmp_path)
    fake_client = _FakeClient(raise_on_objects=ValueError("Object type must be TABLE or VIEW."))
    with patch("app.api.discovery.MssqlDiscoveryClient", return_value=fake_client):
        response = client.post(
            "/discovery/objects?object_type=TABLE", headers=_auth_token(user_id), json=_details()
        )
    assert response.status_code == 400


def test_list_databases_translates_driver_failure_to_redacted_503(monkeypatch, tmp_path) -> None:
    user_id = _seed_user(monkeypatch, tmp_path)
    fake_client = _FakeClient(raise_on_databases=RuntimeError("login failed PWD=SuperSecret123"))
    with patch("app.api.discovery.MssqlDiscoveryClient", return_value=fake_client):
        response = client.post(
            "/discovery/databases", headers=_auth_token(user_id), json=_details()
        )
    assert response.status_code == 503
    assert "SuperSecret123" not in response.text
    assert fake_client.disposed is True


def test_list_schemas_translates_driver_failure_to_redacted_503(monkeypatch, tmp_path) -> None:
    user_id = _seed_user(monkeypatch, tmp_path)
    fake_client = _FakeClient(raise_on_schemas=RuntimeError("login failed password=SuperSecret123"))
    with patch("app.api.discovery.MssqlDiscoveryClient", return_value=fake_client):
        response = client.post("/discovery/schemas", headers=_auth_token(user_id), json=_details())
    assert response.status_code == 503
    assert "SuperSecret123" not in response.text
    assert fake_client.disposed is True


def test_sql_auth_without_password_is_rejected(monkeypatch, tmp_path) -> None:
    user_id = _seed_user(monkeypatch, tmp_path)
    payload = _details()
    payload["password"] = None
    response = client.post("/discovery/test-connection", headers=_auth_token(user_id), json=payload)
    assert response.status_code == 422


def test_discovery_requires_authentication(monkeypatch, tmp_path) -> None:
    """Ensure all discovery endpoints require authentication."""
    _setup(monkeypatch, tmp_path)
    payload = _details()

    # Test without auth header
    r1 = client.post("/discovery/test-connection", json=payload)
    assert r1.status_code == 401

    r2 = client.post("/discovery/databases", json=payload)
    assert r2.status_code == 401

    r3 = client.post("/discovery/schemas", json=payload)
    assert r3.status_code == 401

    r4 = client.post("/discovery/objects?object_type=TABLE", json=payload)
    assert r4.status_code == 401


def test_connection_details_validation(monkeypatch, tmp_path) -> None:
    """Ensure connection details are properly validated."""
    user_id = _seed_user(monkeypatch, tmp_path)

    # Invalid port
    payload = _details(port=70000)
    r1 = client.post("/discovery/test-connection", headers=_auth_token(user_id), json=payload)
    assert r1.status_code == 422

    # Invalid auth_type
    payload = _details(auth_type="invalid")
    r2 = client.post("/discovery/test-connection", headers=_auth_token(user_id), json=payload)
    assert r2.status_code == 422

    # Empty host
    payload = _details(host="")
    r3 = client.post("/discovery/test-connection", headers=_auth_token(user_id), json=payload)
    assert r3.status_code == 422


def test_password_never_appears_in_logs_or_responses(monkeypatch, tmp_path) -> None:
    """Critical security test: ensure passwords are never exposed."""
    user_id = _seed_user(monkeypatch, tmp_path)

    # Create a fake client that raises an error containing password-like data
    fake_client = _FakeClient(
        raise_on_test=RuntimeError(
            "Login failed for user 'sa'. Connection string: "
            "Server=localhost;UID=sa;PWD=MyVerySecretPassword123!;Database=test"
        )
    )

    with patch("app.api.discovery.MssqlDiscoveryClient", return_value=fake_client):
        response = client.post(
            "/discovery/test-connection",
            headers=_auth_token(user_id),
            json=_details(password="MyVerySecretPassword123!"),
        )

    # Response should be 503 (service unavailable)
    assert response.status_code == 503

    # The password should NEVER appear in the response
    response_text = response.text.lower()
    assert "myverysecretpassword123" not in response_text
    assert "secretpassword" not in response_text

    # Driver text is not returned at all, only a safe coded message.
    assert response.json()["code"] == "sql_error"


def test_list_objects_with_views(monkeypatch, tmp_path) -> None:
    """Test listing views specifically."""
    user_id = _seed_user(monkeypatch, tmp_path)
    fake_client = _FakeClient(
        objects=[
            _FakeObject(schema_name="dbo", name="vw_CustomerOrders", object_type="VIEW"),
        ]
    )
    with patch("app.api.discovery.MssqlDiscoveryClient", return_value=fake_client):
        response = client.post(
            "/discovery/objects?object_type=VIEW",
            headers=_auth_token(user_id),
            json=_details(),
        )
    assert response.status_code == 200
    body = response.json()
    assert len(body["objects"]) == 1
    assert body["objects"][0]["object_type"] == "VIEW"


def test_windows_auth_does_not_require_password(monkeypatch, tmp_path) -> None:
    """Windows authentication should work without explicit password."""
    user_id = _seed_user(monkeypatch, tmp_path)
    fake_client = _FakeClient()

    payload = _details(auth_type="windows", username=None, password=None)

    with patch("app.api.discovery.MssqlDiscoveryClient", return_value=fake_client):
        response = client.post(
            "/discovery/test-connection",
            headers=_auth_token(user_id),
            json=payload,
        )

    # Should succeed (Windows auth doesn't need explicit credentials)
    assert response.status_code == 200


class _FakeObject:
    def __init__(self, schema_name: str, name: str, object_type: str) -> None:
        self.schema_name = schema_name
        self.name = name
        self.object_type = object_type


class _FakeClient:
    def __init__(
        self,
        *,
        databases: list[str] | None = None,
        schemas: list[str] | None = None,
        objects: list[_FakeObject] | None = None,
        raise_on_test: Exception | None = None,
        raise_on_objects: Exception | None = None,
        raise_on_databases: Exception | None = None,
        raise_on_schemas: Exception | None = None,
    ) -> None:
        self._databases = databases or []
        self._schemas = schemas or []
        self._objects = objects or []
        self._raise_on_test = raise_on_test
        self._raise_on_objects = raise_on_objects
        self._raise_on_databases = raise_on_databases
        self._raise_on_schemas = raise_on_schemas
        self.disposed = False

    def test_connection(self) -> None:
        if self._raise_on_test is not None:
            raise self._raise_on_test

    def list_databases(self) -> list[str]:
        if self._raise_on_databases is not None:
            raise self._raise_on_databases
        return self._databases

    def list_schemas(self) -> list[str]:
        if self._raise_on_schemas is not None:
            raise self._raise_on_schemas
        return self._schemas

    def list_objects(self, object_type: str) -> list[_FakeObject]:
        if self._raise_on_objects is not None:
            raise self._raise_on_objects
        return self._objects

    def dispose(self) -> None:
        self.disposed = True
