"""Audit API (Phase 12).

Reading audit records is a privileged operation: **every endpoint here
requires the admin role** so classification metadata, backup paths and
operational details are not exposed to ordinary users. The ``limit``
parameter is bounded to keep reads predictable. The API exposes read
access only — there is no endpoint to modify or delete audit rows.
"""

from datetime import datetime, timezone
from typing import Literal, Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import func, select

from app.database.session import session_scope
from app.models.entities import AuditLog, User
from app.security.deps import require_role

router = APIRouter(prefix="/audit", tags=["audit"])

SortColumn = Literal["occurred_at", "event_type", "outcome"]


class AuditRowOut(BaseModel):
    id: str
    occurred_at: datetime
    user_id: Optional[str]
    username: Optional[str]
    job_id: Optional[str]
    event_type: str
    outcome: str
    details: dict


class AuditListOut(BaseModel):
    items: list[AuditRowOut]
    # All rows that match the filters, not only the ones on this page.
    total: int


class AuditFiltersOut(BaseModel):
    event_types: list[str]
    outcomes: list[str]


def _utc(value: datetime) -> datetime:
    """Rows are stored in UTC; compare them with UTC."""
    return (
        value.replace(tzinfo=timezone.utc)
        if value.tzinfo is None
        else value.astimezone(timezone.utc)
    )


def _read(
    *,
    limit: int,
    offset: int = 0,
    job_id: str | None = None,
    event_type: str | None = None,
    outcome: str | None = None,
    since: datetime | None = None,
    until: datetime | None = None,
    sort: SortColumn = "occurred_at",
    descending: bool = True,
) -> AuditListOut:
    conditions = []
    if job_id is not None:
        conditions.append(AuditLog.job_id == job_id)
    if event_type is not None:
        conditions.append(AuditLog.event_type == event_type)
    if outcome is not None:
        conditions.append(AuditLog.outcome == outcome)
    if since is not None:
        conditions.append(AuditLog.occurred_at >= _utc(since))
    if until is not None:
        conditions.append(AuditLog.occurred_at < _utc(until))

    column = {
        "occurred_at": AuditLog.occurred_at,
        "event_type": AuditLog.event_type,
        "outcome": AuditLog.outcome,
    }[sort]
    order = [column.desc() if descending else column.asc()]
    if sort != "occurred_at":
        order.append(AuditLog.occurred_at.desc())
    # A unique last key keeps pages from overlapping when values are equal.
    order.append(AuditLog.id)

    with session_scope() as session:
        total = session.execute(
            select(func.count()).select_from(AuditLog).where(*conditions)
        ).scalar_one()
        rows = session.execute(
            select(AuditLog, User.username)
            .outerjoin(User, AuditLog.user_id == User.id)
            .where(*conditions)
            .order_by(*order)
            .offset(offset)
            .limit(limit)
        ).all()
        items = [
            AuditRowOut(
                id=row.id,
                occurred_at=row.occurred_at,
                user_id=row.user_id,
                username=username,
                job_id=row.job_id,
                event_type=row.event_type,
                outcome=row.outcome,
                details=row.details or {},
            )
            for row, username in rows
        ]
    return AuditListOut(items=items, total=total)


@router.get("", response_model=AuditListOut)
def list_audit(
    limit: int = Query(default=200, ge=1, le=1000),
    offset: int = Query(default=0, ge=0, le=10_000_000),
    job_id: Optional[str] = Query(default=None, max_length=36),
    event_type: Optional[str] = Query(default=None, max_length=64),
    outcome: Optional[str] = Query(default=None, max_length=32),
    since: Optional[datetime] = Query(default=None, description="Inclusive."),
    until: Optional[datetime] = Query(default=None, description="Exclusive."),
    sort: SortColumn = "occurred_at",
    order: Literal["asc", "desc"] = "desc",
    user: User = Depends(require_role("admin")),
) -> AuditListOut:
    return _read(
        limit=limit,
        offset=offset,
        job_id=job_id,
        event_type=event_type,
        outcome=outcome,
        since=since,
        until=until,
        sort=sort,
        descending=order == "desc",
    )


@router.get("/filters", response_model=AuditFiltersOut)
def list_filters(user: User = Depends(require_role("admin"))) -> AuditFiltersOut:
    """The event types and outcomes that occur, for the filter menus."""
    with session_scope() as session:
        events = session.execute(select(AuditLog.event_type).distinct()).scalars().all()
        outcomes = session.execute(select(AuditLog.outcome).distinct()).scalars().all()
    return AuditFiltersOut(event_types=sorted(events), outcomes=sorted(outcomes))


@router.get("/jobs/{job_id}", response_model=AuditListOut)
def list_audit_for_job(
    job_id: str,
    limit: int = Query(default=200, ge=1, le=1000),
    user: User = Depends(require_role("admin")),
) -> AuditListOut:
    return _read(limit=limit, job_id=job_id)
