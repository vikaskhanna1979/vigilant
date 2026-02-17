"""Agent Orchestrator and Intent/Fulfillment/Verification agents (stub with optional LLM)."""
from typing import Any
from config import settings


async def intent_agent(user_input: str, context: dict[str, Any] | None) -> str:
    """Parse intent; suggest use-cases and KPIs; suggest or create loop definition."""
    if settings.openai_api_key:
        try:
            from openai import AsyncOpenAI
            client = AsyncOpenAI(api_key=settings.openai_api_key)
            r = await client.chat.completions.create(
                model=settings.openai_model,
                messages=[{"role": "user", "content": f"Intent and KPI suggestion for programmable network closed loop. User said: {user_input}. Context: {context}. Reply with short suggestion (use-case, KPIs, loop steps)."}],
            )
            return r.choices[0].message.content or "No response"
        except Exception as e:
            return f"LLM unavailable: {e}. Suggested: map intent to use-case (IG1373), KPIs (IG1256), and closed-loop steps (detect-analyze-decide-execute-verify)."
    return "Intent agent (no LLM key): map your intent to a use-case, KPIs (e.g. MTTR, availability), and closed-loop steps. Use Apply to create the loop."


async def fulfillment_agent(loop_id: str, context: dict[str, Any]) -> str:
    """Drive execution of closed loop; call tools (Closed-Loop API, observability, ticketing)."""
    import httpx
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.post(f"{settings.closed_loop_api_url}/api/v1/closed-loops/{loop_id}/activate")
            if r.status_code == 200:
                return f"Loop {loop_id} activated."
    except Exception as e:
        return f"Fulfillment (activate) failed: {e}"
    return "Fulfillment agent: activate loop and run steps via Closed-Loop API."


async def verification_agent(loop_id: str) -> str:
    """Check whether intent is satisfied (KPIs, alarms, tickets); report to high-level view."""
    import httpx
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.get(f"{settings.status_service_url}/api/v1/status")
            if r.status_code == 200:
                data = r.json()
                for L in data.get("loops", []):
                    if str(L.get("loop_id")) == loop_id:
                        return f"Loop state: {L.get('state')}, last outcome: {L.get('last_outcome')}. Verify KPIs and alarms in high-level view."
    except Exception as e:
        return f"Verification check failed: {e}"
    return "Verification agent: check status service and observability for intent satisfaction."
