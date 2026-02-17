---
name: PN Portal Boilerplate Plan
overview: Plan for a Programmable Network Portal boilerplate that lets designers configure and track service/fault closed loops using TM Forum AN/PN standards, TOSCA/YANG templates, and an intent-based AI assistant tied to KPIs and closed-loop implementation.
todos: []
isProject: false
---

# Programmable Network Portal Boilerplate – Plan

## 1. Scope and Standards Alignment

### 1.1 TM Forum AN (Autonomous Networks) Scope

- **Closed-loop design and tracking**: Align with **IG1373** (AN Use Cases: Self-Healing and Closed-Loop Automation), **TR284C** (AI Closed Loop Automation APIs), and **GB1076** (Closed Loop and Intent Management).
- **Effectiveness**: Use **IG1256** / **IG1256B** for Key Effectiveness Indicators (KEIs) and high-value scenario indicators (KBI–KEI–KCI).
- **Anomaly/assurance**: Reference **TR284A** (Closed Loop AI Models – Anomaly Management) and **IG1219** (AI Closed-Loop Automation – Anomaly Detection and Resolution) for proactive assurance and CLAM-style flows.

### 1.2 TM Forum PN / ODA Scope

- **Fault management**: **TMFC043** (Fault Management) and **TMF642** (Alarm Management API) for alarms, problem candidates, and corrective actions.
- **Service assurance and fulfillment**: **ODA Production** guidelines (**GB999**), **IG1224** (NaaS Service Fulfillment), **TMFC006** (Service Catalog), **TMF633** (Service Catalog API), and **TMF657** (Service Quality Management) where relevant.
- **Component model**: ODA-style components (APIs, events, metadata) as the integration model for the portal’s backend services.

### 1.3 Template Standards

- **TOSCA**: Use TOSCA Simple Profile (and NFV profile where useful) for **service and topology definitions** (e.g. closed-loop workflows, service templates, node types).
- **YANG**: Use for **data and configuration models** (alarm/service/closed-loop state, KPIs, intent parameters) and optional northbound exposure.

---

## 2. High-Level Architecture

```mermaid
flowchart TB
  subgraph portal [Portal Frontend]
    DesignerUI[Closed-Loop Designer]
    StatusDashboard[Status Dashboard]
    AIChat[Intent AI Assistant]
    TemplateEditor[TOSCA/YANG Editor]
  end

  subgraph gateway [API Gateway]
    GW[Rate Limit / Auth / Routing]
  end

  subgraph backend [Backend Microservices]
    LoopAPI[Closed-Loop Config API]
    FaultAPI[Fault Management API - TMF642]
    CatalogAPI[Service Catalog API - TMF633]
    TemplateSvc[Template Service - TOSCA/YANG]
    StatusSvc[Closed-Loop Status Service]
    IntentSvc[Intent & KPI Service]
  end

  subgraph ai [AI Layer]
    LLM[LLM / Embeddings]
    IntentEngine[Intent to Use-Case/KPI Mapper]
  end

  subgraph store [State and Events]
    DB[(Primary DB)]
    Cache[(Redis Cache)]
    MQ[Message Broker]
  end

  DesignerUI --> GW
  StatusDashboard --> GW
  AIChat --> GW
  TemplateEditor --> GW
  GW --> LoopAPI
  GW --> FaultAPI
  GW --> CatalogAPI
  GW --> TemplateSvc
  GW --> StatusSvc
  GW --> IntentSvc
  IntentSvc --> IntentEngine
  IntentEngine --> LLM
  IntentSvc --> LoopAPI
  IntentSvc --> StatusSvc
  Backend --> DB
  Backend --> Cache
  Backend --> MQ
```



- **Portal**: Single frontend (e.g. React/Vue) with designer UI, status dashboard, template editor, and AI chat.
- **API Gateway**: Single entry (e.g. Kong/NGINX/Traefik) for auth, rate limit, and routing to microservices.
- **Backend**: Stateless FastAPI services; closed-loop config, fault (TMF642-aligned), catalog (TMF633-aligned), template (TOSCA/YANG), status, and intent/KPI.
- **AI**: Intent/use-case and KPI mapping service that calls LLM and ties to closed-loop config and status.
- **State**: DB for config and status; Redis for session/cache; message broker for async/events (e.g. closed-loop state changes).

