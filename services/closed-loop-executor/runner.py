"""Run one closed loop: set executing, run steps, set succeeded/failed, ingest status (MCP tools)."""
from datetime import datetime

import closed_loop_tools as tools
from steps import step_detect, step_analyze, step_decide, step_execute, step_verify

STEP_ORDER = ["detect", "analyze", "decide", "execute", "verify"]


async def run_loop(loop: dict) -> None:
    """Execute one closed loop and update state/status via MCP tools."""
    loop_id = loop.get("id")
    if not loop_id:
        return
    loop_id_str = str(loop_id)
    name = loop.get("name", "")
    loop_type = loop.get("loop_type", "fault")
    steps = loop.get("steps") or []
    step_by_type = {s.get("step_type"): s for s in steps if s.get("step_type")}

    # 1) Set state to executing (MCP tool update_loop_state)
    ok = await tools.update_loop_state(loop_id_str, "executing", last_run=datetime.utcnow())
    if not ok:
        return

    context: dict = {}
    detect_output: dict = {}
    analyze_output: dict = {}
    decide_output: dict = {}
    execute_output: dict = {}

    try:
        for step_type in STEP_ORDER:
            step = step_by_type.get(step_type, {})
            config = step.get("config") or {}
            if step_type == "detect":
                detect_output = await step_detect(loop_type, config, context)
            elif step_type == "analyze":
                analyze_output = await step_analyze(detect_output, config)
            elif step_type == "decide":
                decide_output = await step_decide(analyze_output, config)
            elif step_type == "execute":
                execute_output = await step_execute(decide_output, config, context)
            elif step_type == "verify":
                pass
        success, kpi_snapshot = await step_verify(detect_output, execute_output, {}, context)
    except Exception:
        success = False
        kpi_snapshot = {}

    now = datetime.utcnow()
    state = "succeeded" if success else "failed"
    last_outcome = "succeeded" if success else "failed"

    # 2) Set final execution state (MCP tool)
    await tools.update_loop_state(loop_id_str, state, last_run=now, last_outcome=last_outcome, kpi_snapshot=kpi_snapshot)

    # 3) Ingest status for dashboard (MCP tool)
    await tools.ingest_status(loop_id_str, name, loop_type, state, last_run=now, last_outcome=last_outcome, kpi_snapshot=kpi_snapshot)
