/* Author: Praveen Kumar Jayswal */
/**
 * Backend P1/P2 regressions:
 *
 *  1. GET /api/auth/permissions reported the GLOBAL users.role, while
 *     workspace routes enforce the membership role. A global admin who is
 *     only a viewer in the current workspace was shown admin UI (and a
 *     global viewer who admins the workspace was shown read-only UI).
 *  2. GET /api/mailboxes (data.read, so viewer+) disclosed SMTP credential
 *     hints — host, port, username, has_* flags, env SMTP_USER, and raw
 *     last_error driver text — to callers who cannot manage mailboxes.
 *  3. GET /api/docs and /api/openapi.json were public in production,
 *     enumerating the API surface to anonymous visitors.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Deterministic key before secrets/mailbox-view load (see secrets.test.js).
process.env.MAILBOX_ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64');

const rbac = require('../rbac');
const secrets = require('../secrets');
const { sanitizeMailbox, mailboxEnvFallback } = require('../mailbox-view');
const { apiDocsRequireAuth } = require('../openapi');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'index.js'), 'utf8');

// ==================== 1. Effective workspace role ====================

test('effectiveRole prefers the workspace membership role over the global role', () => {
  assert.equal(rbac.effectiveRole({ user: { role: 'admin' }, workspaceRole: 'viewer' }), 'viewer');
  assert.equal(rbac.effectiveRole({ user: { role: 'viewer' }, workspace: { id: 'w1', role: 'admin' } }), 'admin');
  assert.equal(rbac.effectiveRole({ user: { role: 'editor' } }), 'editor');
  assert.equal(rbac.effectiveRole({}), 'viewer');
  assert.equal(rbac.effectiveRole(null), 'viewer');
});

test('global admin who is a viewer in the workspace gets viewer workspace permissions', () => {
  const perms = rbac.effectivePermissions({ workspaceRole: 'viewer', globalRole: 'admin' });
  for (const p of ['campaign.read', 'data.read', 'contact.read']) {
    assert.ok(perms.includes(p), `viewer should keep ${p}`);
  }
  for (const p of ['campaign.create', 'campaign.delete', 'email.send', 'mailbox.manage', 'data.export']) {
    assert.equal(perms.includes(p), false, `workspace viewer must not be shown ${p}`);
  }
  // Platform-scoped permissions still follow the global role, so the Users
  // page keeps working for a platform admin reading someone else's workspace.
  assert.ok(perms.includes('user.manage'));
  assert.ok(perms.includes('system.manage'));
});

test('workspace admin with a non-admin global role is not shown platform permissions', () => {
  for (const globalRole of ['viewer', 'editor']) {
    const perms = rbac.effectivePermissions({ workspaceRole: 'admin', globalRole });
    assert.ok(perms.includes('mailbox.manage'), 'workspace admin manages mailboxes');
    assert.ok(perms.includes('campaign.delete'), 'workspace admin deletes in-workspace');
    // Anyone can create a workspace where they are admin; that must not
    // present as platform user/system management.
    for (const p of rbac.PLATFORM_PERMISSIONS) {
      assert.equal(perms.includes(p), false, `workspace admin (${globalRole} global) must not get ${p}`);
    }
  }
});

test('effectivePermissions without a workspace is the global role, member aliases editor', () => {
  assert.deepEqual(
    rbac.effectivePermissions({ workspaceRole: null, globalRole: 'admin' }).sort(),
    rbac.getRolePermissions('admin').sort(),
  );
  assert.deepEqual(
    rbac.effectivePermissions({ workspaceRole: 'member', globalRole: 'viewer' }).sort(),
    rbac.getRolePermissions('editor').sort(),
  );
  // Unknown membership role degrades to viewer, never upward.
  const perms = rbac.effectivePermissions({ workspaceRole: 'superuser', globalRole: 'viewer' });
  assert.equal(perms.includes('email.send'), false);
  assert.ok(perms.includes('data.read'));
});

test('requirePermission and effectivePermissions agree on mailbox.manage', () => {
  const run = (req) => {
    let status = 200;
    rbac.requirePermission('mailbox.manage')(
      req,
      { status(c) { status = c; return this; }, json() { return this; } },
      () => { status = 200; },
    );
    return status;
  };
  // Global admin, viewer in this workspace: denied, and not shown the perm.
  assert.equal(run({ user: { role: 'admin' }, workspaceRole: 'viewer' }), 403);
  assert.equal(
    rbac.effectivePermissions({ workspaceRole: 'viewer', globalRole: 'admin' }).includes('mailbox.manage'),
    false,
  );
  // Global viewer, admin in this workspace: allowed, and shown the perm.
  assert.equal(run({ user: { role: 'viewer' }, workspaceRole: 'admin' }), 200);
  assert.ok(
    rbac.effectivePermissions({ workspaceRole: 'admin', globalRole: 'viewer' }).includes('mailbox.manage'),
  );
});

test('/api/auth/permissions resolves the workspace instead of reporting the global role', () => {
  const start = SRC.indexOf("app.get(`${BASE_PATH}/api/auth/permissions`");
  assert.ok(start >= 0, 'permissions route not found');
  const handler = SRC.slice(start, SRC.indexOf('// List all roles', start));
  assert.match(handler, /authMiddleware/);
  assert.match(handler, /resolveWorkspaceId\(req\)/, 'must honour X-Workspace-Id like workspaceContext');
  assert.match(handler, /findMembership\(wsId, req\.user\.id\)/, 'must verify membership');
  assert.match(handler, /status\(404\)/, 'non-member workspace must 404, not fall back to global role');
  assert.match(handler, /rbac\.effectivePermissions\(\{ workspaceRole, globalRole \}\)/);
  assert.doesNotMatch(handler, /const role = req\.user\?\.role \|\| 'viewer';\s*\n\s*res\.json\(\{ role, permissions: rbac\.getRolePermissions\(role\) \}\)/,
    'the old global-role-only response must not come back');
});

// ==================== 2. Viewer mailbox SMTP hint disclosure ====================

const MAILBOX_ROW = {
  id: 'mb-1',
  workspace_id: 'ws-1',
  provider: 'smtp',
  from_email: 'sender@example.com',
  from_name: 'Sender',
  status: 'error',
  is_default: 1,
  last_error: '535 auth failed for smtp-user@example.com via smtp.internal.example.com',
  credentials_encrypted: secrets.encrypt({
    api_key: 're_secret_key',
    smtp_host: 'smtp.internal.example.com',
    smtp_port: 587,
    smtp_user: 'smtp-user@example.com',
    smtp_pass: 'smtp-password',
    refresh_token: 'refresh-secret',
    gmail_user_email: 'linked@example.com',
  }),
};

test('sanitizeMailbox redacts credential hints by default (viewer/editor view)', () => {
  for (const view of [sanitizeMailbox(MAILBOX_ROW), sanitizeMailbox(MAILBOX_ROW, { includeCredentialHints: false })]) {
    assert.deepEqual(view.credentials, {
      has_api_key: false,
      smtp_host: null,
      smtp_port: null,
      smtp_user: null,
      has_smtp_pass: false,
      has_refresh_token: false,
      gmail_user_email: null,
    });
    assert.equal(view.last_error, null, 'raw SMTP error text embeds host/user');
    assert.equal(view.credentials_encrypted, undefined);
    // Non-credential identity fields stay visible: viewers may see which
    // sending identity exists.
    assert.equal(view.from_email, 'sender@example.com');
    assert.equal(view.provider, 'smtp');
    assert.equal(view.status, 'error');
    const serialized = JSON.stringify(view);
    for (const secret of ['re_secret_key', 'smtp-password', 'refresh-secret',
      'smtp.internal.example.com', 'smtp-user@example.com', 'linked@example.com']) {
      assert.equal(serialized.includes(secret), false, `redacted view leaked ${secret}`);
    }
  }
});

test('sanitizeMailbox shows hints (never secrets) to mailbox.manage holders', () => {
  const view = sanitizeMailbox(MAILBOX_ROW, { includeCredentialHints: true });
  assert.deepEqual(view.credentials, {
    has_api_key: true,
    smtp_host: 'smtp.internal.example.com',
    smtp_port: 587,
    smtp_user: 'smtp-user@example.com',
    has_smtp_pass: true,
    has_refresh_token: true,
    gmail_user_email: 'linked@example.com',
  });
  assert.match(view.last_error, /535/);
  const serialized = JSON.stringify(view);
  for (const secret of ['re_secret_key', 'smtp-password', 'refresh-secret']) {
    assert.equal(serialized.includes(secret), false, `admin view leaked secret ${secret}`);
  }
});

test('mailboxEnvFallback hides the env SMTP username from non-managers', () => {
  const env = { SMTP_HOST: 'smtp.env.example.com', SMTP_USER: 'env-user@example.com', SMTP_PASS: 'x' };
  assert.deepEqual(mailboxEnvFallback(env), { hasResend: false, hasSmtp: true, fromEmail: null });
  assert.deepEqual(
    mailboxEnvFallback(env, { includeCredentialHints: true }),
    { hasResend: false, hasSmtp: true, fromEmail: 'env-user@example.com' },
  );
  const resendEnv = { RESEND_API_KEY: 're_x', RESEND_FROM_EMAIL: 'from@example.com' };
  assert.equal(mailboxEnvFallback(resendEnv).fromEmail, null);
  assert.equal(mailboxEnvFallback(resendEnv, { includeCredentialHints: true }).fromEmail, 'from@example.com');
});

test('GET /api/mailboxes gates hints on mailbox.manage via the effective role', () => {
  const start = SRC.indexOf("app.get(`${BASE_PATH}/api/mailboxes`,");
  assert.ok(start >= 0, 'mailboxes route not found');
  const handler = SRC.slice(start, SRC.indexOf("app.post(`${BASE_PATH}/api/mailboxes`,", start));
  assert.match(handler, /rbac\.requirePermission\('data\.read'\)/, 'listing stays readable by viewers');
  assert.match(handler, /rbac\.hasPermission\(rbac\.effectiveRole\(req\), 'mailbox\.manage'\)/);
  assert.match(handler, /sanitizeMailbox\(row, \{ includeCredentialHints \}\)/);
  assert.match(handler, /mailboxEnvFallback\(process\.env, \{ includeCredentialHints \}\)/);
  assert.doesNotMatch(handler, /\.map\(sanitizeMailbox\)/, 'ungated sanitize must not come back');
});

// ==================== 3. Public /api/docs gating ====================

test('apiDocsRequireAuth gates docs in production unless explicitly public', () => {
  assert.equal(apiDocsRequireAuth({ NODE_ENV: 'production' }), true);
  assert.equal(apiDocsRequireAuth({ NODE_ENV: 'production', ALLOW_PUBLIC_API_DOCS: 'true' }), false);
  assert.equal(apiDocsRequireAuth({ NODE_ENV: 'production', ALLOW_PUBLIC_API_DOCS: 'false' }), true);
  assert.equal(apiDocsRequireAuth({ NODE_ENV: 'development' }), false);
  assert.equal(apiDocsRequireAuth({}), false);
});

test('both /api/docs and /api/openapi.json sit behind the shared gate', () => {
  assert.match(SRC, /app\.get\(`\$\{BASE_PATH\}\/api\/openapi\.json`, gateApiDocs,/);
  assert.match(SRC, /app\.get\(`\$\{BASE_PATH\}\/api\/docs`, gateApiDocs,/);
  const gate = SRC.slice(SRC.indexOf('function gateApiDocs'), SRC.indexOf('/api/openapi.json`, gateApiDocs'));
  assert.match(gate, /apiDocsRequireAuth\(\)/);
  assert.match(gate, /authMiddleware\(req, res, next\)/, 'gated docs require a signed-in user');
});
