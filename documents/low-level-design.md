# Low-Level Design: PN360 Closed-Loop Execution with A2A and MCP

This document describes the component-level design of the Programmable Network Portal (PN360) with emphasis on closed-loop execution, the orchestrator, execution agents, and their integration via A2A (Agent-to-Agent) and MCP (Model Context Protocol).

---

## 1. Purpose and Scope

- **Purpose**: Define the internal structure of backend services, their interfaces, data flows, and configuration so that the system can be implemented, extended, and operated consistently.
- **Scope**: All backend microservices (including closed-loop-api, closed-loop-executor, orchestrator), their REST and A2A/MCP interfaces, step execution logic, and portal integration points. Excludes detailed UI component design and infrastructure (Kubernetes/Helm) beyond Docker Compose.

---

## 2. Component Overview

| Component | Port | Responsibility |
|-----------|------|----------------|
| **closed-loop-api** | 8000 | CRUD and lifecycle for closed-loop definitions; state machine (draft/active/executing/succeeded/failed/paused); execution-state endpoint for executor. |
| **fault-api** | 8001 | TMF642-aligned alarm management: list, get, create, acknowledge, clear; filter by resource/service/severity. |
| **catalog-api** | 8002 | TMF633-aligned service catalog (subset). |
| **template-service** | 8003 | TOSCA/YANG template storage and validation. |
| **status-service** | 8004 | Aggregated closed-loop status; ingest endpoint for executor/orchestrator; optional WebSocket. |
| **intent-service** | 8005 | Intent/Fulfillment/Verification agents; chat and Apply (create loop + activate). |
| **aggregation-service** | 8006 | High-level view: loops (from status), alerts (observability), tickets (ticketing). |
| **closed-loop-executor** | 8007 | Polls active loops; runs detect→analyze→decide→execute→verify; updates state and status; A2A agent card and run endpoint; MCP tools (optional server). |
| **orchestrator** | 8008 | Discovers execution agents (A2A); triggers runs (e.g. on alarm); invokes agents in parallel. |
| **portal** | 5173 (dev) | React UI: Intent canvas, Designer, Dashboard (including Execution agents and Trigger run), AI Chat, High-level view. |

Supporting infrastructure: Postgres (5432), Redis (6379), RabbitMQ (5672, 15672).

---

## 3. Service-Level Design

### 3.1 Closed-Loop API (`services/closed-loop-api/`)

- **Responsibility**: Single source of truth for closed-loop definitions and state. Does not execute steps.
- **Key modules**: `api.py` (CRUD, activate, pause, retry, **execution-state**), `schemas.py` (ClosedLoopCreate, ClosedLoopResponse, **ExecutionStateUpdate**, LoopState, steps, KPIs).
- **Execution-state contract**: `POST /api/v1/closed-loops/{id}/execution-state` accepts `{ state, last_run?, last_outcome?, kpi_snapshot? }`. Allowed transitions: active/paused → executing; executing → succeeded/failed. Only the executor (or trusted caller) should use this endpoint.
- **Storage**: In-memory store in boilerplate; production should use PostgreSQL (already in docker-compose).

### 3.2 Closed-Loop Executor (`services/closed-loop-executor/`)

- **Responsibility**: Run active closed loops (detect→analyze→decide→execute→verify); update state and status; expose A2A and MCP interfaces.
- **Key modules**:
  - `main.py`: FastAPI app; background poll loop (tick every `POLL_INTERVAL_SECONDS`); `GET /api/v1/agent-card`, `POST /api/v1/a2a/run`.
  - `runner.py`: For each loop: set state to executing, run steps in order, set succeeded/failed, call status ingest.
  - `steps.py`: Step handlers (detect: list_alarms; analyze: stub; decide: stub; execute: clear_alarm/acknowledge_alarm; verify: list_alarms + kpi_snapshot). All use `closed_loop_tools`.
  - `closed_loop_tools.py`: Async helpers calling fault-api, closed-loop-api, status-service, aggregation-service (list_alerts, list_tickets).
  - `mcp_server.py`: Optional FastMCP server exposing tools: list_alarms, get_alarm, acknowledge_alarm, clear_alarm, get_loop, update_loop_state, ingest_status, list_alerts, list_tickets.
