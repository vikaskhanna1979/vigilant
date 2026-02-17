from datetime import datetime
from enum import Enum
from uuid import UUID
from pydantic import BaseModel


class LoopState(str, Enum):
    DRAFT = "draft"
    ACTIVE = "active"
    EXECUTING = "executing"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    PAUSED = "paused"


class LoopStatusSummary(BaseModel):
    loop_id: UUID
    name: str
    loop_type: str
    state: LoopState
    last_run: datetime | None
    last_outcome: str | None  # succeeded | failed
    kpi_snapshot: dict[str, float] | None


class StatusAggregate(BaseModel):
    loops: list[LoopStatusSummary]
    updated_at: datetime


class IngestBody(BaseModel):
    loop_id: UUID
    name: str
    loop_type: str
    state: str
    last_run: datetime | None = None
    last_outcome: str | None = None
    kpi_snapshot: dict[str, float] | None = None
