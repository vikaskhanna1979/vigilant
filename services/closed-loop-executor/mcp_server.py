"""
MCP server exposing closed-loop tools: list_alarms, clear_alarm, get_loop, update_loop_state, ingest_status.
Run with: python -m mcp_server (or uv run mcp run mcp_server.py with streamable-http).
"""
from datetime import datetime

from mcp.server.fastmcp import FastMCP

import closed_loop_tools as tools

mcp = FastMCP("Closed-Loop Execution Tools", json_response=True)


@mcp.tool()
async def list_alarms(
    resource_id: str | None = None,
    service_id: str | None = None,
    severity: str | None = None,
) -> list[dict]:
    """List open alarms from fault-api (TMF642). Filter by resource_id, service_id, or severity."""
    return await tools.list_alarms(resource_id=resource_id, service_id=service_id, severity=severity)


@mcp.tool()
async def get_alarm(alarm_id: str) -> dict | None:
    """Get one alarm by ID from fault-api."""
    return await tools.get_alarm(alarm_id)


@mcp.tool()
async def acknowledge_alarm(alarm_id: str, acknowledged_by: str = "system") -> bool:
    """Acknowledge an alarm via fault-api."""
    return await tools.acknowledge_alarm(alarm_id, acknowledged_by=acknowledged_by)


@mcp.tool()
async def clear_alarm(alarm_id: str) -> bool:
    """Clear an alarm via fault-api."""
    return await tools.clear_alarm(alarm_id)


@mcp.tool()
async def get_loop(loop_id: str) -> dict | None:
    """Get closed loop by ID from closed-loop-api."""
    return await tools.get_loop(loop_id)


@mcp.tool()
async def update_loop_state(
    loop_id: str,
    state: str,
    last_run: str | None = None,
    last_outcome: str | None = None,
    kpi_snapshot: dict[str, float] | None = None,
) -> bool:
    """Set execution state (executing | succeeded | failed). last_run: ISO datetime string."""
    dt = datetime.fromisoformat(last_run.replace("Z", "+00:00")) if last_run else None
    return await tools.update_loop_state(
        loop_id, state, last_run=dt, last_outcome=last_outcome, kpi_snapshot=kpi_snapshot
    )


@mcp.tool()
async def ingest_status(
    loop_id: str,
    name: str,
    loop_type: str,
    state: str,
    last_run: str | None = None,
    last_outcome: str | None = None,
    kpi_snapshot: dict[str, float] | None = None,
) -> bool:
    """Ingest loop status into status-service for dashboard. last_run: ISO datetime string."""
    dt = datetime.fromisoformat(last_run.replace("Z", "+00:00")) if last_run else None
    return await tools.ingest_status(
        loop_id, name, loop_type, state, last_run=dt, last_outcome=last_outcome, kpi_snapshot=kpi_snapshot
    )


@mcp.tool()
async def list_alerts() -> list[dict]:
    """List active alerts from observability (via aggregation service)."""
    return await tools.list_alerts()


@mcp.tool()
async def list_tickets() -> list[dict]:
    """List open tickets from ticketing (via aggregation service)."""
    return await tools.list_tickets()


if __name__ == "__main__":
    mcp.run(transport="streamable-http", host="0.0.0.0", port=8008)
