"""Closed-loop CRUD and control (activate/pause/retry)."""
from uuid import UUID, uuid4
from datetime import datetime
from fastapi import APIRouter, HTTPException

from schemas import (
    ClosedLoopCreate,
    ClosedLoopUpdate,
    ClosedLoopResponse,
    ExecutionStateUpdate,
    LoopState,
    KpiTarget,
    LoopType,
    IntentDomain,
)

router = APIRouter()

# In-memory store for boilerplate; replace with DB in production
_store: dict[UUID, dict] = {}


def _default_domain(loop_type: LoopType) -> IntentDomain:
    if loop_type == LoopType.FAULT:
        return IntentDomain.FAULT_MANAGEMENT
    return IntentDomain.SERVICE_ASSURANCE


def _to_response(rec: dict) -> ClosedLoopResponse:
    kpi_targets = rec.get("kpi_targets") or []
    domain = rec.get("domain") if rec.get("domain") is not None else _default_domain(rec["loop_type"])
    return ClosedLoopResponse(
        id=rec["id"],
        name=rec["name"],
        description=rec.get("description"),
        loop_type=rec["loop_type"],
        domain=domain,
        state=rec["state"],
        intent=rec.get("intent"),
        steps=rec.get("steps", []),
        kpi_ids=rec.get("kpi_ids", []),
        kpi_targets=[KpiTarget(**t) if isinstance(t, dict) else t for t in kpi_targets],
        last_run=rec.get("last_run"),
        last_outcome=rec.get("last_outcome"),
        kpi_snapshot=rec.get("kpi_snapshot"),
        created_at=rec["created_at"],
        updated_at=rec["updated_at"],
    )


@router.get("", response_model=list[ClosedLoopResponse])
async def list_closed_loops(loop_type: str | None = None, state: str | None = None):
    """List closed loops with optional filters."""
    out = [_to_response(r) for r in _store.values()]
    if loop_type:
        out = [r for r in out if r.loop_type.value == loop_type]
    if state:
        out = [r for r in out if r.state.value == state]
    return out


@router.post("", response_model=ClosedLoopResponse, status_code=201)
async def create_closed_loop(body: ClosedLoopCreate):
    """Create a new closed-loop definition."""
    now = datetime.utcnow()
    uid = uuid4()
    domain = body.domain if body.domain is not None else _default_domain(body.loop_type)
    kpi_targets = [t.model_dump() if hasattr(t, "model_dump") else t for t in (body.kpi_targets or [])]
    rec = {
        "id": uid,
        "name": body.name,
        "description": body.description,
        "loop_type": body.loop_type,
        "domain": domain,
        "state": LoopState.DRAFT,
        "intent": body.intent,
        "steps": [s.model_dump() for s in body.steps],
        "kpi_ids": list(body.kpi_ids),
        "kpi_targets": kpi_targets,
        "created_at": now,
        "updated_at": now,
    }
    _store[uid] = rec
    return _to_response(rec)


@router.get("/{loop_id}", response_model=ClosedLoopResponse)
async def get_closed_loop(loop_id: UUID):
    """Get a single closed loop by ID."""
    if loop_id not in _store:
        raise HTTPException(status_code=404, detail="Closed loop not found")
    return _to_response(_store[loop_id])


@router.patch("/{loop_id}", response_model=ClosedLoopResponse)
async def update_closed_loop(loop_id: UUID, body: ClosedLoopUpdate):
    """Update a closed-loop definition (partial)."""
    if loop_id not in _store:
        raise HTTPException(status_code=404, detail="Closed loop not found")
    rec = _store[loop_id]
    if body.name is not None:
        rec["name"] = body.name
    if body.description is not None:
        rec["description"] = body.description
    if body.domain is not None:
        rec["domain"] = body.domain
    if body.intent is not None:
        rec["intent"] = body.intent
    if body.steps is not None:
        rec["steps"] = [s.model_dump() for s in body.steps]
    if body.kpi_ids is not None:
        rec["kpi_ids"] = list(body.kpi_ids)
    if body.kpi_targets is not None:
        rec["kpi_targets"] = [t.model_dump() if hasattr(t, "model_dump") else t for t in body.kpi_targets]
    rec["updated_at"] = datetime.utcnow()
    return _to_response(rec)


@router.delete("/{loop_id}", status_code=204)
async def delete_closed_loop(loop_id: UUID):
    """Delete a closed-loop definition."""
    if loop_id not in _store:
        raise HTTPException(status_code=404, detail="Closed loop not found")
    del _store[loop_id]


@router.post("/{loop_id}/activate", response_model=ClosedLoopResponse)
async def activate_loop(loop_id: UUID):
    """Activate a closed loop (draft → active)."""
    if loop_id not in _store:
        raise HTTPException(status_code=404, detail="Closed loop not found")
    rec = _store[loop_id]
    if rec["state"] != LoopState.DRAFT:
        raise HTTPException(status_code=400, detail="Only draft loops can be activated")
    rec["state"] = LoopState.ACTIVE
    rec["updated_at"] = datetime.utcnow()
    return _to_response(rec)


@router.post("/{loop_id}/pause", response_model=ClosedLoopResponse)
async def pause_loop(loop_id: UUID):
    """Pause an active or executing loop."""
    if loop_id not in _store:
        raise HTTPException(status_code=404, detail="Closed loop not found")
    rec = _store[loop_id]
    if rec["state"] not in (LoopState.ACTIVE, LoopState.EXECUTING):
        raise HTTPException(status_code=400, detail="Only active or executing loops can be paused")
    rec["state"] = LoopState.PAUSED
    rec["updated_at"] = datetime.utcnow()
    return _to_response(rec)


@router.post("/{loop_id}/retry", response_model=ClosedLoopResponse)
async def retry_loop(loop_id: UUID):
    """Retry a failed loop (reset to active)."""
    if loop_id not in _store:
        raise HTTPException(status_code=404, detail="Closed loop not found")
    rec = _store[loop_id]
    if rec["state"] != LoopState.FAILED:
        raise HTTPException(status_code=400, detail="Only failed loops can be retried")
    rec["state"] = LoopState.ACTIVE
    rec["updated_at"] = datetime.utcnow()
    return _to_response(rec)


@router.post("/{loop_id}/execution-state", response_model=ClosedLoopResponse)
async def update_execution_state(loop_id: UUID, body: ExecutionStateUpdate):
    """Set execution state (for executor only): executing, succeeded, failed."""
    if loop_id not in _store:
        raise HTTPException(status_code=404, detail="Closed loop not found")
    rec = _store[loop_id]
    if body.state not in (LoopState.EXECUTING, LoopState.SUCCEEDED, LoopState.FAILED):
        raise HTTPException(status_code=400, detail="Execution state must be executing, succeeded, or failed")
    if body.state == LoopState.EXECUTING and rec["state"] not in (LoopState.ACTIVE, LoopState.PAUSED):
        raise HTTPException(status_code=400, detail="Only active or paused loops can transition to executing")
    if body.state in (LoopState.SUCCEEDED, LoopState.FAILED) and rec["state"] != LoopState.EXECUTING:
        raise HTTPException(status_code=400, detail="Only executing loops can transition to succeeded/failed")
    rec["state"] = body.state
    if body.last_run is not None:
        rec["last_run"] = body.last_run
    if body.last_outcome is not None:
        rec["last_outcome"] = body.last_outcome
    if body.kpi_snapshot is not None:
        rec["kpi_snapshot"] = body.kpi_snapshot
    rec["updated_at"] = datetime.utcnow()
    return _to_response(rec)
