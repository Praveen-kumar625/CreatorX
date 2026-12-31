/* Author: Praveen Kumar Jayswal */
/**
 * Operation Omega backend/security regressions.
 *
 * Each test pins a defect found in the whole-backend audit:
 *  - OAuth state was a bearer capability with no binding to the browser
 *    that started the flow (login / account-linking CSRF).
 *  - safeFetch validated only the literal hostname, so DNS rebinding to a
 *    private address sailed through, and the size cap was checked only
 *    after the whole body had been buffered in memory.
 *  - SQLite foreign_keys pragma was never enabled, so declared FKs were
 *    decorative in the default deployment.
 *  - Negative limit/offset values reached SQL (SQLite treats LIMIT -1 as
 *    "no limit"), and several list endpoints were unbounded.
 *  - Invite redemption was a sequence of independent writes: a mid-flow
 *    failure burned the invite / orphaned the user, and the per-email
 *    invitation was never claimed atomically.
 *  - A webhook delivery was claimed before processing, so a 500 made the
 *    provider's retry look like a duplicate and the event was lost.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const indexSrc = fs.readFileSync(path.join(__dirname, '..', 'index.js'), 'utf8');

// ==================== OAuth state session-binding ====================

test('oauth binding cookie verifies only in the browser that started the flow', () => {
  const binding = require('../oauth-binding');
  const headers = {};
  const res = {
    getHeader: (k) => headers[k],
    setHeader: (k, v) => { headers[k] = v; },
  };
  binding.setOAuthBindingCookie(res, 'state-abc', { headers: {} });
  const setCookie = [].concat(headers['Set-Cookie'])[0];
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Lax/);
  assert.match(setCookie, /Max-Age=600/);
  const cookiePair = setCookie.split(';')[0];

  // Same browser (cookie present) passes; a victim browser tricked into
  // visiting the callback URL (no cookie / wrong cookie) does not.
  assert.equal(binding.verifyOAuthBinding({ headers: { cookie: cookiePair } }, 'state-abc'), true);
  assert.equal(binding.verifyOAuthBinding({ headers: {} }, 'state-abc'), false);
  assert.equal(binding.verifyOAuthBinding({ headers: { cookie: cookiePair } }, 'state-other'), false);
  assert.equal(binding.verifyOAuthBinding({ headers: { cookie: `${cookiePair}x` } }, 'state-abc'), false);
});

test('concurrent oauth flows each keep their own binding cookie', () => {
  const binding = require('../oauth-binding');
  const headers = {};
  const res = {
    getHeader: (k) => headers[k],
    setHeader: (k, v) => { headers[k] = v; },
  };
  binding.setOAuthBindingCookie(res, 'state-one', { headers: {} });
  binding.setOAuthBindingCookie(res, 'state-two', { headers: {} });
  const pairs = [].concat(headers['Set-Cookie']).map(c => c.split(';')[0]);
  assert.equal(pairs.length, 2);
  const cookie = pairs.join('; ');
  assert.equal(binding.verifyOAuthBinding({ headers: { cookie } }, 'state-one'), true);
  assert.equal(binding.verifyOAuthBinding({ headers: { cookie } }, 'state-two'), true);
});

test('all three oauth flows set the binding cookie at init and verify before consuming state', () => {
  // Google SSO init + callback
  assert.match(indexSrc, /authGoogle\.buildAuthorizeUrl[\s\S]{0,400}setOAuthBindingCookie\(res, state, req\)/);
  const googleCallback = indexSrc.slice(indexSrc.indexOf('/api/auth/google/callback'));
  assert.ok(
    googleCallback.indexOf('verifyOAuthBinding') < googleCallback.indexOf('authGoogle.consumeState'),
    'google callback must verify binding before consuming state'
  );
  // Publish OAuth init + callback
  assert.match(indexSrc, /INSERT INTO oauth_states[\s\S]{0,400}setOAuthBindingCookie\(res, state, req\)/);
  const publishCallback = indexSrc.slice(indexSrc.indexOf('/api/publish/oauth/:provider/callback'));
  assert.ok(
    publishCallback.indexOf('verifyOAuthBinding') < publishCallback.indexOf('exchangeCodeForToken'),
    'publish callback must verify binding before token exchange'
  );
  // Gmail mailbox OAuth init + callback
  assert.match(indexSrc, /gmailOAuth\.buildAuthorizeUrl[\s\S]{0,400}setOAuthBindingCookie\(res, state, req\)/);
  const gmailCallback = indexSrc.slice(indexSrc.indexOf('/api/mailboxes/oauth/gmail/callback'));
  assert.ok(
    gmailCallback.indexOf('verifyOAuthBinding') < gmailCallback.indexOf('gmailOAuth.consumeState'),
    'gmail callback must verify binding before consuming state'
  );
});

// ==================== SSRF: DNS rebinding + stream cap ====================

test('isBlockedIpAddress covers private, reserved and mapped ranges', () => {
  const { isBlockedIpAddress } = require('../web/web-fetch');
  for (const ip of [
    '127.0.0.1', '10.1.2.3', '172.16.0.9', '192.168.1.1', '169.254.169.254',
    '100.64.0.1', '0.0.0.0', '192.0.0.1', '224.0.0.1', '255.255.255.255',
    '::1', '::', 'fd00::1', 'fe80::1', 'ff02::1', '2001:db8::1',
    '::ffff:127.0.0.1', '::ffff:7f00:1', '64:ff9b::a9fe:a9fe',
  ]) {
    assert.equal(isBlockedIpAddress(ip), true, `${ip} must be blocked`);
  }
  for (const ip of ['8.8.8.8', '1.1.1.1', '93.184.216.34', '2606:2800:220:1:248:1893:25c8:1946']) {
    assert.equal(isBlockedIpAddress(ip), false, `${ip} must be allowed`);
  }
});

test('pinned lookup rejects a hostname that resolves to a private address', async () => {
  const { createPinnedLookup } = require('../web/web-fetch');
  const lookup = createPinnedLookup({
    lookupImpl: (host, opts, cb) => cb(null, [{ address: '169.254.169.254', family: 4 }]),
  });
  const err = await new Promise(resolve => lookup('evil.example', { all: true }, (e) => resolve(e)));
  assert.ok(err, 'rebinding resolution must error');
  assert.match(err.message, /blocked/i);
});

test('pinned lookup rejects when ANY resolved address is private (mixed answers)', async () => {
  const { createPinnedLookup } = require('../web/web-fetch');
  const lookup = createPinnedLookup({
    lookupImpl: (host, opts, cb) => cb(null, [
      { address: '93.184.216.34', family: 4 },
      { address: '10.0.0.5', family: 4 },
    ]),
  });
  const err = await new Promise(resolve => lookup('mixed.example', { all: true }, (e) => resolve(e)));
  assert.ok(err, 'a single private address in the answer must poison the lookup');
});

test('pinned lookup returns validated public addresses in both callback shapes', async () => {
  const { createPinnedLookup } = require('../web/web-fetch');
  const lookup = createPinnedLookup({
    lookupImpl: (host, opts, cb) => cb(null, [{ address: '93.184.216.34', family: 4 }]),
  });
  const all = await new Promise((resolve, reject) =>
    lookup('example.com', { all: true }, (e, addrs) => (e ? reject(e) : resolve(addrs))));
  assert.deepEqual(all, [{ address: '93.184.216.34', family: 4 }]);
  const single = await new Promise((resolve, reject) =>
    lookup('example.com', {}, (e, address, family) => (e ? reject(e) : resolve({ address, family }))));
  assert.deepEqual(single, { address: '93.184.216.34', family: 4 });
});

test('safeFetch refuses a rebinding hostname before issuing the request', async () => {
  const { safeFetchRaw } = require('../web/web-fetch');
  let fetched = false;
  await assert.rejects(
    safeFetchRaw('https://evil.example/', {
      fetchImpl: async () => { fetched = true; throw new Error('should not fetch'); },
      lookupImpl: (host, opts, cb) => cb(null, [{ address: '127.0.0.1', family: 4 }]),
    }),
    /blocked/i
  );
  assert.equal(fetched, false);
});

test('readBodyCapped stops streaming at the cap instead of buffering the whole body', async () => {
  const { readBodyCapped } = require('../web/web-fetch');
  let chunksRead = 0;
  let cancelled = false;
  const response = {
    headers: { get: () => null },
    body: {
      getReader: () => ({
        read: async () => {
          chunksRead += 1;
          if (chunksRead > 1000) return { done: true };
          return { done: false, value: new Uint8Array(1024) };
        },
        cancel: async () => { cancelled = true; },
        releaseLock: () => {},
      }),
    },
  };
  await assert.rejects(readBodyCapped(response, 4096), /Content too large/);
  assert.ok(chunksRead <= 6, `must stop near the cap, read ${chunksRead} chunks`);
  assert.equal(cancelled, true, 'reader must be cancelled on overflow');
});

test('readBodyCapped returns the full body when under the cap', async () => {
  const { readBodyCapped } = require('../web/web-fetch');
  const response = new Response('hello world');
  const buf = await readBodyCapped(response, 1024);
  assert.equal(buf.toString('utf8'), 'hello world');
});

test('user-url body readers use the capped reader, not unbounded text()/arrayBuffer()', () => {
  for (const file of ['index.js', 'scraper.js', 'content-metrics.js']) {
    const src = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    assert.match(src, /readBodyCapped/, `${file} must use readBodyCapped`);
  }
  const webFetch = fs.readFileSync(path.join(__dirname, '..', 'web', 'web-fetch.js'), 'utf8');
  assert.doesNotMatch(webFetch, /await r\.text\(\)/, 'safeFetch must not buffer via r.text()');
});

// ==================== SQLite foreign keys ====================

test('sqlite connection enforces foreign keys explicitly, not by driver default', () => {
  const { db, usePostgres } = require('../database');
  if (usePostgres) return; // Postgres always enforces FKs
  assert.equal(db.pragma('foreign_keys', { simple: true }), 1);
  // better-sqlite3 happens to compile with FK on; relying on that silently
  // breaks if the driver/build changes, so the pragma must be set in code.
  const src = fs.readFileSync(path.join(__dirname, '..', 'database.js'), 'utf8');
  assert.match(src, /pragma\(['"]foreign_keys = ON['"]\)/);
});

test('campaign and user deletes remove FK children first, in a transaction', () => {
  // kols/contacts reference campaigns with no ON DELETE CASCADE, and
  // workspaces reference users: with FK enforcement (Postgres always,
  // SQLite now explicit) a bare DELETE fails whenever children exist.
  const campaignDelete = indexSrc.slice(
    indexSrc.indexOf("app.delete(`${BASE_PATH}/api/campaigns/:id`"),
    indexSrc.indexOf('KOL API')
  );
  assert.match(campaignDelete, /transaction\(async \(tx\)/);
  assert.match(campaignDelete, /DELETE FROM contacts WHERE campaign_id = \? AND workspace_id = \?/);
  assert.match(campaignDelete, /DELETE FROM kols WHERE campaign_id = \? AND workspace_id = \?/);
  const userDelete = indexSrc.slice(
    indexSrc.indexOf("app.delete(`${BASE_PATH}/api/users/:id`"),
    indexSrc.indexOf('CSV Export')
  );
  assert.match(userDelete, /transaction\(async \(tx\)/);
});

// ==================== Pagination ====================

test('parsePagination clamps negative, zero and absurd values', () => {
  const { parsePagination } = require('../pagination');
  assert.deepEqual(parsePagination({}), { limit: 100, offset: 0 });
  assert.deepEqual(parsePagination({ limit: '-1', offset: '-50' }), { limit: 100, offset: 0 });
  assert.deepEqual(parsePagination({ limit: '0' }), { limit: 100, offset: 0 });
  assert.deepEqual(parsePagination({ limit: '999999', offset: '999999999' }), { limit: 500, offset: 100000 });
  assert.deepEqual(parsePagination({ limit: '25', offset: '50' }), { limit: 25, offset: 50 });
  assert.deepEqual(parsePagination({ limit: 'abc', offset: 'x' }), { limit: 100, offset: 0 });
  assert.deepEqual(
    parsePagination({ limit: '9999' }, { defaultLimit: 50, maxLimit: 200 }),
    { limit: 200, offset: 0 }
  );
});

test('no route passes a raw negative-capable limit/offset into SQL', () => {
  assert.doesNotMatch(indexSrc, /Math\.min\(parseInt\(req\.query\.limit\)/);
  assert.doesNotMatch(indexSrc, /const offset = parseInt\(req\.query\.offset\)/);
});

// ==================== Invite redemption transaction ====================

test('invite acceptance claims the invitation atomically inside a transaction', () => {
  const accept = indexSrc.slice(
    indexSrc.indexOf('/api/invitations/:token/accept'),
    indexSrc.indexOf('Invite Codes (admin-managed')
  );
  assert.match(accept, /transaction\(async \(tx\)/, 'accept must run in a transaction');
  assert.match(
    accept,
    /UPDATE invitations SET accepted_at = CURRENT_TIMESTAMP, accepted_user_id = \? WHERE id = \? AND accepted_at IS NULL/,
    'invitation must be claimed with an accepted_at IS NULL guard'
  );
  assert.match(accept, /registerUser\(invite\.email, password, name, tx\)/);
});

test('register-with-code reserves, registers and joins in one transaction', () => {
  const route = indexSrc.slice(
    indexSrc.indexOf('/api/auth/register-with-code'),
    indexSrc.indexOf('Change member role')
  );
  assert.match(route, /transaction\(async \(tx\)/, 'redemption must run in a transaction');
  assert.match(route, /registerUser\(email, password, name, tx\)/);
  assert.doesNotMatch(route, /used_count = used_count - 1/, 'rollback replaces manual counter compensation');
});

test('registerUser can run on a transaction handle', async () => {
  const auth = require('../auth');
  const calls = [];
  const tx = {
    queryOne: async (sql, params) => { calls.push(['queryOne', sql, params]); return undefined; },
    exec: async (sql, params) => { calls.push(['exec', sql, params]); return { rowCount: 1 }; },
  };
  const created = await auth.registerUser('tx-user@example.com', 'correct horse battery', 'Tx User', tx);
  assert.ok(created.id);
  assert.equal(calls.length, 2, 'both the dup check and insert must go through tx');
});

// ==================== Webhook claim release ====================

test('a failed webhook delivery can be claimed again on retry', async () => {
  const { claimWebhookDelivery, releaseWebhookDelivery } = require('../webhook-deliveries');
  const rows = new Set();
  const exec = async (sql, params) => {
    const key = params.join(':');
    if (/^INSERT/.test(sql)) {
      if (rows.has(key)) return { rowCount: 0 };
      rows.add(key);
      return { rowCount: 1 };
    }
    if (/^DELETE/.test(sql)) {
      return { rowCount: rows.delete(key) ? 1 : 0 };
    }
    throw new Error(`unexpected sql ${sql}`);
  };
  assert.equal(await claimWebhookDelivery(exec, 'resend-events', 'msg-1'), true);
  assert.equal(await claimWebhookDelivery(exec, 'resend-events', 'msg-1'), false, 'duplicate while claimed');
  await releaseWebhookDelivery(exec, 'resend-events', 'msg-1');
  assert.equal(await claimWebhookDelivery(exec, 'resend-events', 'msg-1'), true, 'retry after failure re-claims');
});

test('webhook handlers release their claim when processing throws', () => {
  const releases = indexSrc.match(/releaseWebhookDelivery\(/g) || [];
  assert.ok(releases.length >= 3, `expected release in all 3 webhook handlers, found ${releases.length}`);
});

// ==================== SPA fallback under BASE_PATH ====================

test('spa fallback classification strips BASE_PATH before api/assets checks', () => {
  const { classifySpaPath } = require('../spa-fallback');
  // req.path is the full pathname even when mounted at BASE_PATH, so
  // '/CreatorX/assets/app.js' never matched startsWith('/assets/') and a
  // missing asset was answered with index.html (200, text/html).
  assert.equal(classifySpaPath('/CreatorX/assets/app-abc.js', '/CreatorX'), 'asset');
  assert.equal(classifySpaPath('/CreatorX/api/unknown', '/CreatorX'), 'api');
  assert.equal(classifySpaPath('/CreatorX/campaigns', '/CreatorX'), 'spa');
  assert.equal(classifySpaPath('/CreatorX', '/CreatorX'), 'spa');
  assert.equal(classifySpaPath('/assets/app.js', ''), 'asset');
  assert.equal(classifySpaPath('/api/unknown', ''), 'api');
  assert.equal(classifySpaPath('/campaigns', ''), 'spa');
  // A sibling prefix is not the base path.
  assert.equal(classifySpaPath('/CreatorXtra/campaigns', '/CreatorX'), 'spa');
  assert.equal(classifySpaPath('/robots.txt', ''), 'file');
  assert.equal(classifySpaPath('/.env', ''), 'file');
});

test('index.js spa fallback uses the BASE_PATH-aware classifier', () => {
  assert.match(indexSrc, /classifySpaPath\(req\.path, BASE_PATH\)/);
});

// ==================== SMTP rebinding + proxy credential logging ====================

test('user SMTP host resolving to a private address is refused before connect', async () => {
  const { resolveSmtpTransportHost } = require('../email');
  const blocked = await resolveSmtpTransportHost('smtp.evil.example', true, {
    lookupImpl: (h, o, cb) => cb(null, [{ address: '169.254.169.254', family: 4 }]),
  });
  assert.ok(blocked.error);
  const pinned = await resolveSmtpTransportHost('smtp.example.com', true, {
    lookupImpl: (h, o, cb) => cb(null, [{ address: '93.184.216.34', family: 4 }]),
  });
  assert.equal(pinned.host, '93.184.216.34', 'connects to the validated address');
  assert.equal(pinned.tls.servername, 'smtp.example.com', 'TLS still verifies the hostname');
});

test('proxy-fetch never logs the raw proxy URL (embedded credentials)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'proxy-fetch.js'), 'utf8');
  assert.doesNotMatch(src, /Using proxy: \$\{PROXY_URL\}/);
});
