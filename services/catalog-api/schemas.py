"""TMF633-aligned service specification models."""
from datetime import datetime
from uuid import UUID
from pydantic import BaseModel


class ServiceSpecificationCreate(BaseModel):
    name: str
    description: str | None = None
    version: str = "1.0"
    service_level: str | None = None


class ServiceSpecificationUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    version: str | None = None
    service_level: str | None = None


class ServiceSpecificationResponse(BaseModel):
    id: UUID
    name: str
    description: str | None
    version: str
    service_level: str | None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
