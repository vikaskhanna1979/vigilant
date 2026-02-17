"""Unified ticketing interface: create, update, list, resolve."""
from abc import ABC, abstractmethod
from datetime import datetime
from typing import Any


class TicketSummary:
    def __init__(
        self,
        id: str,
        title: str,
        state: str,
        created_at: datetime | None = None,
        updated_at: datetime | None = None,
        raw: dict[str, Any] | None = None,
    ):
        self.id = id
        self.title = title
        self.state = state
        self.created_at = created_at
        self.updated_at = updated_at
        self.raw = raw or {}


class TicketingAdapterBase(ABC):
    """Implement this via API (e.g. Jira, ServiceNow) or MCP client."""

    @abstractmethod
    async def create_ticket(self, title: str, description: str = "", **kwargs: Any) -> TicketSummary:
        """Create a new ticket; return summary."""
        pass

    @abstractmethod
    async def update_ticket(self, ticket_id: str, **kwargs: Any) -> TicketSummary | None:
        """Update ticket (e.g. state, assignee); return updated summary or None."""
        pass

    @abstractmethod
    async def list_open_tickets(self, limit: int = 50) -> list[TicketSummary]:
        """List open (unresolved) tickets."""
        pass

    @abstractmethod
    async def resolve_ticket(self, ticket_id: str, resolution: str = "") -> bool:
        """Mark ticket resolved. Return True on success."""
        pass
