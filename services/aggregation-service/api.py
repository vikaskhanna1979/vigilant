"""GET /high-level-view: aggregate status + observability + ticketing."""
import sys
from pathlib import Path
# Allow importing adapters when run from repo root (e.g. PYTHONPATH=.)
if str(Path(__file__).resolve().parents[2]) not in sys.path:
    sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from datetime import datetime
from fastapi import APIRouter, HTTPException
import httpx

from config import settings
from schemas import HighLevelViewResponse, LoopStatusItem, AlertItem, TicketItem

router = APIRouter()


@router.get("/high-level-view", response_model=HighLevelViewResponse)
async def get_high_level_view():
    """Single API for portal: closed-loop status + observability alerts + ticketing."""
    loops: list[LoopStatusItem] = []
    alerts: list[AlertItem] = []
    tickets: list[TicketItem] = []

    # Status service
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.get(f"{settings.status_service_url}/api/v1/status")
            if r.status_code == 200:
                data = r.json()
                for L in data.get("loops", []):
                    loops.append(LoopStatusItem(
                        loop_id=L["loop_id"],
                        name=L["name"],
                        loop_type=L["loop_type"],
                        state=L["state"],
                        last_run=L.get("last_run"),
                        last_outcome=L.get("last_outcome"),
                        kpi_snapshot=L.get("kpi_snapshot"),
                    ))
    except Exception:
        pass

    # Observability adapter (Prometheus stub if no URL)
    try:
        from adapters.observability import PrometheusAdapter
        obs = PrometheusAdapter(base_url=settings.prometheus_url)
        alert_list = await obs.list_active_alerts()
        for a in alert_list:
            alerts.append(AlertItem(id=a.id, name=a.name, severity=a.severity, state=a.state, resource=a.resource))
    except Exception:
        pass

    # Ticketing adapter (Jira if configured)
    if settings.jira_url and settings.jira_token:
        try:
            from adapters.ticketing import JiraAdapter
            tick = JiraAdapter(settings.jira_url, settings.jira_token)
            ticket_list = await tick.list_open_tickets(limit=20)
            for t in ticket_list:
                tickets.append(TicketItem(id=t.id, title=t.title, state=t.state))
        except Exception:
            pass

    return HighLevelViewResponse(
        closed_loops=loops,
        alerts=alerts,
        tickets=tickets,
        updated_at=datetime.utcnow(),
    )