---

## 3. Functional Modules

### 3.1 Closed-Loop Designer (Service and Fault)

- **Service closed loop**: Define detect → analyze → decide → execute (and optional verify) for service assurance/fulfillment (e.g. SLA, quality, fulfillment steps).
- **Fault closed loop**: Define same loop for fault/anomaly (alarm → root cause → remediation → verify), aligned with TMFC043 and TR284C/CLAM.
- **Designer capabilities**: Visual or form-based definition of loop steps, triggers (thresholds, events), actions (TMF642/TMF633 or internal APIs), and success/failure criteria.
- **Persistence**: Store loop definitions as structured config (e.g. JSON/YAML) and optionally generate or link TOSCA workflows.

### 3.2 Closed-Loop Status Tracking

- **State model**: Per closed-loop instance: draft → active → executing (with step state) → succeeded / failed / paused.
- **Dashboard**: List of loops (service vs fault), filters, status, last run, KPI/KEI snapshots.
- **Real-time**: Optional updates via WebSocket or server-sent events from Status Service; events published to message broker for audit and integration.

### 3.3 Template and Service Definition (TOSCA and YANG)

- **TOSCA**: 
  - Node types for “closed loop”, “service”, “fault policy”, “KPI”.
  - Relationship types for triggers and actions.
  - Topology templates for concrete service/fault loops that the portal can import/export and use for deployment or documentation.
- **YANG**: 
  - Modules for closed-loop config, alarm/service view, KPI/KEI, and intent parameters.
  - Used for validation, optional northbound config interface, and consistency with fault/service data.
- **Template service**: CRUD for TOSCA/YANG artifacts; validation (syntax and basic semantics); versioning; link templates to loop definitions.

### 3.4 Intent AI Assistant

- **Input**: Natural language from designers (use-cases, high-level intent, e.g. “auto-heal cell outages” or “assure video quality for premium slice”).
- **Behavior**:
  - Parse intent and suggest or create **use-cases** (e.g. IG1373-style scenarios).
  - Map to **KPIs/KEIs** (IG1256/1256B) and optionally to ODA/Production metrics.
  - Suggest or generate **closed-loop definitions** (steps, triggers, actions) and link to TOSCA/YANG templates.
- **Integration**: Intent service calls LLM (and optional embeddings for retrieval); reads/writes Closed-Loop Config API and Template Service; reads Status and Catalog for context.
- **UX**: Chat in designer UI; optional “implement” action that creates or updates loop + template and shows status.

---

## 4. API and Integration Design

### 4.1 TM Forum–aligned APIs (backend implementation)

- **TMF642 (Alarm Management)**: Implement a subset (e.g. alarm list, acknowledge, clear, filter by resource/service) so the portal and fault closed loops can consume/produce alarms.
- **TMF633 (Service Catalog)**: Implement a subset (e.g. service specification CRUD, query) for service definitions used in service assurance/fulfillment loops.
- **Custom Closed-Loop API**: REST API for closed-loop CRUD, instantiation, and control (activate/pause/retry); payloads aligned with TR284C/GB1076 concepts (intent, loop type, steps, KPIs).

### 4.2 Events and Async

- Emit domain events (e.g. `ClosedLoop.Activated`, `ClosedLoop.StepCompleted`, `Alarm.Cleared`) to the message broker for status aggregation, audit, and downstream systems.

---

## 5. Technology Stack (Recommendations)


| Layer          | Choice                                                    | Rationale                                                      |
| -------------- | --------------------------------------------------------- | -------------------------------------------------------------- |
| Frontend       | React or Vue 3                                            | Component-based; good for designer and dashboard UIs           |
| API Gateway    | Kong or Traefik                                           | Rate limit, auth, routing; aligns with your gateway preference |
| Backend        | FastAPI (Python 3.11+)                                    | Async, OpenAPI, fits microservices and serverless              |
| DB             | PostgreSQL                                                | Structured config, status, audit                               |
| Cache          | Redis                                                     | Sessions, status cache, rate limiting                          |
| Message broker | RabbitMQ or Kafka                                         | Events and async closed-loop updates                           |
| TOSCA          | pyang or tosca-parser / custom parser                     | Parse and validate TOSCA templates                             |
| YANG           | pyang                                                     | Validate and optionally emit JSON schema for APIs              |
| AI             | OpenAI / Azure OpenAI or local LLM + LangChain/LlamaIndex | Intent parsing, use-case and KPI mapping                       |