- **Dependencies**: closed-loop-api (list active, get loop, execution-state), fault-api (alarms), status-service (ingest), aggregation-service (alerts/tickets for MCP tools).
- **Config**: `CLOSED_LOOP_API_URL`, `FAULT_API_URL`, `STATUS_SERVICE_URL`, `AGGREGATION_SERVICE_URL`, `POLL_INTERVAL_SECONDS`.

### 3.3 Orchestrator (`services/orchestrator/`)

- **Responsibility**: Discover execution agents (A2A-style); trigger closed-loop runs (e.g. on alarm); invoke multiple agents in parallel.
- **Key modules**: `api.py` (GET /api/v1/agents, POST /api/v1/trigger), `config.py` (EXECUTION_AGENT_URLS, TRIGGER_TIMEOUT_SECONDS).
- **Discover**: For each URL in `EXECUTION_AGENT_URLS`, GET `{url}/api/v1/agent-card`. Returns list of agent cards (name, capabilities, url).
- **Trigger**: POST /api/v1/trigger with body `{ trigger, alarm_id?, loop_id? }`. For each configured agent URL, POST `{url}/api/v1/a2a/run` with same body using `asyncio.gather` (parallel). Returns aggregated results.
- **Config**: `EXECUTION_AGENT_URLS` (comma-separated), `TRIGGER_TIMEOUT_SECONDS`.

### 3.4 Intent Service (`services/intent-service/`)

- **Responsibility**: Chat (intent agent); Apply (create loop via closed-loop-api, optional activate, verification stub). Fulfillment agent currently only activates; orchestration of execution is done by the orchestrator and executor.
- **Integration**: Apply creates loop with five steps (detect, analyze, decide, execute, verify) and optional kpi_targets; calls closed-loop-api and optionally fulfillment_agent (activate). Does not call orchestrator or executor directly.

### 3.5 Status Service (`services/status-service/`)

- **Responsibility**: Store and serve aggregated loop status for dashboard and high-level view. Ingest endpoint called by executor after each run.
- **Contract**: `POST /api/v1/status/ingest` accepts `{ loop_id, name, loop_type, state, last_run?, last_outcome?, kpi_snapshot? }`. `GET /api/v1/status` returns `{ loops[], updated_at }`.

### 3.6 Fault API (`services/fault-api/`)

- **Responsibility**: TMF642 subset: alarms (list, get, create, acknowledge, clear). Used by executor for detect (list_alarms) and execute (clear_alarm, acknowledge_alarm).
- **No change** required for minimal E2E; optional future: publish alarm events to RabbitMQ for event-driven trigger.

### 3.7 Aggregation Service (`services/aggregation-service/`)

- **Responsibility**: Single API for portal: high-level view (loops from status-service, alerts from observability adapter, tickets from ticketing adapter). Consumed by executor MCP tools (list_alerts, list_tickets) to expose observability/ticketing to execution agents.

---

## 4. Interface Contracts

### 4.1 REST (key endpoints)

| Service | Method | Path | Purpose |
|---------|--------|------|---------|
| closed-loop-api | POST | /api/v1/closed-loops/{id}/execution-state | Set state to executing/succeeded/failed (executor only). |
| closed-loop-executor | GET | /api/v1/agent-card | A2A agent card (name, capabilities). |
| closed-loop-executor | POST | /api/v1/a2a/run | Run loop(s): body `{ loop_id?, trigger?, context? }`. |
| orchestrator | GET | /api/v1/agents | List execution agents (discovery). |
| orchestrator | POST | /api/v1/trigger | Trigger run on all agents: body `{ trigger, alarm_id?, loop_id? }`. |
| status-service | POST | /api/v1/status/ingest | Ingest loop status (executor). |

### 4.2 A2A (simplified)

- **Agent card**: GET `{base_url}/api/v1/agent-card` → `{ name, description?, capabilities[], version? }`. Used by orchestrator for discovery; capabilities (e.g. "closed_loop", "fault") can be used for selection (current implementation invokes all configured URLs).
- **Run**: POST `{base_url}/api/v1/a2a/run` with JSON body. Executor interprets `loop_id` (run one loop) or absence (run all active loops). Returns `{ task_id, status, results? }`.

