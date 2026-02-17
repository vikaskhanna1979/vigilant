"""API-based reference adapter: Prometheus + Alertmanager."""
import httpx
from typing import Any

from .base import ObservabilityAdapterBase, AlertSummary


class PrometheusAdapter(ObservabilityAdapterBase):
    def __init__(self, base_url: str = "http://localhost:9090", timeout: float = 10.0):
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    async def list_active_alerts(self) -> list[AlertSummary]:
        # Alertmanager API: /api/v2/alerts?active=true
        alerts_url = f"{self.base_url.replace(':9090', ':9093')}/api/v2/alerts" if ":9090" in self.base_url else f"{self.base_url}/api/v1/alerts"
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                r = await client.get(alerts_url, params={"state": "firing"})
                r.raise_for_status()
                data = r.json()
        except Exception:
            return []
        if isinstance(data, dict) and "data" in data:
            data = data["data"]
        if not isinstance(data, list):
            return []
        out = []
        for a in data:
            labels = a.get("labels", {}) if isinstance(a, dict) else {}
            out.append(AlertSummary(
                id=a.get("fingerprint", a.get("id", str(hash(str(a))))),
                name=labels.get("alertname", a.get("annotations", {}).get("summary", "alert")),
                severity=labels.get("severity", "unknown"),
                state=a.get("state", "firing"),
                resource=labels.get("instance") or labels.get("job"),
            ))
        return out

    async def query_metric(self, query: str) -> list[dict[str, Any]]:
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                r = await client.get(f"{self.base_url}/api/v1/query", params={"query": query})
                r.raise_for_status()
                data = r.json()
        except Exception:
            return []
        result = data.get("data", {}).get("result", [])
        return result if isinstance(result, list) else []

    async def health_check(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=2.0) as client:
                r = await client.get(f"{self.base_url}/-/healthy")
                return r.status_code == 200
        except Exception:
            return False
