from datetime import datetime
from enum import Enum
from uuid import UUID
from pydantic import BaseModel, Field


class TemplateType(str, Enum):
    TOSCA = "tosca"
    YANG = "yang"


class TemplateCreate(BaseModel):
    name: str
    template_type: TemplateType
    content: str = Field(..., description="TOSCA or YANG raw content")
    version: str = "1.0"
    loop_id: str | None = None  # link to closed-loop definition


class TemplateUpdate(BaseModel):
    name: str | None = None
    content: str | None = None
    version: str | None = None
    loop_id: str | None = None


class TemplateResponse(BaseModel):
    id: UUID
    name: str
    template_type: TemplateType
    content: str
    version: str
    loop_id: str | None
    created_at: datetime
    updated_at: datetime
    valid: bool = True  # validation result

    class Config:
        from_attributes = True
