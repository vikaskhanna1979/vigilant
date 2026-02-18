"""Orchestrator API: trigger (HTTP), discover agents via A2A, invoke in parallel."""
import asyncio
import logging
from typing import Any

import httpx
from fastapi import APIRouter, HTTPException

from config import settings

router = APIRouter()
logger = logging.getLogger(__name__)


async def get_agent_card(base_url: str) -> dict | None:
    """GET A2A-style agent card from execution agent."""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.get(f"{base_url.rstrip('/')}/api/v1/agent-card")
        if r.status_code != 200:
            return None
        return r.json()
    except Exception as e:
        logger.warning("Failed to get agent card from %s: %s", base_url, e)
        return None


async def invoke_agent(base_url: str, body: dict[str, Any]) -> dict[str, Any]:
    """POST to agent's A2A run endpoint."""
    try:
        async with httpx.AsyncClient(timeout=settings.trigger_timeout_seconds) as client:
            r = await client.post(f"{base_url.rstrip('/')}/api/v1/a2a/run", json=body)
        return {"url": base_url, "status_code": r.status_code, "body": r.json() if r.status_code == 200 else r.text}
    except Exception as e:
        logger.warning("Invoke agent %s failed: %s", base_url, e)
        return {"url": base_url, "error": str(e)}


@router.get("/api/v1/agents")
async def list_agents():
    """Discover execution agents (A2A agent cards) from configured URLs."""
    urls = settings.get_agent_urls()
    cards = []
    for url in urls:
        card = await get_agent_card(url)
        if card:
            card["url"] = url
            cards.append(card)
    return {"agents": cards}


@router.post("/api/v1/trigger")
async def trigger(body: dict):
    """
    Trigger closed-loop execution on alarm (or other). Body: trigger (alarm|timer), alarm_id (optional), loop_id (optional).
    Orchestrator discovers agents and invokes them in parallel.
    """
    trigger_type = body.get("trigger", "alarm")
    alarm_id = body.get("alarm_id")
    loop_id = body.get("loop_id")
    urls = settings.get_agent_urls()
    if not urls:
        raise HTTPException(status_code=503, detail="No execution agents configured")
    # Optional: filter by capability via agent card (for now invoke all configured agents)
    run_body = {"trigger": trigger_type, "context": {}}
    if alarm_id:
        run_body["context"]["alarm_id"] = alarm_id
    if loop_id:
        run_body["loop_id"] = loop_id
    results = await asyncio.gather(*[invoke_agent(url, run_body) for url in urls])
    return {"trigger": trigger_type, "agents_invoked": len(urls), "results": results}
