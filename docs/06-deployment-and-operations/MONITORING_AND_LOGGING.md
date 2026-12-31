# Monitoring & Logging

> Author: Praveen Kumar Jayswal. Evidence: `server/health.js`,
> `server/metrics.js` in this change, inspected 31 Dec 2026. Claims marked
> Verified / Inferred / Unknown.

- `GET /health` and `GET /healthz` — liveness, unauthenticated, no DB check.
- `GET /readyz` — readiness (DB reachable), unauthenticated.
- `GET /metrics` — Prometheus exposition (HTTP counters/latency, job-queue
  gauges, LLM cost/calls/tokens, uptime), owned by `server/metrics.js` and
  gated by `METRICS_TOKEN`: send `Authorization: Bearer <token>` (header
  only — `?token=` is not accepted, it would leak into logs). Unset or
  shorter than 16 characters → `503`; wrong token → `401`. Generate with
  `openssl rand -hex 32`, set it in the host env (never commit it), and
  configure the scrape job with the same value. There is no
  unauthenticated metrics route; `server/health.js` deliberately has none.
- Sentry (no-op when DSN unset), OpenTelemetry traces (no-op when endpoint
  unset), structured logger. BYOK keys must never appear in logs.
