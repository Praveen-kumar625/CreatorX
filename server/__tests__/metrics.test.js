/* Author: Praveen Kumar Jayswal */
const { test } = require('node:test');
const assert = require('node:assert');
const metrics = require('../metrics');

test('counter() increments and shows up in render via fake handler', async () => {
  metrics.counter('CreatorX_test_counter', { kind: 'a' });
  metrics.counter('CreatorX_test_counter', { kind: 'a' });
  metrics.counter('CreatorX_test_counter', { kind: 'b' }, 5);

  // Trigger a render via the Express handler.
  process.env.METRICS_TOKEN = 'test-token-at-least-16-chars';
  const req = { query: {}, headers: { authorization: 'Bearer test-token-at-least-16-chars' } };
  let body = '';
  let status = 200;
  const res = {
    setHeader() { },
    send(b) { body = b; },
    status(s) { status = s; return res; },
    json(obj) { body = JSON.stringify(obj); },
  };
  const handler = metrics.metricsHandler({ jobQueue: null, llm: null });
  handler(req, res);

  assert.strictEqual(status, 200);
  assert.match(body, /CreatorX_process_uptime_seconds/);
  // The custom counter we bumped above isn't part of the canonical render
  // (only http_* are), so we verify via the in-process map directly.
  assert.strictEqual(metrics._counters.get('CreatorX_test_counter{kind="a"}'), 2);
  assert.strictEqual(metrics._counters.get('CreatorX_test_counter{kind="b"}'), 5);
});

test('metricsHandler awaits an async getStats (BullMQ mode) and renders gauges', async () => {
  process.env.METRICS_TOKEN = 'test-token-at-least-16-chars';
  const jobQueue = { getStats: async () => ({ pending: 4, running: 2, completed: 9, failed: 1 }) };
  let body = '';
  const res = {
    setHeader() { },
    send(b) { body = b; },
    status(s) { return res; },
    json() { },
  };
  await metrics.metricsHandler({ jobQueue, llm: null })({ query: {}, headers: { authorization: 'Bearer test-token-at-least-16-chars' } }, res);
  assert.match(body, /CreatorX_job_queue_pending 4/);
  assert.match(body, /CreatorX_job_queue_running 2/);
  assert.match(body, /CreatorX_job_queue_completed_total 9/);
  assert.match(body, /CreatorX_job_queue_failed_total 1/);
});

test('metricsHandler returns 503 when METRICS_TOKEN unset', () => {
  delete process.env.METRICS_TOKEN;
  let status = 200;
  const res = {
    setHeader() { },
    send() { },
    status(s) { status = s; return res; },
    json() { },
  };
  const handler = metrics.metricsHandler({});
  handler({ query: {}, headers: {} }, res);
  assert.strictEqual(status, 503);
});

test('metricsHandler returns 401 with wrong token', () => {
  process.env.METRICS_TOKEN = 'configured-token-16-plus';
  let status = 200;
  const res = {
    setHeader() { },
    send() { },
    status(s) { status = s; return res; },
    json() { },
  };
  const handler = metrics.metricsHandler({});
  handler({ query: {}, headers: { authorization: 'Bearer wrong-token-value-here' } }, res);
  assert.strictEqual(status, 401);
});

test('httpMetricsMiddleware records request count + latency on res finish', async () => {
  const before = metrics._counters.size;
  // Fake express req/res — we listen for 'finish' via res.once.
  const listeners = {};
  const req = { method: 'GET', route: { path: '/api/test' }, path: '/api/test' };
  const res = {
    statusCode: 200,
    once(event, fn) { listeners[event] = fn; },
  };
  let nextCalled = false;
  metrics.httpMetricsMiddleware(req, res, () => { nextCalled = true; });
  assert.strictEqual(nextCalled, true, 'middleware must call next()');
  // Simulate response finish synchronously.
  listeners.finish?.();

  const reqCount = metrics._counters.get('CreatorX_http_requests_total{method="GET",route="/api/test",status="200"}');
  assert.ok(reqCount >= 1, 'request counter should bump');

  const latencyCount = metrics._counters.get('CreatorX_http_request_duration_seconds_count{method="GET",route="/api/test",status="200"}');
  assert.ok(latencyCount >= 1, 'latency count should bump');
});

