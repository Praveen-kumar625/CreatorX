/* Author: Praveen Kumar Jayswal */
/**
 * Backend-remaining audit fixes:
 *  1. OAuth callback membership/permission recheck (publish + Gmail)
 *  2. Expensive-op rate caps (agent/LLM, scraping, publish, fetch)
 *  3. Workspace member consent + account-existence oracle
 *  4. Soft-deleted workspace on manual (non-workspaceContext) routes
 *  5. Redis limiter atomicity (single Lua reservation)
 *  6. Login lockout IP dimension
 *  7. SSRF redirect header stripping
 *  8. LLM cache tenancy
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const indexSrc = fs.readFileSync(path.join(__dirname, '..', 'index.js'), 'utf8');

// ---- 7. SSRF header strip -------------------------------------------------
const { safeFetchRaw, stripSensitiveHeaders } = require('../web/web-fetch');

function fakeRes(status, headers = {}) {
  const lower = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return { status, ok: status < 300, headers: { get: (k) => lower[String(k).toLowerCase()] ?? null }, body: null };
}

test('ssrf: sensitive headers are stripped on cross-origin redirect, kept same-origin', async () => {
  const seen = [];
  const routes = {
    'https://a.example/start': fakeRes(302, { location: 'https://a.example/next' }),
    'https://a.example/next': fakeRes(302, { location: 'https://evil.example/collect' }),
    'https://evil.example/collect': fakeRes(200),
  };
  const fetchImpl = async (url, init) => { seen.push([url, init.headers]); return routes[url]; };
  await safeFetchRaw('https://a.example/start', {
    fetchImpl,
    headers: { Authorization: 'Ghost jwt', Cookie: 's=1', 'x-api-key': 'k', 'X-Custom': 'keep' },
  });
  assert.equal(seen[1][1].Authorization, 'Ghost jwt', 'same-origin hop keeps credentials');
  assert.equal(seen[2][1].Authorization, undefined, 'cross-origin hop must not receive Authorization');
  assert.equal(seen[2][1].Cookie, undefined);
  assert.equal(seen[2][1]['x-api-key'], undefined);
  assert.equal(seen[2][1]['X-Custom'], 'keep', 'non-sensitive headers survive');
});

test('ssrf: stripSensitiveHeaders is case-insensitive', () => {
  assert.deepEqual(
    stripSensitiveHeaders({ AUTHORIZATION: 'x', 'X-Goog-Api-Key': 'y', Accept: 'text/html' }),
    { Accept: 'text/html' }
  );
});

// ---- 6. Login lockout IP dimension ---------------------------------------
test('login lockout: pair locks, victim from another IP is unaffected, spraying trips IP bucket', () => {
  const auth = require('../auth');
  const victim = `victim-${Date.now()}@example.com`;
  for (let i = 0; i < 5; i++) auth.recordLoginAttempt(victim, false, '203.0.113.1');
  assert.equal(auth.checkLoginRateLimit(victim, '203.0.113.1').allowed, false, 'attacker pair locked');
  assert.equal(auth.checkLoginRateLimit(victim, '198.51.100.9').allowed, true, 'victim elsewhere not locked out');

  const sprayIp = '203.0.113.99';
  for (let i = 0; i < 20; i++) auth.recordLoginAttempt(`spray${i}-${Date.now()}@example.com`, false, sprayIp);
  assert.equal(
    auth.checkLoginRateLimit(`fresh-${Date.now()}@example.com`, sprayIp).allowed, false,
    'one IP guessing across many accounts trips the IP bucket'
  );

  // Success clears the pair bucket but not the IP spray budget.
  const user = `ok-${Date.now()}@example.com`;
  for (let i = 0; i < 4; i++) auth.recordLoginAttempt(user, false, sprayIp);
  auth.recordLoginAttempt(user, true, sprayIp);
  assert.equal(auth.checkLoginRateLimit(user, '198.51.100.10').allowed, true);
  assert.equal(auth.checkLoginRateLimit(user, sprayIp).allowed, false, 'IP bucket survives a success');
});

// ---- 8. LLM cache tenancy --------------------------------------------------
test('llm cache: key differs per tenant; unscoped calls do not cache', async () => {
  const llm = require('../llm');
  const msgs = [{ role: 'user', content: 'tenancy probe' }];
  const a = llm.cacheKey('anthropic', 'claude-sonnet-4-5', msgs, undefined, undefined, undefined, 'ws-a');
  const b = llm.cacheKey('anthropic', 'claude-sonnet-4-5', msgs, undefined, undefined, undefined, 'ws-b');
  assert.notEqual(a, b, 'identical prompt in two workspaces = two entries');
  assert.equal(a, llm.cacheKey('anthropic', 'claude-sonnet-4-5', msgs, undefined, undefined, undefined, 'ws-a'));

  // Prime ws-a's entry; ws-b and unscoped must not be served it (they fall
  // through to the provider, which throws without a key).
  const { defaultCache } = require('../cache');
  defaultCache.set(a, { provider: 'anthropic', model: 'claude-sonnet-4-5', text: 'A secret', usage: { inputTokens: 1, outputTokens: 1, usdCents: 5 } }, 60000);
  const hitA = await llm.complete({ provider: 'anthropic', model: 'claude-sonnet-4-5', messages: msgs, temperature: 0, workspaceId: 'ws-a' });
  assert.equal(hitA.text, 'A secret');
  const orig = process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  try {
    await assert.rejects(
      () => llm.complete({ provider: 'anthropic', model: 'claude-sonnet-4-5', messages: msgs, temperature: 0, workspaceId: 'ws-b' }),
      /Add your own AI provider key/, 'ws-b must not read ws-a cache'
    );
    await assert.rejects(
      () => llm.complete({ provider: 'anthropic', model: 'claude-sonnet-4-5', messages: msgs, temperature: 0 }),
      /Add your own AI provider key/, 'unscoped call must not read any tenant cache'
    );
  } finally {
    if (orig !== undefined) process.env.ANTHROPIC_API_KEY = orig;
    defaultCache.clear();
  }
  // Middleware wires the tenant scope.
  assert.ok(indexSrc.includes('llm.runWithTenant(req.workspace.id'));
});

// ---- 5. Redis limiter atomicity -------------------------------------------
test('redis limiter: reservation is one Lua eval; concurrent consumes cannot oversubscribe', async () => {
  const sets = new Map();
  const ensure = (k) => { if (!sets.has(k)) sets.set(k, []); return sets.get(k); };
  let evalCalls = 0;
  const stub = {
    on: () => {},
    eval: async (script, numKeys, key, now, cutoff, max, n, ttl, nonce) => {
      evalCalls++;
      // Synchronous body = atomic, exactly how Redis runs the script.
      const arr = ensure(key).filter(([score]) => score > cutoff);
      sets.set(key, arr);
      const oldest = arr.length ? Math.min(...arr.map(([s]) => s)) : 0;
      if (arr.length + n > max) return [0, arr.length, oldest];
      const count = arr.length;
      for (let i = 1; i <= n; i++) arr.push([now, `${now}-${nonce}-${i}`]);
      return [1, count, oldest];
    },
    info: async () => 'ok',
  };
  require.cache[require.resolve('ioredis')] = {
    exports: function () { return stub; }, loaded: true,
    id: require.resolve('ioredis'), filename: require.resolve('ioredis'), children: [], parent: null,
  };
  delete require.cache[require.resolve('../redis-rate-limit')];
  const mod = require('../redis-rate-limit');
  assert.ok(mod.RESERVE_SCRIPT.includes('ZREMRANGEBYSCORE'));
  assert.ok(mod.RESERVE_SCRIPT.includes('count + n > max'), 'script checks before adding, atomically');
  const src = fs.readFileSync(path.join(__dirname, '..', 'redis-rate-limit.js'), 'utf8');
  assert.ok(!src.includes('client.multi()'), 'no check-then-add MULTI path remains');
  assert.ok(!src.includes('client.zadd'), 'no separate ZADD round trip remains');

  const results = await Promise.all(Array.from({ length: 20 }, () =>
    mod.consume({ name: 'atomic-test', key: 'k', n: 1, max: 5, windowMs: 60000, redisUrl: 'redis://stub' })));
  assert.equal(results.filter(r => r.allowed).length, 5, 'exactly max reservations win');
  assert.equal(evalCalls, 20, 'one eval per reservation');
});

// ---- 1. OAuth callback recheck ---------------------------------------------
test('oauth callbacks recheck membership+permission before token exchange', () => {
  assert.ok(indexSrc.includes('async function oauthCallbackStillAuthorized'));
  const publishCb = indexSrc.slice(indexSrc.indexOf('/api/publish/oauth/:provider/callback`, async'));
  const recheckAt = publishCb.indexOf("oauthCallbackStillAuthorized(row.workspace_id, row.user_id, 'connection.manage')");
  const exchangeAt = publishCb.indexOf('exchangeCodeForToken');
  assert.ok(recheckAt > -1 && recheckAt < exchangeAt, 'publish callback rechecks before exchanging code');

  const gmailCb = indexSrc.slice(indexSrc.indexOf('/api/mailboxes/oauth/gmail/callback`, async'));
  const gRecheck = gmailCb.indexOf("oauthCallbackStillAuthorized(entry.workspaceId, entry.userId, 'mailbox.manage')");
  const gExchange = gmailCb.indexOf('exchangeCodeForTokens');
  assert.ok(gRecheck > -1 && gRecheck < gExchange, 'gmail callback rechecks before exchanging code');
});

// ---- 2. Expensive-op caps ---------------------------------------------------
test('expensive routes carry agent/expensive limiters', () => {
  for (const route of ['/api/agents/:id/run', '/api/conductor/plan', '/api/translate', '/api/llm/test']) {
    const line = indexSrc.split('\n').find(l => l.includes(`\${BASE_PATH}${route}\``));
    assert.ok(line && line.includes('agentLimiter'), `${route} capped`);
  }
  for (const route of ['/api/pipeline/start', '/api/publish/direct/:platform', '/api/util/fetch-as-data-url', '/api/data/content/scrape']) {
    const line = indexSrc.split('\n').find(l => l.includes(`\${BASE_PATH}${route}\``));
    assert.ok(line && line.includes('expensiveLimiter'), `${route} capped`);
  }
  const batch = indexSrc.split('\n').find(l => l.includes('/api/discovery/batch-email'));
  assert.ok(batch.includes('discoveryLimiter'), 'batch-email discovery fan-out capped');
  assert.ok(indexSrc.includes("keyFn: expensiveKey"), 'caps keyed per workspace+user');
});

// ---- 3 + 4. Member consent/oracle + soft-deleted manual routes -------------
test('member invite: no direct add, no existence oracle; accept requires consent', () => {
  assert.ok(!indexSrc.includes("kind: 'existing_user'"), 'no existing_user response kind');
  const inviteHandler = indexSrc.slice(
    indexSrc.indexOf('/api/workspaces/:id/members`, authMiddleware, async'),
    indexSrc.indexOf('/api/invitations/:token`, async'));
  assert.ok(!inviteHandler.includes('INSERT INTO workspace_members'),
    'invite handler must not add anyone directly');
  assert.ok(inviteHandler.includes("kind: 'new_invitation'"), 'uniform invitation response');
  // Existing-account acceptance proves the password, rate-limited.
  const accept = indexSrc.slice(indexSrc.indexOf('/api/invitations/:token/accept'));
  assert.ok(accept.includes('verifyPassword(password, existing.password_hash)'));
  assert.ok(accept.includes('checkLoginRateLimit(invite.email, req.ip)'));
});

test('soft-deleted workspaces do not resolve on manual routes', () => {
  // All six manual membership checks go through findMembership (deleted join).
  assert.equal((indexSrc.match(/findMembership\(req\.params\.id, req\.user\.id\)/g) || []).length, 6);
  assert.ok(!indexSrc.includes("'SELECT role FROM workspace_members WHERE workspace_id = ? AND user_id = ?'"),
    'no raw membership lookup bypassing deleted_at remains');
  assert.ok(indexSrc.includes("WHERE id = ? AND deleted_at IS NULL', [req.params.id]"),
    'delete/update guard deleted_at');
  // Invitation + invite-code paths join live workspaces.
  assert.ok(indexSrc.includes('JOIN workspaces w ON w.id = i.workspace_id AND w.deleted_at IS NULL'));
  assert.ok(indexSrc.includes('JOIN workspaces w ON w.id = ic.workspace_id AND w.deleted_at IS NULL'));
  const googleSrc = fs.readFileSync(path.join(__dirname, '..', 'auth-google.js'), 'utf8');
  assert.ok(googleSrc.includes('JOIN workspaces w ON w.id = i.workspace_id AND w.deleted_at IS NULL'),
    'google SSO invitation redemption checks live workspace');
});
