"""DTOs aligned with TR284C/GB1076 (intent, loop type, steps, KPIs)."""
from datetime import datetime
from enum import Enum
from typing import Any
from uuid import UUID
from pydantic import BaseModel, Field


class LoopType(str, Enum):
    SERVICE = "service"
    FAULT = "fault"


class IntentDomain(str, Enum):
    """Telco/ISP intent domain for tree grouping (fault management, service assurance, service fulfillment)."""
    FAULT_MANAGEMENT = "fault_management"
    SERVICE_ASSURANCE = "service_assurance"
    SERVICE_FULFILLMENT = "service_fulfillment"


class LoopState(str, Enum):
    DRAFT = "draft"
    ACTIVE = "active"
    EXECUTING = "executing"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    PAUSED = "paused"


class ClosedLoopStep(BaseModel):
    """Single step in detect → analyze → decide → execute → verify."""
    id: str
    name: str
    step_type: str  # detect | analyze | decide | execute | verify
    config: dict[str, Any] = Field(default_factory=dict)


class KpiTarget(BaseModel):
    """Target value for a KPI (e.g. MTTR <= 30 min)."""
    kpi_id: str
    target_value: str | None = None  # e.g. "30", "99.9"
    unit: str | None = None  # e.g. "min", "%", "ms"


class ClosedLoopCreate(BaseModel):
    name: str
    description: str | None = None
    loop_type: LoopType
    domain: IntentDomain | None = None  # optional; defaults from loop_type (fault->fault_management, service->service_assurance)
    intent: str | None = None
    steps: list[ClosedLoopStep] = Field(default_factory=list)
    kpi_ids: list[str] = Field(default_factory=list)
    kpi_targets: list[KpiTarget] = Field(default_factory=list)


class ClosedLoopUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    domain: IntentDomain | None = None
    intent: str | None = None
    steps: list[ClosedLoopStep] | None = None
    kpi_ids: list[str] | None = None
    kpi_targets: list[KpiTarget] | None = None


class ExecutionStateUpdate(BaseModel):
    """Used by executor to set execution state (executing / succeeded / failed)."""
    state: LoopState  # EXECUTING | SUCCEEDED | FAILED
    last_run: datetime | None = None
    last_outcome: str | None = None  # e.g. "succeeded", "failed"
    kpi_snapshot: dict[str, float] | None = None


class ClosedLoopResponse(BaseModel):
    id: UUID
    name: str
    description: str | None
    loop_type: LoopType
    domain: IntentDomain | None  # fault_management | service_assurance | service_fulfillment
    state: LoopState
    intent: str | None
    steps: list[ClosedLoopStep]
    kpi_ids: list[str]
    kpi_targets: list[KpiTarget] = Field(default_factory=list)
    last_run: datetime | None = None
    last_outcome: str | None = None
    kpi_snapshot: dict[str, float] | None = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
