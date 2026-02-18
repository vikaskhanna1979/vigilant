"""Step handlers: detect, analyze, decide, execute, verify (fault loop). Use closed_loop_tools."""
from typing import Any

import closed_loop_tools as tools


async def step_detect(loop_type: str, step_config: dict[str, Any], context: dict[str, Any]) -> dict[str, Any]:
    """Detect: for fault loops, fetch open alarms from fault-api (MCP tool list_alarms)."""
    if loop_type != "fault":
        return {"alarm_ids": [], "alarms": []}
    alarms = await tools.list_alarms(
        resource_id=step_config.get("resource_id"),
        service_id=step_config.get("service_id"),
        severity=step_config.get("severity"),
    )
    alarm_ids = [a["id"] for a in alarms if a.get("id")]
    return {"alarm_ids": alarm_ids, "alarms": alarms}


async def step_analyze(detect_output: dict[str, Any], step_config: dict[str, Any]) -> dict[str, Any]:
    """Analyze: stub – pick first alarm as root cause candidate."""
    alarm_ids = detect_output.get("alarm_ids") or []
    alarms = detect_output.get("alarms") or []
    if not alarm_ids:
        return {"action": "none", "alarm_id": None, "reason": "no_alarms"}
    return {"action": "clear", "alarm_id": alarm_ids[0], "alarms": alarms, "reason": "first_alarm"}


async def step_decide(analyze_output: dict[str, Any], step_config: dict[str, Any]) -> dict[str, Any]:
    """Decide: use analyze output (clear which alarm)."""
    return {
        "action": analyze_output.get("action", "none"),
        "alarm_id": analyze_output.get("alarm_id"),
    }


async def step_execute(
    decide_output: dict[str, Any], step_config: dict[str, Any], context: dict[str, Any]
) -> dict[str, Any]:
    """Execute: MCP tools acknowledge_alarm or clear_alarm."""
    action = decide_output.get("action", "none")
    alarm_id = decide_output.get("alarm_id")
    if action == "none" or not alarm_id:
        return {"done": True, "cleared": False}
    if action == "ack":
        ok = await tools.acknowledge_alarm(str(alarm_id))
    else:
        ok = await tools.clear_alarm(str(alarm_id))
    return {"done": True, "cleared": action == "clear" and ok}


async def step_verify(
    detect_output: dict[str, Any],
    execute_output: dict[str, Any],
    step_config: dict[str, Any],
    context: dict[str, Any],
) -> tuple[bool, dict[str, float]]:
    """Verify: re-fetch alarms via list_alarms, build KPI snapshot."""
    alarms = await tools.list_alarms()
    open_count = len([a for a in alarms if not a.get("cleared_at")])
    kpi_snapshot = {"open_alarm_count": float(open_count)}
    success = open_count == 0 or execute_output.get("cleared")
    return success, kpi_snapshot
