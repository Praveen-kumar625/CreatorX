/* Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. */
'use strict';

function ok(data = {}) {
  return { success: true, ...data };
}

function fail(error, extra = {}) {
  return { success: false, error: String(error || 'Unknown error'), retryable: false, ...extra };
}

async function readJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

async function httpFailure(label, res) {
  const body = await res.text().catch(() => '');
  const status = res.status;
  const kind = status === 429 ? 'rate_limit' : (status === 401 || status === 403 ? 'auth' : 'client');
  const retryable = status === 429 || status >= 500;
  return fail(`${label} ${status}: ${String(body).slice(0, 300)}`, { status, kind, retryable });
}

function resolveDeps(depsIn = {}) {
  const d = depsIn || {};
  const fetchFn = d.fetch || (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
  if (!fetchFn) {
    throw new Error('social-ops: a fetch implementation is required (Node 20+ or deps.fetch)');
  }
  return {
    fetch: fetchFn,
    logger: d.logger || console,
    now: d.now || (() => new Date()),
    sleep: d.sleep || ((ms) => new Promise((r) => setTimeout(r, ms))),
    userAgent: d.userAgent || 'CreatorX-social-ops/0.1',
  };
}

async function fetchBinary(url, deps) {
  try {
    const res = await deps.fetch(url);
    if (!res.ok) {
      return { error: `Failed to fetch media (${res.status})` };
    }
    const ab = await res.arrayBuffer();
    const contentType = (res.headers && typeof res.headers.get === 'function' && res.headers.get('content-type')) || 'application/octet-stream';
    return { buffer: Buffer.from(ab), contentType };
  } catch (err) {
    return { error: `Failed to fetch media: ${err && err.message ? err.message : String(err)}` };
  }
}

module.exports = { ok, fail, readJson, httpFailure, resolveDeps, fetchBinary };
