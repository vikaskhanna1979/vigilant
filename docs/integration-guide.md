# Integration Guide: API and MCP

Integrate existing observability and ticketing systems with the PN360 portal in an **easy, intuitive way** via **API (REST/OpenAPI)** or **MCP (Model Context Protocol)**.

## API interface (REST / OpenAPI)

**When to use**: Your system exposes REST/OpenAPI (e.g. Prometheus, Jira, Grafana).

**Observability**

- Set `PROMETHEUS_URL` (and optionally Alertmanager) in the aggregation service or adapter config.
- Reference adapter: `adapters/observability/prometheus.py`. Implements unified interface: `list_active_alerts()`, `query_metric()`, `health_check()`.
- Add more API-based adapters (Grafana, Datadog, ELK) by implementing `ObservabilityAdapterBase` and calling the vendor HTTP API.

**Ticketing**

- Set `JIRA_URL` and `JIRA_TOKEN` (or equivalent) for the Jira adapter.
- Reference adapter: `adapters/ticketing/jira.py`. Implements: `create_ticket()`, `update_ticket()`, `list_open_tickets()`, `resolve_ticket()`.
- For ServiceNow or custom REST, implement `TicketingAdapterBase` with your API client.

**Config**

- Use environment variables or a config file (e.g. `deploy/config/.env`). Portal or admin UI can offer an "Add integration" flow: choose type (observability / ticketing), enter base URL and credentials.

## MCP interface (Model Context Protocol)

**When to use**: Your system is exposed as an MCP server, or you want AI/agent tooling to integrate via MCP.

**Portal as MCP client**

- Configure "Connect via MCP" with the MCP server URL (e.g. SSE endpoint or stdio transport).
- Observability: use `adapters/observability/mcp_client.py` (stub in boilerplate; implement by calling MCP tools for alerts/metrics).
- Ticketing: use `adapters/ticketing/mcp_client.py` (stub; implement by calling MCP tools for create/update/list/resolve).

**Portal as MCP server (optional)**

- `integration/mcp_server/` can expose closed-loop, status, or high-level view as MCP tools/resources so external AI apps (e.g. Cursor) can query or act on the portal.

**Unified interface**

- Whether the external system is connected via **API** or **MCP**, the rest of the portal (aggregation service, agents) uses the same internal interface. Adding a new stack = add an API adapter or MCP adapter that implements that interface.

## Examples

**Prometheus (API)**

```bash
export PROMETHEUS_URL=http://prometheus:9090
# Aggregation service will use PrometheusAdapter when this is set.
```

**Jira (API)**

```bash
export JIRA_URL=https://your-domain.atlassian.net
export JIRA_TOKEN=your-api-token
```

**MCP (stub)**

- In "Add integration" UI, choose "Connect via MCP" and enter the MCP server URL. Implement the MCP client in `mcp_client.py` to call the server’s tools and map responses to the unified interface.