---

## 6. Project Structure (Boilerplate)

```
pn360/
├── api-gateway/                 # Gateway config (Kong/Traefik)
├── services/
│   ├── closed-loop-api/         # Closed-loop CRUD and control (FastAPI)
│   ├── fault-api/               # TMF642-aligned alarm API (FastAPI)
│   ├── catalog-api/             # TMF633-aligned service catalog (FastAPI)
│   ├── template-service/        # TOSCA/YANG storage and validation (FastAPI)
│   ├── status-service/          # Closed-loop status and dashboard backend (FastAPI)
│   └── intent-service/          # AI intent → use-case/KPI/loop (FastAPI)
├── portal/                      # Frontend (React/Vue)
│   ├── src/
│   │   ├── designer/            # Closed-loop designer UI
│   │   ├── dashboard/           # Status dashboard
│   │   ├── templates/           # TOSCA/YANG editor/import
│   │   └── ai-chat/             # Intent AI chat
├── schemas/                     # Shared YANG + TOSCA examples
│   ├── yang/                    # YANG modules (closed-loop, kpi, alarm view)
│   └── tosca/                   # TOSCA node types and topology templates
├── docs/                        # Scope doc (AN/PN refs), API overview
├── docker-compose.yml           # Local run (all services, DB, Redis, broker)
└── README.md                    # Setup, scope, and standards references
```

---

## 7. Deliverables (Boilerplate Scope)

1. **Repo layout** as above with placeholder/stub services and portal app.
2. **Closed-Loop API**: OpenAPI spec and FastAPI app with CRUD and state transitions for service/fault loops; DTOs aligned with TR284C/GB1076.
3. **Fault API**: TMF642-aligned subset (alarm list, get, ack, clear) with in-memory or DB-backed store for demo.
4. **Catalog API**: TMF633-aligned subset (service specification CRUD) for demo.
5. **Template service**: Upload/validate TOSCA and YANG; store in DB or object store; versioning fields.
6. **Status service**: Aggregate closed-loop status (from DB and/or events); REST and optional WebSocket for dashboard.
7. **Intent service**: REST and internal calls to LLM; map intent to use-case + KPI/KEI + suggested loop config; optional “apply” that calls Closed-Loop API.
8. **Portal**: Shell with navigation; designer (form or simple diagram), status dashboard (table/cards), template upload/editor, AI chat panel.
9. **Schemas**: Sample YANG modules (closed-loop, KPI, alarm view) and TOSCA node types + one topology template for a fault closed loop.
10. **Docs**: README with AN/PN standards list (IG1373, TR284/284A/284C, GB1076, IG1256, TMFC043, TMF642, TMF633, GB999, IG1224), architecture diagram, and how to run locally.

---

## 8. Out of Scope (Boilerplate)

- Full TMF642/TMF633 conformance and certification.
- Real network/OSS integration (only stubs or mock data).
- Production auth (OAuth2/SSO) – placeholders only.
- Full TOSCA orchestration engine (only parsing/validation and storage).
- Training or hosting of custom AI models; use existing LLM APIs.

---

## 9. Implementation Order

1. **Scaffold** repo, docker-compose, and one FastAPI service (e.g. closed-loop-api) with OpenAPI.
2. **Data models and APIs** for closed-loop (config + status), then fault (TMF642 subset) and catalog (TMF633 subset).
3. **Template service** with TOSCA/YANG parsing and storage; add sample schemas under `schemas/`.
4. **Status service** and event emission from closed-loop and fault flows; optional WebSocket.
5. **Intent service** with LLM integration and mapping to use-case/KPI/loop; “apply” to closed-loop API.
6. **Portal** shell, designer, dashboard, template UI, and AI chat.
7. **API gateway** config and **docs** (README + scope/standards).

This gives a single, coherent boilerplate that fits TM Forum AN/PN, uses TOSCA/YANG for definition, and provides an intuitive intent-based AI path to closed-loop design and status tracking.