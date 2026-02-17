# MCP server (optional)

Expose closed-loop, status, or high-level view as MCP tools/resources so external AI apps (e.g. Cursor, other agents) can query or act on the portal via MCP.

Implement here an MCP server that:
- Lists tools: e.g. list_closed_loops, get_loop_status, get_high_level_view, create_ticket.
- Calls the internal APIs (Closed-Loop API, Status Service, Aggregation Service, Ticketing adapter) and returns results in MCP format.
