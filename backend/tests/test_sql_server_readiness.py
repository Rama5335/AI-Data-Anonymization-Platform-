"""Behaviour that differs on a real SQL Server, checked without one."""

from pathlib import Path
from unittest.mock import MagicMock, patch

import pyodbc
import pytest
from sqlalchemy import Unicode, UnicodeText, create_mock_engine

from app.agents.backup import BackupAgent
from app.api.errors import driver_error
from app.database.ensure import ensure_metadata_database
from app.database.mssql import MssqlDiscoveryClient
from app.models import Base
from app.schemas.discovery import ConnectionDetails

URL = "mssql+pyodbc://sa:p%40ss@mssql:1433/anonymizer_app?driver=ODBC+Driver+18+for+SQL+Server"


@pytest.mark.parametrize(("db_id", "created"), [(None, True), (7, False)])
def test_metadata_database_is_created_only_when_missing(db_id, created):
    with patch("app.database.ensure.create_engine") as create:
        connection = create.return_value.connect.return_value.__enter__.return_value
        connection.execute.return_value.scalar.return_value = db_id
        assert ensure_metadata_database(URL) is created
    assert create.call_args.args[0].database == "master"
    assert create.call_args.args[0].password == "p@ss"
    assert create.call_args.kwargs == {"isolation_level": "AUTOCOMMIT"}
    statements = [str(call.args[0]) for call in connection.execute.call_args_list]
    assert ("CREATE DATABASE [anonymizer_app]" in statements) is created


def test_other_databases_are_left_alone():
    assert ensure_metadata_database("sqlite:////tmp/x.db") is False


def test_names_are_nvarchar_on_sql_server():
    ddl: list[str] = []
    engine = create_mock_engine(
        "mssql+pyodbc://",
        lambda sql, *_a, **_k: ddl.append(str(sql.compile(dialect=engine.dialect))),
    )
    Base.metadata.create_all(engine, checkfirst=False)
    text = "\n".join(ddl)
    assert "username NVARCHAR(128)" in text
    assert "table_name NVARCHAR(128)" in text
    assert "comment NTEXT" in text or "comment NVARCHAR(max)" in text
    for table in Base.metadata.tables.values():
        for column in table.columns:
            if column.name.endswith("_name") or column.name in {"name", "username", "comment"}:
                assert isinstance(
                    column.type, (Unicode, UnicodeText)
                ), f"{table.name}.{column.name}"


def test_schema_list_includes_dbo_and_excludes_system_schemas():
    client = object.__new__(MssqlDiscoveryClient)
    client._scalar_list = MagicMock(return_value=["dbo"])
    client.list_schemas()
    sql = str(client._scalar_list.call_args.args[0])
    assert "principal_id" not in sql and "16384" in sql and "INFORMATION_SCHEMA" in sql


class _Cursor:
    def __init__(self, log, error):
        self.log, self.error = log, error

    def execute(self, sql):
        self.log.append(sql)
        if self.error and "COMPRESSION" in sql:
            raise pyodbc.ProgrammingError("42000", self.error)

    def nextset(self):
        return False

    def close(self):
        pass


@pytest.fixture
def run_backup(app_env, monkeypatch):
    def _run(error):
        log: list[str] = []
        conn = MagicMock()
        conn.cursor.side_effect = lambda: _Cursor(log, error)
        monkeypatch.setattr("app.agents.backup.pyodbc.connect", lambda *a, **k: conn)
        details = ConnectionDetails(host="h", auth_type="sql", username="sa", password="x")
        result = BackupAgent(app_env.backup_dir).backup(details, database="okul")
        return result, log

    return _run


def test_backup_without_compression_on_express(run_backup):
    result, log = run_backup("BACKUP DATABASE WITH COMPRESSION is not supported on Express. (1844)")
    assert result.verified
    assert log[1].endswith("WITH INIT, FORMAT") and log[2].startswith("RESTORE VERIFYONLY")


def test_backup_uses_compression_when_available(run_backup):
    _result, log = run_backup(None)
    assert log[0].endswith("COMPRESSION") and len(log) == 2


def test_other_backup_errors_are_not_retried(run_backup):
    from app.agents.backup import BackupError

    with pytest.raises(BackupError):
        run_backup("Cannot open backup device. Operating system error 5(Access is denied.). (3201)")


def test_unwritable_backup_folder_is_explained():
    err = driver_error(RuntimeError("Cannot open backup device '/x'. (3201)"))
    assert err.code == "backup_path_unavailable" and "/x" not in err.detail


def test_entrypoint_creates_the_database_before_migrating():
    script = Path(__file__).parents[2] / "docker" / "entrypoint.sh"
    text = script.read_text(encoding="utf-8")
    assert text.index("app.database.ensure") < text.index("alembic upgrade head\n")
    assert b"\r" not in script.read_bytes()
