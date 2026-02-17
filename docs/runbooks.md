# Runbooks and scaling/HA guidance

## Health and readiness

- Each service exposes `/health` (liveness) and `/ready` (readiness). Use these with Kubernetes liveness/readiness probes or your orchestrator.
- Closed-loop API: `GET /health`, `GET /ready`
- Fault API, Catalog API, Template Service, Status Service, Intent Service, Aggregation Service: same pattern.

## Scaling

- **Stateless services**: Scale out by adding replicas. No sticky sessions. Put a load balancer or API gateway in front.
- **Database**: Use a managed PostgreSQL with replicas or clustering for production. Each service can use its own schema or DB instance (microservice principle).
- **Redis**: Use Redis HA (cluster or Sentinel) for session/cache.
- **Message broker**: RabbitMQ or Kafka with multiple consumers for event processing.

## High availability

- Run at least 2 replicas per service and redundant API gateway.
- Configure PostgreSQL and Redis for HA where required.
- Health checks: fail fast and let the orchestrator restart or route away.

## Observability

- Each service should emit structured logs and (optionally) metrics/traces. Boilerplate includes health endpoints; add Prometheus metrics and OpenTelemetry tracing as you plug in your stack.
- Use the portal’s **high-level view** and **observability adapter** to pull alerts from your existing Prometheus/Grafana (or MCP) into one pane.

## Deployment

- **Docker**: Use `deploy/docker/Dockerfile.*` per service. Build from repo root so `COPY services/<name>/` and (for aggregation/intent) `COPY adapters/` work.
- **Kubernetes**: Use `deploy/k8s/` for manifests or Helm charts. Placeholders are in the repo; add your ingress, secrets, and resource limits.
- **Config**: Use `deploy/config/.env.example` as a template. Externalize all URLs and secrets; use a config server or vault in production.
