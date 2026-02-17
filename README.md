# Programmable Network Portal (PN360)

Boilerplate for a **Programmable Network Portal** in the domain of service assurance, service fulfillment, fault management, and fault fulfillment. Designed with **microservice principles** for a **scalable, enterprise-level** solution.

## Scope and Standards

- **TM Forum AN**: IG1373, TR284C, GB1076, IG1256/1256B, TR284A, IG1219 (closed-loop, intent, KEIs).
- **TM Forum PN/ODA**: TMFC043, TMF642, GB999, IG1224, TMFC006, TMF633, TMF657.
- **Templates**: TOSCA (service/topology), YANG (data/config models).
- **Integration**: API (REST/OpenAPI) and MCP for observability and ticketing.

## Architecture

- **Portal**: Intent and KPI canvas, closed-loop designer, status dashboard, templates, AI chat, high-level view; **Ask AI** in each section.
- **Backend**: Stateless FastAPI microservices (closed-loop, fault, catalog, template, status, intent, aggregation); API-first, resilience (circuit breaker, retries), async/events.
- **Agentic AI**: Intent, Fulfillment, Verification agents; intent fulfillment closed loop.
- **Adapters**: Observability and ticketing via API or MCP; unified internal interface.

## Quick Start

**1. Create a virtual environment (recommended)**

```bash
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
```

Or run `./scripts/setup_venv.sh` from the repo root.

**2. Build and start backend services with Docker Compose**

```bash
docker compose build
docker compose up -d
```

This starts: Postgres, Redis, RabbitMQ, closed-loop-api (8000), fault-api (8001), catalog-api (8002), template-service (8003), status-service (8004), intent-service (8005), aggregation-service (8006).

**3. Build and run the UI on the host (no Docker)**

From the repo root (with or without the venv activated):

```bash
cd portal
npm install
npm run dev
```

Portal runs at http://localhost:5173 and talks to the backend services on localhost (8000–8006). Set `VITE_INTENT_API_URL` and `VITE_AGGREGATION_API_URL` if you use different hosts/ports.

**Summary**

| Step | Command | What runs where |
|------|---------|-----------------|
| Venv | `python3 -m venv .venv && source .venv/bin/activate` | Local shell |
| Backend | `docker compose up -d` | All backend services in Docker |
| UI | `cd portal && npm install && npm run dev` | Portal on host (Vite) |

- API docs: http://localhost:8000/docs (closed-loop-api), and similar for 8001–8006.
- Portal: http://localhost:5173 (Vite dev server).

## Project Structure

- `services/` – Backend microservices (FastAPI).
- `adapters/` – Observability and ticketing adapters (API or MCP).
- `portal/` – Frontend (React/Vue).
- `schemas/` – YANG and TOSCA examples.
- `libs/` – Shared DTOs, resilience, logging.
- `deploy/` – Kubernetes, Dockerfiles, config.
- `docs/` – Integration guide, runbooks, API overview.

## Adapter Configuration

Configure observability and ticketing via environment or config:

- **API**: Set base URL and credentials (e.g. `PROMETHEUS_URL`, `JIRA_URL`, `JIRA_TOKEN`).
- **MCP**: Set MCP server URL/transport for observability or ticketing.

See `docs/integration-guide.md` for API and MCP options.

## Scaling and HA

- Services are stateless; scale by adding replicas behind the gateway.
- Use external PostgreSQL and Redis (replicas/clustering) for production.
- Health and readiness endpoints on each service; use with Kubernetes liveness/readiness probes.
- See `docs/runbooks.md` and `deploy/` for orchestration and ops.

## License

See LICENSE file.
