"""TMF642 subset: alarm list, get, acknowledge, clear; filter by resource/service."""
from uuid import UUID, uuid4
from datetime import datetime
from fastapi import APIRouter, HTTPException, Query

from schemas import AlarmCreate, AlarmUpdate, AlarmResponse, AlarmSeverity

router = APIRouter()
_store: dict[UUID, dict] = {}


def _to_response(rec: dict) -> AlarmResponse:
    return AlarmResponse(
        id=rec["id"],
        resource_id=rec.get("resource_id"),
        service_id=rec.get("service_id"),
        alarm_type=rec["alarm_type"],
        severity=rec["severity"],
        description=rec.get("description", ""),
        probable_cause=rec.get("probable_cause"),
        acknowledged=rec.get("acknowledged", False),
        acknowledged_by=rec.get("acknowledged_by"),
        created_at=rec["created_at"],
        updated_at=rec["updated_at"],
        cleared_at=rec.get("cleared_at"),
    )


@router.get("", response_model=list[AlarmResponse])
async def list_alarms(
    resource_id: str | None = Query(None),
    service_id: str | None = Query(None),
    severity: str | None = Query(None),
    acknowledged: bool | None = Query(None),
):
    out = [_to_response(r) for r in _store.values() if r.get("cleared_at") is None]
    if resource_id:
        out = [r for r in out if r.resource_id == resource_id]
    if service_id:
        out = [r for r in out if r.service_id == service_id]
    if severity:
        out = [r for r in out if r.severity.value == severity]
    if acknowledged is not None:
        out = [r for r in out if r.acknowledged == acknowledged]
    return out


@router.post("", response_model=AlarmResponse, status_code=201)
async def create_alarm(body: AlarmCreate):
    now = datetime.utcnow()
    uid = uuid4()
    rec = {
        "id": uid,
        "resource_id": body.resource_id,
        "service_id": body.service_id,
        "alarm_type": body.alarm_type,
        "severity": body.severity,
        "description": body.description,
        "probable_cause": body.probable_cause,
        "acknowledged": False,
        "acknowledged_by": None,
        "created_at": now,
        "updated_at": now,
        "cleared_at": None,
    }
    _store[uid] = rec
    return _to_response(rec)


@router.get("/{alarm_id}", response_model=AlarmResponse)
async def get_alarm(alarm_id: UUID):
    if alarm_id not in _store:
        raise HTTPException(status_code=404, detail="Alarm not found")
    return _to_response(_store[alarm_id])


@router.patch("/{alarm_id}", response_model=AlarmResponse)
async def update_alarm(alarm_id: UUID, body: AlarmUpdate):
    if alarm_id not in _store:
        raise HTTPException(status_code=404, detail="Alarm not found")
    rec = _store[alarm_id]
    if rec.get("cleared_at"):
        raise HTTPException(status_code=400, detail="Alarm already cleared")
    if body.acknowledged is not None:
        rec["acknowledged"] = body.acknowledged
        rec["acknowledged_by"] = body.acknowledged_by
    if body.clear:
        rec["cleared_at"] = datetime.utcnow()
        rec["severity"] = AlarmSeverity.CLEARED
    rec["updated_at"] = datetime.utcnow()
    return _to_response(rec)


@router.post("/{alarm_id}/acknowledge", response_model=AlarmResponse)
async def acknowledge_alarm(alarm_id: UUID, acknowledged_by: str = "system"):
    if alarm_id not in _store:
        raise HTTPException(status_code=404, detail="Alarm not found")
    rec = _store[alarm_id]
    rec["acknowledged"] = True
    rec["acknowledged_by"] = acknowledged_by
    rec["updated_at"] = datetime.utcnow()
    return _to_response(rec)


@router.post("/{alarm_id}/clear", response_model=AlarmResponse)
async def clear_alarm(alarm_id: UUID):
    if alarm_id not in _store:
        raise HTTPException(status_code=404, detail="Alarm not found")
    rec = _store[alarm_id]
    rec["cleared_at"] = datetime.utcnow()
    rec["severity"] = AlarmSeverity.CLEARED
    rec["updated_at"] = datetime.utcnow()
    return _to_response(rec)
