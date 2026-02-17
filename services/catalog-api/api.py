"""TMF633 subset: service specification CRUD and query."""
from uuid import UUID, uuid4
from datetime import datetime
from fastapi import APIRouter, HTTPException, Query

from schemas import (
    ServiceSpecificationCreate,
    ServiceSpecificationUpdate,
    ServiceSpecificationResponse,
)

router = APIRouter()
_store: dict[UUID, dict] = {}


def _to_response(rec: dict) -> ServiceSpecificationResponse:
    return ServiceSpecificationResponse(
        id=rec["id"],
        name=rec["name"],
        description=rec.get("description"),
        version=rec.get("version", "1.0"),
        service_level=rec.get("service_level"),
        created_at=rec["created_at"],
        updated_at=rec["updated_at"],
    )


@router.get("", response_model=list[ServiceSpecificationResponse])
async def list_specifications(
    name: str | None = Query(None),
    version: str | None = Query(None),
):
    out = [_to_response(r) for r in _store.values()]
    if name:
        out = [r for r in out if name.lower() in r.name.lower()]
    if version:
        out = [r for r in out if r.version == version]
    return out


@router.post("", response_model=ServiceSpecificationResponse, status_code=201)
async def create_specification(body: ServiceSpecificationCreate):
    now = datetime.utcnow()
    uid = uuid4()
    rec = {
        "id": uid,
        "name": body.name,
        "description": body.description,
        "version": body.version,
        "service_level": body.service_level,
        "created_at": now,
        "updated_at": now,
    }
    _store[uid] = rec
    return _to_response(rec)


@router.get("/{spec_id}", response_model=ServiceSpecificationResponse)
async def get_specification(spec_id: UUID):
    if spec_id not in _store:
        raise HTTPException(status_code=404, detail="Service specification not found")
    return _to_response(_store[spec_id])


@router.patch("/{spec_id}", response_model=ServiceSpecificationResponse)
async def update_specification(spec_id: UUID, body: ServiceSpecificationUpdate):
    if spec_id not in _store:
        raise HTTPException(status_code=404, detail="Service specification not found")
    rec = _store[spec_id]
    if body.name is not None:
        rec["name"] = body.name
    if body.description is not None:
        rec["description"] = body.description
    if body.version is not None:
        rec["version"] = body.version
    if body.service_level is not None:
        rec["service_level"] = body.service_level
    rec["updated_at"] = datetime.utcnow()
    return _to_response(rec)


@router.delete("/{spec_id}", status_code=204)
async def delete_specification(spec_id: UUID):
    if spec_id not in _store:
        raise HTTPException(status_code=404, detail="Service specification not found")
    del _store[spec_id]
