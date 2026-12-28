"""Workflow API (Phase 13)."""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel

from app.agents.progress import JobProgress, ProgressReader
from app.agents.workflow import (
    Phase,
    WorkflowError,
    WorkflowOrchestrator,
    allowed_transitions,
)
from app.api.errors import ApiError
from app.database.session import session_scope
from app.models.entities import User
from app.security.deps import get_current_user

router = APIRouter(prefix="/workflow", tags=["workflow"])


class WorkflowStateOut(BaseModel):
    job_id: str
    phase: str
    updated_at: datetime
    started_at: datetime
    is_stale: bool
    notes: Optional[str] = None


class TransitionRequest(BaseModel):
    to_phase: str
    note: Optional[str] = None


class TransitionResponse(BaseModel):
    ok: bool
    state: WorkflowStateOut


class JobProgressOut(BaseModel):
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
    result: str
    result_at: Optional[datetime]
    rows_updated: Optional[int]


def _progress_out(progress: JobProgress) -> JobProgressOut:
    return JobProgressOut(**vars(progress))


def _visible_to(user: User) -> str | None:
    """Ordinary users see their own jobs; administrators see all."""
    return None if user.role == "admin" else user.id


@router.get("/jobs", response_model=list[JobProgressOut])
def list_jobs(
    limit: int = Query(default=50, ge=1, le=200), user: User = Depends(get_current_user)
) -> list[JobProgressOut]:
    """Read-only history: recent jobs, newest first, and how each ended."""
    session = session_scope()
    try:
        jobs = ProgressReader(session).recent(owner_id=_visible_to(user), limit=limit)
        return [_progress_out(job) for job in jobs]
    finally:
        session.close()


@router.get("/jobs/{job_id}/progress", response_model=JobProgressOut)
def get_progress(job_id: str, user: User = Depends(get_current_user)) -> JobProgressOut:
    """Which steps of this job were really carried out."""
    session = session_scope()
    try:
        progress = ProgressReader(session).for_job(job_id, owner_id=_visible_to(user))
        if progress is None:
            raise HTTPException(status_code=404, detail=f"Job {job_id!r} not found.")
        return _progress_out(progress)
    finally:
        session.close()


@router.get("/jobs/{job_id}", response_model=WorkflowStateOut)
def get_state(job_id: str, user: User = Depends(get_current_user)) -> WorkflowStateOut:
    session = session_scope()
    try:
        st = WorkflowOrchestrator(session).current(job_id)
    except WorkflowError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    finally:
        session.close()
    return _to_out(st)


@router.post("/jobs/{job_id}/transition", response_model=TransitionResponse)
def transition(
    job_id: str, req: TransitionRequest, user: User = Depends(get_current_user)
) -> TransitionResponse:
    try:
        to = Phase(req.to_phase)
    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=f"Unknown phase: {req.to_phase!r}. Allowed: {[p.value for p in Phase]}",
        ) from exc
    session = session_scope()
    try:
        orch = WorkflowOrchestrator(session)
        try:
            st = orch.transition(job_id, to, note=req.note)
        except WorkflowError as exc:
            raise ApiError(409, "illegal_transition", str(exc)) from exc
    finally:
        session.close()
    return TransitionResponse(ok=True, state=_to_out(st))


@router.get("/phases")
def get_phases(user: User = Depends(get_current_user)) -> dict[str, list[str]]:
    """Public view of the state machine."""
    return {p.value: sorted(q.value for q in qs) for p, qs in allowed_transitions().items()}


def _to_out(st) -> WorkflowStateOut:
    return WorkflowStateOut(
        job_id=st.job_id,
        phase=st.phase.value,
        updated_at=st.updated_at,
        started_at=st.started_at,
        is_stale=st.is_stale,
        notes=st.notes,
    )
