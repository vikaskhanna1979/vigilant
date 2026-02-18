# Closed Loop in a Telco Enterprise: Definition and End-to-End Integration

This document describes how closed loop is defined in the PN360/Vigilant system, how it should work underneath in a telco enterprise, and how it integrates end-to-end with the rest of the system.

---

## 1. How Closed Loop Is Defined in This System

### 1.1 Data and Config Model

- **YANG** (`schemas/yang/closed-loop.yang`): A closed loop has `id`, `name`, `loop-type` (service | fault), `state` (draft | active | executing | succeeded | failed | paused), `intent`, and `kpi-ids`.
- **API** (`services/closed-loop-api/schemas.py`): The same concept is extended with:
  - **Steps**: The standard TM Forum-style chain **detect → analyze → decide → execute → verify**. Each step is a `ClosedLoopStep` with `step_type` and `config`.
  - **Loop type**: `service` | `fault`.
  - **Domain**: `fault_management` | `service_assurance` | `service_fulfillment` (for grouping in the intent tree).
  - **KPIs**: `kpi_ids` and `kpi_targets` (e.g. MTTR ≤ 30 min).

So “closed loop” here is: a **declarative definition** (intent + steps + KPIs) plus a **state machine** (draft → active → executing → succeeded/failed/paused).

### 1.2 Two Loop Types (Telco Meaning)

From the plan and TOSCA:

- **Fault closed loop**: Alarm → root cause → remediation → verify (aligned with TMFC043, TR284C/CLAM, TMF642).
- **Service closed loop**: Detect → analyze → decide → execute → verify for **service assurance/fulfillment** (SLA, quality, fulfillment steps).

Same five-step pattern; the difference is what “detect” and “execute” connect to (alarms vs service/SLA events).

---

## 2. How It Should Work Underneath in a Telco Enterprise

Conceptually, “underneath” means: something **runs** the steps and drives state transitions.

1. **Trigger**
   - **Fault**: Alarms (e.g. from TMF642 Alarm API or network OSS) or anomaly events.
   - **Service**: Threshold/SLA events, quality metrics, or fulfillment triggers.

2. **Detect**
   - **Fault**: Subscribe to or poll alarms; filter by resource/service/severity.
   - **Service**: Evaluate KPIs/KEIs (e.g. IG1256) or fulfillment conditions.

3. **Analyze**
   - **Fault**: Root-cause analysis (e.g. TR284A/IG1219, CLAM-style).
   - **Service**: Identify cause of SLA/quality deviation or next fulfillment step.

4. **Decide**
   - Choose remediation/assurance action (which alarm to clear, which script/playbook, which TMF633 service action, etc.).

5. **Execute**
   - Call TMF642 (ack/clear), OSS/NMS APIs, scripts, or service catalog (TMF633) to perform the action.

6. **Verify**
   - Re-check alarms, KPIs, tickets; update loop outcome (succeeded/failed) and KPI snapshot.

7. **Status and audit**
   - Emit events (e.g. `ClosedLoop.Activated`, `ClosedLoop.StepCompleted`, `Alarm.Cleared`) to a message broker; Status Service (and optionally other systems) consume them for dashboards and audit.

So in a real telco, “closed loop” is not only the **definition** in the API/YANG/TOSCA; it’s that definition **plus** an **orchestrator/worker** that interprets the steps and talks to fault, catalog, and OSS.

---

## 3. End-to-End Integration With the System

### 3.1 Target End-to-End Flow

```
Intent (portal/AI) → Closed-Loop API (create/update loop)
       ↓
Activate → Orchestrator/worker picks up "active" loop
       ↓
Trigger: Fault API (alarms) / Observability (alerts) / Timer
       ↓
Run steps: Detect (e.g. poll TMF642) → Analyze → Decide → Execute (e.g. TMF642 clear, scripts) → Verify
       ↓
State: draft → active → executing [per step] → succeeded | failed
       ↓
Events → Message broker (RabbitMQ/Kafka) → Status Service (ingest) + Audit
       ↓
Dashboard / High-Level View (aggregation-service) + optional WebSocket
```

### 3.2 What Exists Today

| Piece | Role in E2E | In repo |
|-------|-------------|--------|
| **Closed-Loop API** | Source of truth for loop definitions and state (draft/active/pause/retry) | ✅ CRUD + activate/pause/retry; state transitions only, no step execution |
| **Intent service** | Creates loop from natural language and optionally activates it | ✅ Apply creates loop with 5 steps (empty `config`) and calls fulfillment_agent → activate |
| **Fulfillment agent** | “Start” the loop (activate) | ✅ Only calls `POST .../activate`; no step runner |
| **Fault API (TMF642)** | Source of alarms for **detect** and target for **execute** (ack/clear) | ✅ Alarm CRUD, ack, clear; not yet wired as trigger or action |
| **Status Service** | Aggregated status for dashboard and verification | ✅ REST + ingest; store is in-memory; no event consumer yet |
| **Aggregation service** | Single view (loops + alerts + tickets) | ✅ Calls Status Service and observability/ticketing adapters |
| **Verification agent** | Check if intent is met (state, KPIs, alarms) | ✅ Reads Status Service (and mentions alarms in reply) |

