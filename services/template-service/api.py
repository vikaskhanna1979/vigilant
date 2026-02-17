"""Template CRUD; validation (syntax); versioning; link to loop."""
from uuid import UUID, uuid4
from datetime import datetime
from fastapi import APIRouter, HTTPException, Query

from schemas import TemplateCreate, TemplateUpdate, TemplateResponse, TemplateType
from validation import validate_tosca, validate_yang

router = APIRouter()
_store: dict[UUID, dict] = {}


def _validate(content: str, template_type: TemplateType) -> bool:
    if template_type == TemplateType.TOSCA:
        ok, _ = validate_tosca(content)
        return ok
    return validate_yang(content)[0]


def _to_response(rec: dict) -> TemplateResponse:
    return TemplateResponse(
        id=rec["id"],
        name=rec["name"],
        template_type=rec["template_type"],
        content=rec["content"],
        version=rec.get("version", "1.0"),
        loop_id=rec.get("loop_id"),
        created_at=rec["created_at"],
        updated_at=rec["updated_at"],
        valid=rec.get("valid", True),
    )


@router.get("", response_model=list[TemplateResponse])
async def list_templates(
    template_type: str | None = Query(None),
    loop_id: str | None = Query(None),
):
    out = [_to_response(r) for r in _store.values()]
    if template_type:
        out = [r for r in out if r.template_type.value == template_type]
    if loop_id:
        out = [r for r in out if r.loop_id == loop_id]
    return out


@router.post("", response_model=TemplateResponse, status_code=201)
async def create_template(body: TemplateCreate):
    valid = _validate(body.content, body.template_type)
    now = datetime.utcnow()
    uid = uuid4()
    rec = {
        "id": uid,
        "name": body.name,
        "template_type": body.template_type,
        "content": body.content,
        "version": body.version,
        "loop_id": body.loop_id,
        "created_at": now,
        "updated_at": now,
        "valid": valid,
    }
    _store[uid] = rec
    return _to_response(rec)


@router.get("/{template_id}", response_model=TemplateResponse)
async def get_template(template_id: UUID):
    if template_id not in _store:
        raise HTTPException(status_code=404, detail="Template not found")
    return _to_response(_store[template_id])


@router.patch("/{template_id}", response_model=TemplateResponse)
async def update_template(template_id: UUID, body: TemplateUpdate):
    if template_id not in _store:
        raise HTTPException(status_code=404, detail="Template not found")
    rec = _store[template_id]
    if body.name is not None:
        rec["name"] = body.name
    if body.content is not None:
        rec["content"] = body.content
        rec["valid"] = _validate(body.content, rec["template_type"])
    if body.version is not None:
        rec["version"] = body.version
    if body.loop_id is not None:
        rec["loop_id"] = body.loop_id
    rec["updated_at"] = datetime.utcnow()
    return _to_response(rec)


@router.delete("/{template_id}", status_code=204)
async def delete_template(template_id: UUID):
    if template_id not in _store:
        raise HTTPException(status_code=404, detail="Template not found")
    del _store[template_id]


@router.post("/{template_id}/validate", response_model=TemplateResponse)
async def validate_template(template_id: UUID):
    if template_id not in _store:
        raise HTTPException(status_code=404, detail="Template not found")
    rec = _store[template_id]
    rec["valid"] = _validate(rec["content"], rec["template_type"])
    rec["updated_at"] = datetime.utcnow()
    return _to_response(rec)
