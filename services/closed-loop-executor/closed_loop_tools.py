"""
Closed-loop MCP tools: API wrappers for list_alarms, clear_alarm, get_loop, update_loop_state, ingest_status.
Used by both the executor steps and the MCP server.
"""
from datetime import datetime
from typing import Any
import httpx

from config import settings


async def list_alarms(
    resource_id: str | None = None,
    service_id: str | None = None,
    severity: str | None = None,
) -> list[dict[str, Any]]:
    """List open alarms from fault-api (TMF642)."""
    params: dict[str, str] = {}
    if resource_id:
        params["resource_id"] = resource_id
    if service_id:
        params["service_id"] = service_id
    if severity:
        params["severity"] = severity
    async with httpx.AsyncClient(timeout=10.0) as client:
        r = await client.get(f"{settings.fault_api_url}/api/v1/alarms", params=params or None)
    if r.status_code != 200:
        return []
    data = r.json()
    return data if isinstance(data, list) else []


async def get_alarm(alarm_id: str) -> dict[str, Any] | None:
    """Get one alarm by ID."""
    async with httpx.AsyncClient(timeout=10.0) as client:
        r = await client.get(f"{settings.fault_api_url}/api/v1/alarms/{alarm_id}")
    if r.status_code != 200:
        return None
    return r.json()


async def acknowledge_alarm(alarm_id: str, acknowledged_by: str = "system") -> bool:
    """Acknowledge an alarm."""
    async with httpx.AsyncClient(timeout=10.0) as client:
        r = await client.post(
            f"{settings.fault_api_url}/api/v1/alarms/{alarm_id}/acknowledge",
            params={"acknowledged_by": acknowledged_by},
        )
    return r.status_code == 200


async def clear_alarm(alarm_id: str) -> bool:
    """Clear an alarm."""
    async with httpx.AsyncClient(timeout=10.0) as client:
        r = await client.post(f"{settings.fault_api_url}/api/v1/alarms/{alarm_id}/clear")
    return r.status_code == 200


async def get_loop(loop_id: str) -> dict[str, Any] | None:
    """Get closed loop by ID from closed-loop-api."""
    async with httpx.AsyncClient(timeout=10.0) as client:
        r = await client.get(f"{settings.closed_loop_api_url}/api/v1/closed-loops/{loop_id}")
    if r.status_code != 200:
        return None
    return r.json()


async def update_loop_state(
    loop_id: str,
    state: str,
    last_run: datetime | None = None,
    last_outcome: str | None = None,
    kpi_snapshot: dict[str, float] | None = None,
) -> bool:
    """Set execution state (executing | succeeded | failed)."""
    body: dict[str, Any] = {"state": state}
    if last_run is not None:
        body["last_run"] = last_run.isoformat() + "Z"
    if last_outcome is not None:
        body["last_outcome"] = last_outcome
    if kpi_snapshot is not None:
        body["kpi_snapshot"] = kpi_snapshot
    async with httpx.AsyncClient(timeout=10.0) as client:
        r = await client.post(
            f"{settings.closed_loop_api_url}/api/v1/closed-loops/{loop_id}/execution-state",
            json=body,
        )
    return r.status_code == 200


async def ingest_status(
    loop_id: str,
    name: str,
    loop_type: str,
    state: str,
    last_run: datetime | None = None,
    last_outcome: str | None = None,
    kpi_snapshot: dict[str, float] | None = None,
) -> bool:
    """Ingest loop status into status-service for dashboard."""
    body: dict[str, Any] = {
        "loop_id": loop_id,
        "name": name,
        "loop_type": loop_type,
        "state": state,
    }
    if last_run is not None:
        body["last_run"] = last_run.isoformat() + "Z"
    if last_outcome is not None:
        body["last_outcome"] = last_outcome
    if kpi_snapshot is not None:
        body["kpi_snapshot"] = kpi_snapshot
    async with httpx.AsyncClient(timeout=10.0) as client:
        r = await client.post(f"{settings.status_service_url}/api/v1/status/ingest", json=body)
    return r.status_code in (200, 202)


async def list_alerts() -> list[dict[str, Any]]:
    """List active alerts from aggregation service (observability)."""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            r = await client.get(f"{settings.aggregation_service_url}/api/v1/high-level-view")
        if r.status_code != 200:
            return []
        data = r.json()
        return data.get("alerts") or []
    except Exception:
        return []


async def list_tickets() -> list[dict[str, Any]]:
    """List open tickets from aggregation service (ticketing)."""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            r = await client.get(f"{settings.aggregation_service_url}/api/v1/high-level-view")
        if r.status_code != 200:
            return []
        data = r.json()
        return data.get("tickets") or []
    except Exception:
        return []