test('httpMetricsMiddleware buckets unmatched routes (bounded cardinality)', () => {
  const listeners = {};
  const req = { method: 'GET', path: '/random-scanner-path-12345' };
  const res = { statusCode: 404, once(event, fn) { listeners[event] = fn; } };
  metrics.httpMetricsMiddleware(req, res, () => {});
  listeners.finish?.();
  assert.ok(metrics._counters.get('CreatorX_http_requests_total{method="GET",route="unmatched",status="404"}') >= 1);
  for (const k of metrics._counters.keys()) assert.ok(!k.includes('random-scanner-path'), k);
});

function fakeRes() {
  const r = { statusCode: 200, headers: {}, body: '' };
  r.res = {
    setHeader(k, v) { r.headers[k] = v; },
    send(b) { r.body = b; },
    status(s) { r.statusCode = s; return r.res; },
    json(o) { r.body = JSON.stringify(o); },
  };
  return r;
}

test('metricsHandler rejects query-string and raw (no Bearer) tokens', async () => {
  process.env.METRICS_TOKEN = 'test-token-at-least-16-chars';
  const handler = metrics.metricsHandler({});
  let r = fakeRes();
  await handler({ query: { token: 'test-token-at-least-16-chars' }, headers: {} }, r.res);
  assert.strictEqual(r.statusCode, 401, 'query token must not authenticate (log leak)');
  r = fakeRes();
  await handler({ query: {}, headers: { authorization: 'test-token-at-least-16-chars' } }, r.res);
  assert.strictEqual(r.statusCode, 401, 'raw token without Bearer scheme must not authenticate');
  assert.strictEqual(r.headers['WWW-Authenticate'], 'Bearer');
  assert.strictEqual(r.headers['Cache-Control'], 'no-store');
});

test('metricsHandler returns 401 (not a throw) for a multibyte token', async () => {
  process.env.METRICS_TOKEN = 'abcd1234abcd1234';
  const r = fakeRes();
  // Same character length, different UTF-8 byte length: the old
  // length-check + timingSafeEqual threw ERR_CRYPTO_TIMING_SAFE_EQUAL_LENGTH.
  await metrics.metricsHandler({})(
    { query: {}, headers: { authorization: 'Bearer éééééééééééééééé' } }, r.res);
  assert.strictEqual(r.statusCode, 401);
});

test('metricsHandler returns 503 when METRICS_TOKEN is too short', async () => {
  process.env.METRICS_TOKEN = 'short';
  const r = fakeRes();
  await metrics.metricsHandler({})(
    { query: {}, headers: { authorization: 'Bearer short' } }, r.res);
  assert.strictEqual(r.statusCode, 503);
});

test('metricsHandler still renders when getStats rejects', async () => {
  process.env.METRICS_TOKEN = 'test-token-at-least-16-chars';
  const r = fakeRes();
  await metrics.metricsHandler({ jobQueue: { getStats: async () => { throw new Error('redis down'); } }, llm: null })(
    { query: {}, headers: { authorization: 'Bearer test-token-at-least-16-chars' } }, r.res);
  assert.strictEqual(r.statusCode, 200);
  assert.match(r.body, /CreatorX_process_uptime_seconds/);
});

test('health routes register no unauthenticated /metrics', () => {
  const { registerHealthRoutes } = require('../health');
  const routes = [];
  const app = { get: (path) => routes.push(path) };
  registerHealthRoutes(app, '', { query: async () => {}, usePostgres: false });
  assert.deepStrictEqual(routes.sort(), ['/health', '/healthz', '/readyz']);
});
