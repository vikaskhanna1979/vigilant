"""API-based reference adapter: Jira REST API."""
import httpx
from datetime import datetime
from typing import Any

from .base import TicketingAdapterBase, TicketSummary


class JiraAdapter(TicketingAdapterBase):
    def __init__(self, base_url: str, token: str, timeout: float = 10.0):
        self.base_url = base_url.rstrip("/")
        self.token = token
        self.timeout = timeout
        self._headers = {"Authorization": f"Bearer {token}", "Accept": "application/json", "Content-Type": "application/json"}

    async def create_ticket(self, title: str, description: str = "", **kwargs: Any) -> TicketSummary:
        project = kwargs.get("project", "PN360")
        payload = {"fields": {"project": {"key": project}, "summary": title, "description": description, "issuetype": {"name": kwargs.get("issuetype", "Task")}}}
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                r = await client.post(f"{self.base_url}/rest/api/3/issue", headers=self._headers, json=payload)
                r.raise_for_status()
                data = r.json()
        except Exception:
            return TicketSummary(id="", title=title, state="unknown")
        return TicketSummary(
            id=data.get("key", ""),
            title=title,
            state="open",
            raw=data,
        )

    async def update_ticket(self, ticket_id: str, **kwargs: Any) -> TicketSummary | None:
        try:
            fields = {}
            if "state" in kwargs or "transition" in kwargs:
                # Jira uses transitions; simplified: update summary/description
                pass
            if "summary" in kwargs:
                fields["summary"] = kwargs["summary"]
            if "description" in kwargs:
                fields["description"] = kwargs["description"]
            if fields:
                async with httpx.AsyncClient(timeout=self.timeout) as client:
                    await client.put(f"{self.base_url}/rest/api/3/issue/{ticket_id}", headers=self._headers, json={"fields": fields})
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                r = await client.get(f"{self.base_url}/rest/api/3/issue/{ticket_id}", headers=self._headers)
                r.raise_for_status()
                data = r.json()
        except Exception:
            return None
        f = data.get("fields", {})
        return TicketSummary(id=data.get("key", ticket_id), title=f.get("summary", ""), state=f.get("status", {}).get("name", "unknown"), raw=data)

    async def list_open_tickets(self, limit: int = 50) -> list[TicketSummary]:
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                r = await client.get(
                    f"{self.base_url}/rest/api/3/search",
                    headers=self._headers,
                    params={"jql": "resolution = Unresolved ORDER BY updated DESC", "maxResults": limit, "fields": "summary,status,created,updated"},
                )
                r.raise_for_status()
                data = r.json()
        except Exception:
            return []
        out = []
        for i in data.get("issues", []):
            f = i.get("fields", {})
            out.append(TicketSummary(id=i.get("key", ""), title=f.get("summary", ""), state=f.get("status", {}).get("name", "unknown"), created_at=None, updated_at=None, raw=i))
        return out

    async def resolve_ticket(self, ticket_id: str, resolution: str = "") -> bool:
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                # Get available transitions for "Done"
                tr = await client.get(f"{self.base_url}/rest/api/3/issue/{ticket_id}/transitions", headers=self._headers)
                tr.raise_for_status()
                transitions = tr.json().get("transitions", [])
                done_id = next((t["id"] for t in transitions if t.get("name", "").lower() == "done"), transitions[0]["id"] if transitions else None)
                if done_id:
                    await client.post(f"{self.base_url}/rest/api/3/issue/{ticket_id}/transitions", headers=self._headers, json={"transition": {"id": done_id}})
                    return True
        except Exception:
            pass
        return False
