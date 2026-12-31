/* Author: Praveen Kumar Jayswal */
// BYOK OAuth client credentials: workspace app credentials win over env,
// Instagram+Facebook share one Meta credential, values are encrypted at
// rest and never returned in full.
const { test } = require('node:test');
const assert = require('node:assert/strict');

process.env.MAILBOX_ENCRYPTION_KEY = require('crypto').randomBytes(32).toString('base64');

const oauth = require('../publish/oauth');
const creds = require('../oauth-client-credentials');

test('validateCredentials rejects empty / spaced values, trims good ones', () => {
  assert.ok(creds.validateCredentials({}).error);
  assert.ok(creds.validateCredentials({ client_id: 'a b', client_secret: 'x' }).error);
  assert.ok(creds.validateCredentials({ client_id: 'x'.repeat(600), client_secret: 'y' }).error);
  const ok = creds.validateCredentials({ client_id: '  id123 ', client_secret: ' secret456 ' });
  assert.deepEqual(ok, { clientId: 'id123', clientSecret: 'secret456' });
});

test('maskClientId never reveals the full id', () => {
  assert.equal(creds.maskClientId('abcdef1234'), '••••1234');
  assert.equal(creds.maskClientId('ab'), '••••');
});

test('workspace credentials win over env; env is the fallback', () => {
  process.env.TWITTER_CLIENT_ID = 'env-id';
  process.env.TWITTER_CLIENT_SECRET = 'env-secret';
  try {
    assert.equal(oauth.resolveCredentials('twitter', null).source, 'env');
    const ws = oauth.resolveCredentials('twitter', { clientId: 'ws-id', clientSecret: 'ws-secret' });
    assert.equal(ws.source, 'workspace');
    assert.equal(ws.clientId, 'ws-id');
    const url = oauth.buildAuthorizeUrl('twitter', {
      credentials: { clientId: 'ws-id', clientSecret: 'ws-secret' },
      redirectUri: 'https://example.com/api/publish/oauth/twitter/callback',
    }).url;
    assert.ok(url.includes('client_id=ws-id'));
    assert.ok(!url.includes('ws-secret'));
  } finally {
    delete process.env.TWITTER_CLIENT_ID;
    delete process.env.TWITTER_CLIENT_SECRET;
  }
});

test('unconfigured provider error points at Connections setup, not env vars only', () => {
  assert.throws(
    () => oauth.buildAuthorizeUrl('linkedin', { redirectUri: 'https://example.com/cb' }),
    /Connections setup/
  );
});

test('instagram and facebook share the meta credential key', () => {
  assert.equal(oauth.credKeyFor('instagram'), 'meta');
  assert.equal(oauth.credKeyFor('facebook'), 'meta');
  const list = oauth.listProviders(new Set(['meta']));
  for (const id of ['instagram', 'facebook']) {
    const p = list.find(x => x.id === id);
    assert.equal(p.configured, true, id);
    assert.equal(p.configured_source, 'workspace', id);
    assert.equal(p.has_workspace_credentials, true, id);
  }
  const x = list.find(p => p.id === 'twitter');
  assert.equal(x.configured, false);
  assert.ok(x.setup_url.startsWith('https://'));
  assert.ok(x.setup_steps.length > 20);
});

test('save/get round-trip encrypts at rest and decrypts for use', async () => {
  const rows = new Map();
  const exec = async (sql, params) => {
    if (sql.startsWith('INSERT')) {
      rows.set(`${params[1]}:${params[2]}`, { id: params[0], workspace_id: params[1], cred_key: params[2], client_id_enc: params[3], client_secret_enc: params[4] });
    } else if (sql.startsWith('UPDATE')) {
      const row = [...rows.values()].find(r => r.id === params[3]);
      row.client_id_enc = params[0]; row.client_secret_enc = params[1];
    } else if (sql.startsWith('DELETE')) {
      return { rowCount: rows.delete(`${params[0]}:${params[1]}`) ? 1 : 0 };
    }
    return { rowCount: 1 };
  };
  const queryOne = async (sql, params) => rows.get(`${params[0]}:${params[1]}`) || null;
  const query = async (sql, params) => ({ rows: [...rows.values()].filter(r => r.workspace_id === params[0]) });

  const saved = await creds.saveWorkspaceCredentials(exec, queryOne, {
    workspaceId: 'ws1', providerName: 'instagram',
    clientId: 'meta-app-id-9999', clientSecret: 'meta-secret-value',
    userId: 'u1', uuid: () => 'row-1',
  });
  assert.equal(saved.credKey, 'meta');
  assert.equal(saved.client_id_hint, '••••9999');

  const stored = rows.get('ws1:meta');
  assert.ok(!stored.client_id_enc.includes('meta-app-id'));
  assert.ok(!stored.client_secret_enc.includes('meta-secret'));

  // Facebook reads the same stored Meta credential.
  const got = await creds.getWorkspaceCredentials(queryOne, 'ws1', 'facebook');
  assert.deepEqual(got, { clientId: 'meta-app-id-9999', clientSecret: 'meta-secret-value' });

  // Other workspace sees nothing.
  assert.equal(await creds.getWorkspaceCredentials(queryOne, 'ws2', 'facebook'), null);
  assert.deepEqual([...await creds.configuredCredKeys(query, 'ws1')], ['meta']);
  assert.deepEqual(await creds.maskedHints(query, 'ws1'), { meta: '••••9999' });

  assert.equal(await creds.deleteWorkspaceCredentials(exec, 'ws1', 'facebook'), 1);
  assert.equal(await creds.getWorkspaceCredentials(queryOne, 'ws1', 'instagram'), null);
});

test('gmail mailbox flow resolves BYOK credentials and callback base', () => {
  const gmail = require('../mailbox-oauth-gmail');
  assert.equal(gmail.isConfigured(), !!process.env.GMAIL_OAUTH_CLIENT_ID);
  assert.equal(gmail.isConfigured({ clientId: 'g-id', clientSecret: 'g-secret' }), true);
  const { url } = gmail.buildAuthorizeUrl({
    workspaceId: 'ws1', userId: 'u1',
    credentials: { clientId: 'g-id', clientSecret: 'g-secret' },
    callbackBase: 'https://creatorx.example.com',
  });
  assert.ok(url.includes('client_id=g-id'));
  assert.ok(url.includes(encodeURIComponent('https://creatorx.example.com/api/mailboxes/oauth/gmail/callback')));
  assert.ok(!url.includes('g-secret'));
});