### 4.3 MCP (execution agent tools)

When the MCP server is run (`python mcp_server.py` in closed-loop-executor), the following tools are exposed. Each maps to `closed_loop_tools` or aggregation:

- **list_alarms**, **get_alarm**, **acknowledge_alarm**, **clear_alarm** → fault-api.
- **get_loop**, **update_loop_state** → closed-loop-api.
- **ingest_status** → status-service.
- **list_alerts**, **list_tickets** → aggregation-service (high-level-view).

---

## 5. Data Flow and Sequences

### 5.1 Poll-based execution (executor only)

1. Executor background task wakes every `POLL_INTERVAL_SECONDS`.
2. GET closed-loop-api `/api/v1/closed-loops?state=active`.
3. For each loop: POST execution-state (executing); run steps (detect→analyze→decide→execute→verify) via closed_loop_tools; POST execution-state (succeeded/failed); POST status-service ingest.

### 5.2 Trigger-based execution (orchestrator + executor)

1. Portal or external system calls orchestrator `POST /api/v1/trigger` with e.g. `{ "trigger": "alarm" }`.
2. Orchestrator GETs each `EXECUTION_AGENT_URLS` agent card (optional filter by capability).
3. Orchestrator POSTs to each agent `POST /api/v1/a2a/run` with same body in parallel (`asyncio.gather`).
4. Each executor receives run request: GETs active loops from closed-loop-api, runs each loop (same as 5.1 step 3), returns result.

### 5.3 Portal: Execution agents and Trigger run

1. Dashboard loads: GET orchestrator `/api/v1/agents` → list of agent cards; GET closed-loop-api for loops; GET aggregation for alerts/tickets.
2. User clicks "Trigger run (alarm)": POST orchestrator `/api/v1/trigger` with `{ "trigger": "alarm" }`.
3. Orchestrator invokes all agents in parallel; portal shows result message and refreshes loops/agents.

---

## 6. Configuration Summary

| Variable | Service | Default | Description |
|----------|---------|---------|-------------|
| CLOSED_LOOP_API_URL | executor, intent | http://localhost:8000 | Closed-loop API base URL. |
| FAULT_API_URL | executor | http://localhost:8001 | Fault (alarm) API base URL. |
| STATUS_SERVICE_URL | executor, intent, aggregation | http://localhost:8004 | Status service base URL. |
| AGGREGATION_SERVICE_URL | executor | http://localhost:8006 | Aggregation service (for list_alerts, list_tickets). |
| POLL_INTERVAL_SECONDS | executor | 30 | Seconds between poll cycles for active loops. |
| EXECUTION_AGENT_URLS | orchestrator | http://localhost:8007 | Comma-separated execution agent base URLs. |
| TRIGGER_TIMEOUT_SECONDS | orchestrator | 60 | Timeout for each agent invoke on trigger. |
| VITE_ORCHESTRATOR_API_URL | portal | http://localhost:8008 | Orchestrator base URL for Dashboard agents/trigger. |

---

## 7. Deployment View

- **Docker Compose** (default): All backend services run in containers; portal runs on host (`cd portal && npm run dev`). Executor and orchestrator are part of `docker compose up`.
- **Scaling**: closed-loop-api, fault-api, status-service, executor, orchestrator are stateless; scale by adding replicas. Single writer to status ingest and execution-state per loop_id to avoid races.
- **Optional MCP server**: Run separately (e.g. `python mcp_server.py` from `services/closed-loop-executor` on a different port) if external MCP clients (e.g. Cursor, other agents) need to call the tools. The executor’s step logic uses the same `closed_loop_tools` without requiring the MCP server to be up.

---

## 8. References

- **High-level / E2E**: `documents/closed-loop-telco-e2e.md`
- **Integration (API, MCP, A2A)**: `docs/integration-guide.md`
- **Runbooks**: `docs/runbooks.md`
- **Plan**: `documents/plan/pn_portal_boilerplate_plan_4c9ebaea.plan.md`
