"""REST API for aggregated closed-loop status (from in-memory store; in prod from DB/events)."""
from datetime import datetime
from uuid import UUID
from fastapi import APIRouter, Query

from schemas import LoopStatusSummary, StatusAggregate, LoopState, IngestBody

router = APIRouter()
# In-memory store; in production populate from Closed-Loop API or event consumer
_store: list[dict] = []


def _to_summary(rec: dict) -> LoopStatusSummary:
    return LoopStatusSummary(
        loop_id=rec["loop_id"],
        name=rec["name"],
        loop_type=rec["loop_type"],
        state=rec["state"],
        last_run=rec.get("last_run"),
        last_outcome=rec.get("last_outcome"),
        kpi_snapshot=rec.get("kpi_snapshot"),
    )


@router.get("", response_model=StatusAggregate)
async def get_status(
    loop_type: str | None = Query(None),
    state: str | None = Query(None),
):
    out = [_to_summary(r) for r in _store]
    if loop_type:
        out = [r for r in out if r.loop_type == loop_type]
    if state:
        out = [r for r in out if r.state.value == state]
    return StatusAggregate(loops=out, updated_at=datetime.utcnow())


@router.post("/ingest", status_code=202)
async def ingest_loop_status(body: IngestBody):
    """Ingest status update (called by event consumer or closed-loop API)."""
    existing = next((r for r in _store if r["loop_id"] == body.loop_id), None)
    state = LoopState(body.state) if body.state in [s.value for s in LoopState] else LoopState.ACTIVE
    rec = {
        "loop_id": body.loop_id,
        "name": body.name,
        "loop_type": body.loop_type,
        "state": state,
        "last_run": body.last_run,
        "last_outcome": body.last_outcome,
        "kpi_snapshot": body.kpi_snapshot or {},
    }
    if existing:
        idx = _store.index(existing)
        _store[idx] = rec
    else:
        _store.append(rec)
    return {"status": "accepted"}
