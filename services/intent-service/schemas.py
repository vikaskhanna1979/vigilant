from pydantic import BaseModel
from typing import Any


class ChatMessage(BaseModel):
    role: str  # user | assistant
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    context: dict[str, Any] | None = None  # section_id, entity ids, state summary for Ask AI


class ChatResponse(BaseModel):
    message: ChatMessage
    suggested_actions: list[str] | None = None  # e.g. ["create_loop", "link_kpi"]


class KpiTargetItem(BaseModel):
    kpi_id: str
    target_value: str | None = None
    unit: str | None = None


class ApplyIntentRequest(BaseModel):
    intent_text: str
    domain: str | None = None  # fault_management | service_assurance | service_fulfillment
    kpi_ids: list[str] | None = None
    kpi_targets: list[KpiTargetItem] | None = None
    create_loop: bool = True


class ApplyIntentResponse(BaseModel):
    success: bool
    loop_id: str | None = None
    message: str
