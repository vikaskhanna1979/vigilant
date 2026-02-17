from datetime import datetime
from pydantic import BaseModel
from uuid import UUID


class LoopStatusItem(BaseModel):
    loop_id: UUID
    name: str
    loop_type: str
    state: str
    last_run: datetime | None
    last_outcome: str | None
    kpi_snapshot: dict | None


class AlertItem(BaseModel):
    id: str
    name: str
    severity: str
    state: str
    resource: str | None


class TicketItem(BaseModel):
    id: str
    title: str
    state: str


class HighLevelViewResponse(BaseModel):
    closed_loops: list[LoopStatusItem]
    alerts: list[AlertItem]
    tickets: list[TicketItem]
    updated_at: datetime
