"""Driver failures become safe, coded messages with the right status."""

from unittest.mock import patch

import pyodbc
import pytest
from pydantic import ValidationError

from app.agents.backup import BackupAgent
from app.api.errors import driver_error
from app.database.url import build_odbc_string
from app.schemas.discovery import ConnectionDetails

LOGIN_FAILED = (
    "(pyodbc.InterfaceError) ('28000', \"[28000] [Microsoft][ODBC Driver 18 for SQL Server]"
    "[SQL Server]Login failed for user 'sa'. (18456) (SQLDriverConnect)\") "
    "(Background on this error at: https://sqlalche.me/e/20/rvf5)"
)
MISSING_DATABASE = (
    "('42000', '[42000] [Microsoft][ODBC Driver 18 for SQL Server][SQL Server]"
    'Cannot open database "nope" requested by the login. The login failed. (4060) '
    "(SQLDriverConnect); [28000] Login failed for user ''sa''. (18456)')"
)


def _payload(**overrides):
    return {
        "host": "127.0.0.1",
        "port": 1433,
        "auth_type": "sql",
        "username": "sa",
        "password": "Secret123!",
        **overrides,
    }


@pytest.mark.parametrize(
    ("text", "status", "code"),
    [
        (LOGIN_FAILED, 400, "sql_login_failed"),
        (MISSING_DATABASE, 400, "sql_database_unavailable"),
        ("('HYT00', '[HYT00] Login timeout expired (0)')", 503, "sql_unreachable"),
        ("('08001', '[08001] TCP Provider: Error code 0x2749 (10061)')", 503, "sql_unreachable"),
        ("('08001', '[08001] SSL Provider: certificate verify failed')", 503, "sql_tls_failed"),
        ("('IM002', '[IM002] Data source name not found')", 503, "sql_driver_missing"),
        ("something else", 503, "sql_error"),
    ],
)
def test_driver_errors_are_classified(text, status, code):
    err = driver_error(RuntimeError(text))
    assert (err.status_code, err.code) == (status, code)
    for leaked in ("pyodbc", "ODBC Driver 18", "sqlalche.me", "SQLDriverConnect"):
        assert leaked not in err.detail


@pytest.mark.parametrize("path", ["test-connection", "databases"])
def test_bad_sql_login_is_400_without_driver_text(app_env, seed_user, auth_headers, client, path):
    uid, _ = seed_user("tester")
    with patch("app.api.discovery.MssqlDiscoveryClient") as fake:
        fake.return_value.test_connection.side_effect = pyodbc.InterfaceError(LOGIN_FAILED)
        fake.return_value.list_databases.side_effect = pyodbc.InterfaceError(LOGIN_FAILED)
        r = client.post(f"/discovery/{path}", headers=auth_headers(uid), json=_payload())
    # Never 401: the UI treats 401 as an expired application session.
    assert r.status_code == 400
    assert r.json() == {
        "detail": "SQL Server rejected the username or password.",
        "code": "sql_login_failed",
    }


def test_username_and_password_cannot_add_connection_attributes():
    text = build_odbc_string(
        ConnectionDetails(**_payload(username="sa;SERVER=evil", password="{x;UID=y"))
    )
    assert "UID={sa;SERVER=evil}" in text
    assert "PWD={{x;UID=y}" in text


@pytest.mark.parametrize(
    "bad",
    [
        {"host": "db;UID=x"},
        {"database": "app}db"},
        {"driver": "x};SERVER=evil"},
        {"driver": "/tmp/evil.so"},
        {"driver": "C:\\evil.dll"},
    ],
)
def test_delimiters_and_driver_paths_are_rejected(bad):
    with pytest.raises(ValidationError):
        ConnectionDetails(**_payload(**bad))


def test_backup_list_works_with_and_without_database(app_env, seed_user, auth_headers, client):
    uid, _ = seed_user("root", role="admin")
    for url in ("/backups", "/backups?database=appdb"):
        r = client.get(url, headers=auth_headers(uid))
        assert r.status_code == 200, r.text


def test_backup_login_failure_is_safe(app_env, seed_user, auth_headers, client, monkeypatch):
    def _raise(*_a, **_k):
        raise pyodbc.InterfaceError(LOGIN_FAILED)

    monkeypatch.setattr("app.agents.backup.pyodbc.connect", _raise)
    uid, _ = seed_user("root", role="admin")
    body = {"connection": _payload(), "database": "appdb"}
    r = client.post("/backups", headers=auth_headers(uid), json=body)
    assert (r.status_code, r.json()["code"]) == (400, "sql_login_failed")


def test_backup_agent_accepts_server_directory(tmp_path):
    agent = BackupAgent(tmp_path, keep=2, server_backup_dir="/var/opt/mssql/backups")
    assert agent.backup_dir == tmp_path.resolve()


def test_settings_hide_paths_and_addresses_from_users(app_env, seed_user, auth_headers, client):
    user_id, _ = seed_user("plain")
    admin_id, _ = seed_user("root", role="admin")
    as_user = client.get("/settings", headers=auth_headers(user_id)).json()
    as_admin = client.get("/settings", headers=auth_headers(admin_id)).json()
    assert as_user["backup_dir"] is None and as_user["ollama_base_url"] is None
    assert as_admin["backup_dir"] and as_admin["ollama_base_url"]


def test_connection_values_are_trimmed_and_blank_hosts_rejected():
    details = ConnectionDetails(**_payload(host=" mssql ", username=" sa ", database=" okul "))
    assert (details.host, details.username, details.database) == ("mssql", "sa", "okul")
    with pytest.raises(ValidationError):
        ConnectionDetails(**_payload(host="   "))
    with pytest.raises(ValueError, match="requires both"):
        build_odbc_string(ConnectionDetails(**_payload(username="   ")))
