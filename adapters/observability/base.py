"""Unified observability interface: query metrics, list active alerts, get health."""
from abc import ABC, abstractmethod
from typing import Any


class AlertSummary:
    def __init__(self, id: str, name: str, severity: str, state: str, resource: str | None = None):
        self.id = id
        self.name = name
        self.severity = severity
        self.state = state
        self.resource = resource


class ObservabilityAdapterBase(ABC):
    """Implement this via API (e.g. Prometheus) or MCP client."""

    @abstractmethod
    async def list_active_alerts(self) -> list[AlertSummary]:
        """List currently firing alerts."""
        pass

    @abstractmethod
    async def query_metric(self, query: str) -> list[dict[str, Any]]:
        """Run a metric query (e.g. PromQL); return list of series/values."""
        pass

    @abstractmethod
    async def health_check(self) -> bool:
        """Return True if the observability backend is reachable."""
        pass
