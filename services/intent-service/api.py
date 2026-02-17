"""REST chat and Apply (create/update loop and kick off Fulfillment + Verification)."""
import httpx
from uuid import uuid4
from fastapi import APIRouter, HTTPException

from config import settings
from schemas import ChatRequest, ChatResponse, ChatMessage, ApplyIntentRequest, ApplyIntentResponse
from agents import intent_agent, fulfillment_agent, verification_agent

router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
async def chat(body: ChatRequest):
    """Context-aware chat (Ask AI); routes to Intent agent with context."""
    if not body.messages:
        raise HTTPException(status_code=400, detail="messages required")
    last = body.messages[-1]
    if last.role != "user":
        raise HTTPException(status_code=400, detail="last message must be from user")
    reply = await intent_agent(last.content, body.context)
    return ChatResponse(
        message=ChatMessage(role="assistant", content=reply),
        suggested_actions=["apply", "link_kpi"],
    )


def _loop_name_from_intent(intent_text: str) -> str:
    """Short name for the closed loop; add 'Fault remediation – ' prefix if not already present."""
    text = (intent_text or "").strip()
    if not text:
        return "Intent-driven loop"
    prefix = "Fault remediation – "
    if text.lower().startswith("fault remediation"):
        name = text[:60].strip()
    else:
        name = prefix + text[: 60 - len(prefix)].strip()
    return name or "Intent-driven loop"


def _loop_type_and_domain(domain: str | None) -> tuple[str, str]:
    if domain == "fault_management":
        return "fault", "fault_management"
    if domain in ("service_assurance", "service_fulfillment"):
        return "service", domain
    return "fault", "fault_management"  # default


@router.post("/apply", response_model=ApplyIntentResponse)
async def apply_intent(body: ApplyIntentRequest):
    """Create/update closed loop from intent and kick off Fulfillment + Verification."""
    name = _loop_name_from_intent(body.intent_text)
    description = (body.intent_text or "").strip() or name
    loop_type, domain = _loop_type_and_domain(body.domain)
    # 1) Create loop via Closed-Loop API
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            r = await client.post(
                f"{settings.closed_loop_api_url}/api/v1/closed-loops",
                json={
                    "name": name,
                    "description": description,
                    "loop_type": loop_type,
                    "domain": domain,
                    "intent": body.intent_text or description,
                    "steps": [
                        {"id": "1", "name": "detect", "step_type": "detect", "config": {}},
                        {"id": "2", "name": "analyze", "step_type": "analyze", "config": {}},
                        {"id": "3", "name": "decide", "step_type": "decide", "config": {}},
                        {"id": "4", "name": "execute", "step_type": "execute", "config": {}},
                        {"id": "5", "name": "verify", "step_type": "verify", "config": {}},
                    ],
                    "kpi_ids": body.kpi_ids or [],
                    "kpi_targets": [{"kpi_id": t.kpi_id, "target_value": t.target_value, "unit": t.unit} for t in (body.kpi_targets or [])],
                },
            )
            if r.status_code != 201:
                return ApplyIntentResponse(success=False, message=r.text or "Failed to create loop")
            data = r.json()
            loop_id = str(data.get("id", ""))
    except Exception as e:
        return ApplyIntentResponse(success=False, message=str(e))

    # 2) Optionally activate (Fulfillment)
    if body.create_loop:
        await fulfillment_agent(loop_id, {})

    # 3) Verification runs in background (stub: sync call)
    await verification_agent(loop_id)

    return ApplyIntentResponse(success=True, loop_id=loop_id, message="Loop created and activated. Check status dashboard and high-level view.")
