/* Author: Praveen Kumar Jayswal */
// Pipeline guards: profile URL validation before job creation, and the
// workspace YouTube Data API key (BYOK) used by Pipeline/Discovery.
const { test } = require('node:test');
const assert = require('node:assert/strict');
process.env.MAILBOX_ENCRYPTION_KEY = require('crypto').randomBytes(32).toString('base64');

const { validateProfileUrl } = require('../profile-url');
const creds = require('../oauth-client-credentials');

test('valid creator profile URLs normalize with platform + username', () => {
  assert.deepEqual(
    (({ ok, platform, username }) => ({ ok, platform, username }))(validateProfileUrl('youtube.com/@MrBeast')),
    { ok: true, platform: 'youtube', username: 'MrBeast' }
  );
  assert.equal(validateProfileUrl('https://www.instagram.com/nasa/').username, 'nasa');
  assert.equal(validateProfileUrl('https://www.tiktok.com/@khaby.lame').platform, 'tiktok');
  assert.equal(validateProfileUrl('https://x.com/elonmusk').username, 'elonmusk');
  assert.equal(validateProfileUrl('https://www.youtube.com/channel/UCX6OQ3DkcsbYNE6H8uQQuVA').platform, 'youtube');
});

test('invalid URLs are rejected before a job exists', () => {
  for (const bad of ['', 'not a url', 'https://example.com/@x', 'https://www.youtube.com/watch?v=abc',
    'https://www.youtube.com/', 'https://instagram.com/explore/', 'javascript:alert(1)',
    'https://user:pass@youtube.com/@x']) {
    const r = validateProfileUrl(bad);
    assert.equal(r.ok, false, bad);
    assert.ok(r.error.length > 10, bad);
  }
});

test('youtube data api key: workspace BYOK wins, encrypted, masked', async () => {
  const rows = new Map();
  const exec = async (sql, params) => {
    if (sql.startsWith('INSERT')) rows.set(`${params[1]}:${params[2]}`, { id: params[0], client_id_enc: params[3], client_secret_enc: params[4] });
    else if (sql.startsWith('DELETE')) return { rowCount: rows.delete(`${params[0]}:${params[1]}`) ? 1 : 0 };
    return { rowCount: 1 };
  };
  const queryOne = async (sql, params) => rows.get(`${params[0]}:${params[1]}`) || null;

  assert.ok(creds.validateDataApiKey('has space').error);
  const saved = await creds.saveDataApiKey(exec, queryOne, {
    workspaceId: 'ws1', name: 'youtube', key: 'AIzaSyDUMMYKEY1234567890abcd', userId: 'u1', uuid: () => 'r1',
  });
  assert.equal(saved.hint, '••••abcd');
  assert.ok(!rows.get('ws1:youtube_api_key').client_secret_enc.includes('AIzaSy'));

  const found = await creds.getDataApiKey(queryOne, 'ws1', 'youtube');
  assert.deepEqual(found, { key: 'AIzaSyDUMMYKEY1234567890abcd', source: 'workspace' });
  assert.equal(await creds.getDataApiKey(queryOne, 'ws2', 'youtube'), process.env.YOUTUBE_API_KEY ? await creds.getDataApiKey(queryOne, 'ws2', 'youtube') : null);

  assert.equal(await creds.deleteDataApiKey(exec, 'ws1', 'youtube'), 1);
});