### 3.3 What’s Missing for True E2E

1. **Loop executor / orchestrator**
   - Listens for “active” loops (or is triggered by events).
   - Sets state to **executing**, runs **detect → analyze → decide → execute → verify** (using each step’s `config`).
   - For **fault** loops: **detect** = query Fault API (or subscribe to alarm events); **execute** = call Fault API ack/clear or run playbooks.
   - Updates loop state (succeeded/failed) and optionally step-level state.
   - No such component exists yet; the API only stores state and doesn’t run steps.

2. **Event flow into Status Service**
   - Plan says: emit `ClosedLoop.Activated`, `ClosedLoop.StepCompleted`, etc. to a broker.
   - Status Service should “in production populate from Closed-Loop API or event consumer”.
   - Today: status is only updated via `POST /ingest`; there is no event consumer or sync from Closed-Loop API, so the dashboard can show stale or empty status unless something else calls ingest.

3. **Sync between Closed-Loop API and Status Service**
   - Either: (a) the executor/orchestrator (or Closed-Loop API) publishes state changes to the broker and Status Service consumes them, or (b) Status Service (or a separate job) periodically reads from Closed-Loop API and writes into its store.
   - Right now the two stores are independent (closed-loop-api in-memory vs status-service in-memory).

4. **Step `config` and wiring**
   - Steps are created with empty `config: {}`. For E2E, **detect** would need e.g. alarm filters or KPI thresholds; **execute** would need API endpoints or playbook IDs; **analyze/decide** might need policy or ML model refs.
   - Designer/Intent could later fill these; the executor would read `config` to call Fault API, catalog, etc.

5. **Trigger mechanism**
   - In telco, fault loops are often triggered by **alarm creation/change** (e.g. from TMF642 or OSS). That implies an **event subscriber** or **webhook** that starts an execution of the right fault loop.
   - Not implemented yet; today the only “trigger” is manual Apply + activate.

---

## 4. Summary

- **Defined:** Closed loop is a **definition** (intent, steps detect→analyze→decide→execute→verify, KPIs, type service/fault) and a **state model** (draft → active → executing → succeeded/failed/paused), aligned with TM Forum (e.g. IG1373, TR284C, GB1076) and the repo’s YANG/TOSCA.
- **Underneath in telco:** An **orchestrator/worker** should run those steps: fault loops driven by alarms (TMF642) and possibly anomaly events; service loops by SLA/quality/fulfillment events; execute step calls real APIs (e.g. TMF642 clear, TMF633, OSS); verify updates outcome and KPIs; events feed status and audit.
- **Integration E2E:** The system already has the right building blocks (Closed-Loop API, Intent/Apply, Fault API, Status Service, aggregation). To make it work end-to-end you’d add: (1) a **closed-loop executor** that runs steps and updates state, (2) **event publish/consume** (and/or periodic sync) so Status Service reflects reality, and (3) **wiring** of the **detect** step to alarms (and optionally observability) and **execute** to Fault API (and catalog/OSS) using step `config`.

---

## 5. A2A and MCP architecture

The system integrates **A2A (Agent-to-Agent)** and **MCP (Model Context Protocol)** for closed-loop execution:

- **Orchestrator** (`services/orchestrator/`): On external trigger (e.g. alarm via `POST /api/v1/trigger`), discovers execution agents via A2A-style agent cards (`GET /api/v1/agents`), selects them by configuration, and invokes them **in parallel** via `POST /api/v1/a2a/run` on each agent.
- **Execution agents** (`services/closed-loop-executor/`): Run closed loops (detect→analyze→decide→execute→verify). Expose an **A2A-style** agent card and run endpoint; use **MCP tools** internally (and optionally expose an MCP server) for: list_alarms, clear_alarm, update_loop_state, ingest_status, list_alerts (observability), list_tickets (ticketing). MCP allows integration with company Observability and Ticketing systems via the aggregation service or adapters.
- **Portal**: Dynamically lists execution agents (from orchestrator) and lets operators **trigger a run** (e.g. on alarm); selection of which agents to run is driven by orchestrator config (`EXECUTION_AGENT_URLS`).

See **docs/integration-guide.md** (section “A2A and MCP for closed-loop execution”) for URLs, environment variables, and usage.

---

## 6. References in This Repo

- **YANG**: `schemas/yang/closed-loop.yang`
- **TOSCA**: `schemas/tosca/fault-closed-loop-types.yaml`
- **Closed-Loop API**: `services/closed-loop-api/` (schemas, api, main)
- **Closed-Loop Executor**: `services/closed-loop-executor/` (runner, steps, MCP tools, A2A run)
- **Orchestrator**: `services/orchestrator/` (A2A discover, trigger, parallel invoke)
- **Intent service**: `services/intent-service/` (api, agents)
- **Status service**: `services/status-service/` (api, ingest, websocket)
- **Fault API**: `services/fault-api/` (TMF642-aligned alarms)
- **Plan**: `documents/plan/pn_portal_boilerplate_plan_4c9ebaea.plan.md`
