"""Progress and history are read from what really happened to a job."""

from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import select
from sqlalchemy.dialects import mssql

from app.agents.approval import ApprovalAgent
from app.agents.audit import AuditAgent
from app.agents.progress import ProgressReader
from app.database.session import session_scope
from app.models.entities import (
    AuditLog,
    BackupRecord,
    ClassificationResult,
    Connection,
    DiscoveredColumn,
    DiscoveredTable,
    Job,
    Server,
)


@pytest.fixture
def world(app_env, seed_user, auth_headers, client):
    """A user with one discovered job, plus helpers to move it along."""
    owner, _ = seed_user("ayse")

    class World:
        user = owner
        headers = auth_headers(owner)

        def job(self, owner_id=owner, database="okul", minutes_ago=0):
            with session_scope() as s:
                server = s.execute(select(Server)).scalars().first()
                if server is None:
                    server = Server(name="x", host="h", port=1433, auth_type="sql")
                    s.add(server)
                    s.flush()
                conn = s.execute(
                    select(Connection).where(Connection.database_name == database)
                ).scalar_one_or_none()
                if conn is None:
                    conn = Connection(
                        server_id=server.id,
                        database_name=database,
                        encrypted_connection_string="!",
                    )
                    s.add(conn)
                    s.flush()
                job = Job(
                    connection_id=conn.id,
                    requested_by_user_id=owner_id,
                    status="completed",
                    workflow_state={},
                    created_at=datetime.now(timezone.utc) - timedelta(minutes=minutes_ago),
                )
                s.add(job)
                s.flush()
                table = DiscoveredTable(
                    job_id=job.id, schema_name="dbo", table_name="T", object_type="BASE TABLE"
                )
                s.add(table)
                s.flush()
                for i, name in enumerate(["A", "B", "C"]):
                    s.add(
                        DiscoveredColumn(
                            table_id=table.id, name=name, ordinal_position=i, data_type="int"
                        )
                    )
                s.commit()
                return job.id

        def classify(self, job_id, column, ok=True):
            with session_scope() as s:
                row = ClassificationResult(
                    job_id=job_id,
                    schema_name="dbo",
                    table_name="T",
                    column_name=column,
                    sensitivity="Name",
                    confidence=0.9,
                    reasoning="",
                    suggested_strategy="Hash",
                    ok=ok,
                    attempts=1,
                )
                s.add(row)
                s.commit()
                return row.id

        def decide(self, classification_id, decision, **kw):
            with session_scope() as s:
                ApprovalAgent(s).submit(classification_id, owner, decision, **kw)

        def backup(self, job_id=None, database="okul", verified=True):
            with session_scope() as s:
                s.add(
                    BackupRecord(
                        database_name=database,
                        backup_path=f"/b/{database}-{job_id}-{verified}.bak",
                        verified=verified,
                        job_id=job_id,
                    )
                )
                s.commit()

        def event(self, job_id, event_type, outcome="success", **details):
            with session_scope() as s:
                AuditAgent(s).write(
                    event_type=event_type, outcome=outcome, job_id=job_id, details=details
                )

        def progress(self, job_id, headers=None):
            r = client.get(f"/workflow/jobs/{job_id}/progress", headers=headers or self.headers)
            assert r.status_code == 200, r.text
            return r.json()

    return World()


def test_a_new_job_has_only_been_discovered(world):
    p = world.progress(world.job())
    assert (p["database"], p["requested_by"], p["tables"], p["columns"]) == ("okul", "ayse", 1, 3)
    assert (p["classified"], p["pending"], p["approved"]) == (0, 0, 0)
    assert p["backup_ready"] is False and p["result"] == "none"


def test_counts_follow_classification_and_decisions(world):
    job = world.job()
    a, b = world.classify(job, "A"), world.classify(job, "B")
    world.classify(job, "C", ok=False)
    p = world.progress(job)
    assert (p["classified"], p["pending"], p["approved"]) == (2, 2, 0)
    world.decide(a, "override", masking_strategy="Hash")
    world.decide(b, "reject", excluded=True)
    p = world.progress(job)
    assert (p["classified"], p["pending"], p["approved"]) == (2, 0, 1)


def test_backup_counts_only_when_the_update_gate_accepts_it(world):
    job, other = world.job(), world.job()
    world.backup(verified=False)
    world.backup(database="arsiv")
    world.backup(job_id=other)
    assert world.progress(job)["backup_ready"] is False
    assert world.progress(other)["backup_ready"] is True
    world.backup()
    assert world.progress(job)["backup_ready"] is True


def test_result_is_the_last_thing_that_took_effect(world):
    job = world.job()
    world.event(job, "safe_update.complete", outcome="dry_run", rows_updated=9)
    assert world.progress(job)["result"] == "none"
    world.event(job, "safe_update.error", outcome="failure")
    assert world.progress(job)["result"] == "failed"
    world.event(job, "safe_update.complete", rows_updated=1200)
    p = world.progress(job)
    assert (p["result"], p["rows_updated"]) == ("applied", 1200) and p["result_at"]
    world.event(job, "safe_update.error", outcome="failure")
    assert world.progress(job)["result"] == "applied"
    world.event(job, "rollback.complete")
    p = world.progress(job)
    assert (p["result"], p["rows_updated"]) == ("restored", None)


def test_moving_the_manual_phase_does_not_change_progress(world, client):
    job = world.job()
    r = client.post(
        f"/workflow/jobs/{job}/transition", headers=world.headers, json={"to_phase": "discovery"}
    )
    assert r.status_code == 200
    assert world.progress(job)["classified"] == 0


def test_history_is_newest_first_and_private(world, client, seed_user, auth_headers):
    other, _ = seed_user("mehmet")
    admin, _ = seed_user("root", role="admin")
    old, new = world.job(minutes_ago=10), world.job(database="arsiv")
    foreign = world.job(owner_id=other, minutes_ago=5)

    def ids(user_id, query=""):
        r = client.get(f"/workflow/jobs{query}", headers=auth_headers(user_id))
        assert r.status_code == 200
        return [job["job_id"] for job in r.json()]

    assert ids(world.user) == [new, old]
    assert ids(other) == [foreign]
    assert ids(admin) == [new, foreign, old]
    assert ids(admin, "?limit=1") == [new]
    url = f"/workflow/jobs/{foreign}/progress"
    assert client.get(url, headers=world.headers).status_code == 404
    assert client.get(url, headers=auth_headers(admin)).status_code == 200


def test_history_needs_a_session_and_starts_empty(world, client):
    assert client.get("/workflow/jobs").status_code == 401
    assert client.get("/workflow/jobs", headers=world.headers).json() == []


def test_queries_compile_for_sql_server(world):
    job = world.job()
    statements = []
    with session_scope() as s:
        real = s.execute

        def spy(statement, *a, **k):
            statements.append(str(statement.compile(dialect=mssql.dialect())))
            return real(statement, *a, **k)

        s.execute = spy
        ProgressReader(s).for_job(job)
        ProgressReader(s).recent()
    assert len(statements) == 12
    assert any("TOP" in sql for sql in statements)
    # SQL Server has no IS TRUE / IS FALSE.
    assert not any("IS TRUE" in sql.upper() or "IS FALSE" in sql.upper() for sql in statements)
    assert AuditLog.__tablename__ in "".join(statements)
