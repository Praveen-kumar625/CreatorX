/* Author: Praveen Kumar Jayswal */
/**
 * Prometheus-format metrics endpoint.
 *
 * Exposed at GET /metrics. Gated by METRICS_TOKEN env var: callers must
 * present it as `?token=...` or `Authorization: Bearer ...`. If no token is
 * configured, the endpoint returns 503 (intentional — refuse rather than
 * leak in dev). For Cloud Monitoring scrape, set METRICS_TOKEN to a long
 * random string and configure the scrape job with the same token.
 *
 * Metrics types:
 *   - counter — monotonically increasing (e.g. http_requests_total)
 *   - gauge   — point-in-time value (e.g. job_queue_pending)
 *
 * No external dependency (prom-client) — the format is simple enough to
 * hand-render and we avoid adding 500KB to the bundle for one endpoint.
 */

// In-process counter store. Keys are metric_name + labels combined.
const counters = new Map();

// Prometheus label values must escape backslash, quote and newline —
// an unescaped value (e.g. a provider/model name) would corrupt the
// exposition or inject extra metric lines.
function escapeLabel(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
}

function counterKey(name, labels) {
  if (!labels || Object.keys(labels).length === 0) return name;
  const parts = Object.entries(labels)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}="${escapeLabel(v)}"`);
  return `${name}{${parts.join(',')}}`;
}

function inc(name, labels = {}, by = 1) {
  const k = counterKey(name, labels);
  counters.set(k, (counters.get(k) || 0) + by);
}

/**
 * Express middleware that records http_requests_total{method, route, status}.
 * Uses the matched route pattern (/api/contacts/:id) rather than the actual
 * URL so cardinality stays bounded. Mount before route handlers.
 */
function httpMetricsMiddleware(req, res, next) {
  const start = process.hrtime.bigint();
  res.once('finish', () => {
    // Unmatched routes share one bucket: raw req.path would let a scanner
    // grow the counters Map unboundedly with random 404 paths.
    const route = req.route?.path || 'unmatched';
    const labels = {
      method: req.method,
      route: route.length > 100 ? route.slice(0, 100) : route,
      status: String(res.statusCode),
    };
    inc('CreatorX_http_requests_total', labels);
    const durMs = Number(process.hrtime.bigint() - start) / 1_000_000;
    // Bucket histogram: simple latency buckets in seconds (le).
    // We approximate as cumulative buckets so PromQL's histogram_quantile
    // works on the rate of these counters.
    const dur = durMs / 1000;
    for (const le of [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10]) {
      if (dur <= le) inc('CreatorX_http_request_duration_seconds_bucket', { ...labels, le: String(le) });
    }
    inc('CreatorX_http_request_duration_seconds_bucket', { ...labels, le: '+Inf' });
    inc('CreatorX_http_request_duration_seconds_sum', labels, dur);
    inc('CreatorX_http_request_duration_seconds_count', labels);
  });
  next();
}

/**
 * Render the full Prometheus exposition. Pulls live snapshots from job
 * queue + llm stats; merges with the in-process counter store.
 */
function render({ jobQueueStats, llmStats }) {
  const lines = [];

  // --- HTTP counters from middleware ---
  lines.push('# HELP CreatorX_http_requests_total Total HTTP requests handled, by method/route/status.');
  lines.push('# TYPE CreatorX_http_requests_total counter');
  for (const [k, v] of counters) {
    if (k.startsWith('CreatorX_http_requests_total')) lines.push(`${k} ${v}`);
  }

  lines.push('# HELP CreatorX_http_request_duration_seconds Request latency.');
  lines.push('# TYPE CreatorX_http_request_duration_seconds histogram');
  for (const [k, v] of counters) {
    if (k.startsWith('CreatorX_http_request_duration_seconds')) lines.push(`${k} ${v}`);
  }

  // --- Job queue gauges ---
  if (jobQueueStats) {
    lines.push('# HELP CreatorX_job_queue_pending Jobs waiting to be picked up.');
    lines.push('# TYPE CreatorX_job_queue_pending gauge');
    lines.push(`CreatorX_job_queue_pending ${jobQueueStats.pending ?? 0}`);

    lines.push('# HELP CreatorX_job_queue_running Jobs currently executing.');
    lines.push('# TYPE CreatorX_job_queue_running gauge');
    lines.push(`CreatorX_job_queue_running ${jobQueueStats.running ?? 0}`);

    lines.push('# HELP CreatorX_job_queue_completed_total Jobs completed since process start.');
    lines.push('# TYPE CreatorX_job_queue_completed_total counter');
    lines.push(`CreatorX_job_queue_completed_total ${jobQueueStats.completed ?? 0}`);

    lines.push('# HELP CreatorX_job_queue_failed_total Jobs that exhausted retries since process start.');
    lines.push('# TYPE CreatorX_job_queue_failed_total counter');
    lines.push(`CreatorX_job_queue_failed_total ${jobQueueStats.failed ?? 0}`);
  }

  // --- LLM cost + call counts ---
  if (llmStats) {
    lines.push('# HELP CreatorX_llm_total_usd_cents Cumulative LLM spend across all providers.');
    lines.push('# TYPE CreatorX_llm_total_usd_cents counter');
    lines.push(`CreatorX_llm_total_usd_cents ${llmStats.totalUsdCents ?? 0}`);

    lines.push('# HELP CreatorX_llm_calls_total LLM calls by provider/model.');
    lines.push('# TYPE CreatorX_llm_calls_total counter');
    for (const [provider, p] of Object.entries(llmStats.byProvider || {})) {
      lines.push(`CreatorX_llm_calls_total{provider="${escapeLabel(provider)}"} ${p.calls || 0}`);
    }

    lines.push('# HELP CreatorX_llm_tokens_total Tokens consumed by provider, by direction.');
    lines.push('# TYPE CreatorX_llm_tokens_total counter');
    for (const [provider, p] of Object.entries(llmStats.byProvider || {})) {
      lines.push(`CreatorX_llm_tokens_total{provider="${escapeLabel(provider)}",direction="input"} ${p.inputTokens || 0}`);
      lines.push(`CreatorX_llm_tokens_total{provider="${escapeLabel(provider)}",direction="output"} ${p.outputTokens || 0}`);
    }
  }

  // --- Process info ---
  lines.push('# HELP CreatorX_process_uptime_seconds Process uptime.');
  lines.push('# TYPE CreatorX_process_uptime_seconds gauge');
  lines.push(`CreatorX_process_uptime_seconds ${process.uptime()}`);

  return lines.join('\n') + '\n';
}

/**
 * Express route handler. Validates the bearer token (header only; query
 * tokens leak into logs) and renders the exposition. Returns 503 if
 * METRICS_TOKEN is unset or too short (dev safety / weak-token refusal).
 */
const MIN_TOKEN_LENGTH = 16;

function tokenMatches(provided, expected) {
  // Hash both sides first: timingSafeEqual needs equal-length buffers, and
  // comparing raw strings leaks the expected length via the length check
  // and throws when a same-character-length token has a different byte
  // length (e.g. multibyte characters). Digests are always 32 bytes.
  const crypto = require('crypto');
  const digest = (v) => crypto.createHash('sha256').update(String(v), 'utf8').digest();
  return crypto.timingSafeEqual(digest(provided), digest(expected));
}

function metricsHandler({ jobQueue, llm }) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const expected = process.env.METRICS_TOKEN;
    if (!expected || expected.length < MIN_TOKEN_LENGTH) {
      return res.status(503).json({
        error: `Metrics not configured. Set METRICS_TOKEN env to a random string of at least ${MIN_TOKEN_LENGTH} characters (openssl rand -hex 32).`,
      });
    }

    const match = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '');
    if (!match || !tokenMatches(match[1].trim(), expected)) {
      res.setHeader('WWW-Authenticate', 'Bearer');
      return res.status(401).json({ error: 'Invalid token' });
    }

    // BullMQ's getStats() is async (Redis roundtrip); the in-process queue's
    // is sync. Awaiting handles both backends. A stats failure must not take
    // the whole scrape down — render without the queue gauges instead.
    let jobQueueStats = null;
    try {
      jobQueueStats = jobQueue && typeof jobQueue.getStats === 'function'
        ? await jobQueue.getStats()
        : null;
    } catch {
      jobQueueStats = null;
    }
    res.setHeader('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.send(render({
      jobQueueStats,
      llmStats: llm?.getStats?.() || null,
    }));
  };
}

/**
 * Helper for app code that wants to bump a custom counter (e.g. email send
 * outcomes). Not used by the middleware; just exposed for callers.
 */
function counter(name, labels = {}, by = 1) {
  inc(name, labels, by);
}

module.exports = {
  httpMetricsMiddleware,
  metricsHandler,
  counter,
  // For testing
  _counters: counters,
};
