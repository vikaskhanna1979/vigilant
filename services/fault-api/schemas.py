"""TMF642-aligned alarm models (resource/service/customer layers)."""
from datetime import datetime
from enum import Enum
from uuid import UUID
from pydantic import BaseModel, Field


class AlarmSeverity(str, Enum):
    CRITICAL = "critical"
    MAJOR = "major"
    MINOR = "minor"
    WARNING = "warning"
    CLEARED = "cleared"


class AlarmCreate(BaseModel):
    resource_id: str | None = None
    service_id: str | None = None
    alarm_type: str
    severity: AlarmSeverity
    description: str = ""
    probable_cause: str | None = None


class AlarmUpdate(BaseModel):
    acknowledged: bool | None = None
    acknowledged_by: str | None = None
    clear: bool | None = None


class AlarmResponse(BaseModel):
    id: UUID
    resource_id: str | None
    service_id: str | None
    alarm_type: str
    severity: AlarmSeverity
    description: str
    probable_cause: str | None
    acknowledged: bool
    acknowledged_by: str | None
    created_at: datetime
    updated_at: datetime
    cleared_at: datetime | None

    class Config:
        from_attributes = True
