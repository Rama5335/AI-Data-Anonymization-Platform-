"""What has really happened to a job, read from the stored records.

``WorkflowOrchestrator`` keeps a phase that is moved by hand. This module
answers a different question: which steps were actually carried out? It only
reads; nothing here changes a job.
"""

from __future__ import annotations

from collections import Counter
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import and_, case, func, or_, select
from sqlalchemy.orm import Session

from app.models.entities import (
    Approval,
    AuditLog,
    BackupRecord,
    ClassificationResult,
    Connection,
    DiscoveredColumn,
    DiscoveredTable,
    Job,
    User,
)

# The last of these decides how the job stands.
_RESULT_EVENTS = {
    "safe_update.complete": "applied",
    "safe_update.error": "failed",
    "rollback.complete": "restored",
}


@dataclass(frozen=True)
class JobProgress:
    job_id: str
    database: str
    requested_by: str
    created_at: datetime
    tables: int
    columns: int
    classified: int
    pending: int
    approved: int
    backup_ready: bool
    result: str  # none | applied | failed | restored
    result_at: datetime | None
    rows_updated: int | None


class ProgressReader:
    def __init__(self, session: Session) -> None:
        self._session = session

    def for_job(self, job_id: str, *, owner_id: str | None = None) -> JobProgress | None:
        """Progress of one job; ``owner_id`` limits it to that user's jobs."""
        found = self._read(self._jobs(owner_id).where(Job.id == job_id))
        return found[0] if found else None

    def recent(self, *, owner_id: str | None = None, limit: int = 50) -> list[JobProgress]:
        return self._read(self._jobs(owner_id).order_by(Job.created_at.desc(), Job.id).limit(limit))

    # ---------- internals ----------

    @staticmethod
    def _jobs(owner_id: str | None):
        query = (
            select(Job.id, Job.created_at, Connection.database_name, User.username)
            .join(Connection, Job.connection_id == Connection.id)
            .join(User, Job.requested_by_user_id == User.id)
        )
        return query if owner_id is None else query.where(Job.requested_by_user_id == owner_id)

    def _read(self, query) -> list[JobProgress]:
        jobs = self._session.execute(query).all()
        ids = [job.id for job in jobs]
        if not ids:
            return []
        tables = self._count(select(DiscoveredTable.job_id, func.count()), DiscoveredTable, ids)
        columns = dict(
            self._session.execute(
                select(DiscoveredTable.job_id, func.count(DiscoveredColumn.id))
                .join(DiscoveredColumn, DiscoveredColumn.table_id == DiscoveredTable.id)
                .where(DiscoveredTable.job_id.in_(ids))
                .group_by(DiscoveredTable.job_id)
            )
            .tuples()
            .all()
        )
        decisions = self._decisions(ids)
        results = self._results(ids)
        progress = []
        for job in jobs:
            classified, pending, approved = decisions.get(job.id, (0, 0, 0))
            result, result_at, rows = results.get(job.id, ("none", None, None))
            progress.append(
                JobProgress(
                    job_id=job.id,
                    database=job.database_name,
                    requested_by=job.username,
                    created_at=job.created_at,
                    tables=tables.get(job.id, 0),
                    columns=columns.get(job.id, 0),
                    classified=classified,
                    pending=pending,
                    approved=approved,
                    backup_ready=self._backup_ready(job.id, job.database_name),
                    result=result,
                    result_at=result_at,
                    rows_updated=rows,
                )
            )
        return progress

    def _count(self, query, model, ids: Sequence[str]) -> Counter[str]:
        rows = self._session.execute(query.where(model.job_id.in_(ids)).group_by(model.job_id))
        return Counter(dict(rows.tuples().all()))

    def _decisions(self, ids: Sequence[str]) -> dict[str, tuple[int, int, int]]:
        """``(classified, pending, approved)`` per job.

        The same rules as the Approval Center: a failed classification is
        neither classified nor pending, and an excluded or rejected column is
        decided but not approved.
        """

        def total(condition):
            return func.sum(case((condition, 1), else_=0))

        ok = ClassificationResult.ok.is_(True)
        rows = self._session.execute(
            select(
                ClassificationResult.job_id,
                total(ok),
                total(and_(ok, Approval.id.is_(None))),
                total(
                    and_(
                        Approval.decision.in_(("approve", "override")),
                        Approval.excluded.is_(False),
                    )
                ),
            )
            .outerjoin(Approval, Approval.classification_result_id == ClassificationResult.id)
            .where(ClassificationResult.job_id.in_(ids))
            .group_by(ClassificationResult.job_id)
        )
        return {job_id: (int(a or 0), int(b or 0), int(c or 0)) for job_id, a, b, c in rows}

    def _results(self, ids: Sequence[str]) -> dict[str, tuple[str, datetime, int | None]]:
        rows = self._session.execute(
            select(AuditLog.job_id, AuditLog.event_type, AuditLog.occurred_at, AuditLog.details)
            .where(
                AuditLog.job_id.in_(ids),
                AuditLog.event_type.in_(tuple(_RESULT_EVENTS)),
                AuditLog.outcome != "dry_run",
            )
            .order_by(AuditLog.occurred_at)
        )
        latest: dict[str, tuple[str, datetime, int | None]] = {}
        for job_id, event, at, details in rows:
            result = _RESULT_EVENTS[event]
            before = latest.get(job_id)
            # A refused or rolled-back later attempt does not undo an update
            # that is already in the database.
            if result == "failed" and before and before[0] == "applied":
                continue
            updated = (details or {}).get("rows_updated") if result == "applied" else None
            latest[job_id] = (result, at, updated)
        return latest

    def _backup_ready(self, job_id: str, database: str) -> bool:
        """True when the update gate would accept a backup for this job."""
        return (
            self._session.execute(
                select(BackupRecord.id)
                .where(
                    BackupRecord.verified.is_(True),
                    BackupRecord.database_name == database,
                    or_(BackupRecord.job_id == job_id, BackupRecord.job_id.is_(None)),
                )
                .limit(1)
            ).first()
            is not None
        )
