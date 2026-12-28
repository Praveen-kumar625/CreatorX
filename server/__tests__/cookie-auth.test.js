/* Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const auth = require('../auth');
const { migrateLegacyCredentials } = require('../legacy-credential-migration');
const encryption = require('../encryption');

test('session cookie is HttpOnly and CSRF cookie is readable for double-submit', () => {
  const headers = {};
  const res = { setHeader: (k, v) => { headers[k] = v; } };
  const csrf = auth.setSessionCookies(res, 'secret-token', { headers: {} });
  const [session, csrfCookie] = headers['Set-Cookie'];
  assert.match(session, /^creatorx_session=secret-token;/);
  assert.match(session, /HttpOnly/);
  assert.match(session, /SameSite=Lax/);
  assert.match(csrfCookie, new RegExp(`^creatorx_csrf=${csrf};`));
  assert.doesNotMatch(csrfCookie, /HttpOnly/);
});

test('getRequestToken prefers bearer, falls back to cookie', () => {
  assert.deepEqual(
    auth.getRequestToken({ headers: { authorization: 'Bearer abc', cookie: 'creatorx_session=xyz' } }),
    { token: 'abc', source: 'bearer' }
  );
  assert.deepEqual(
    auth.getRequestToken({ headers: { cookie: 'a=1; creatorx_session=xyz' } }),
    { token: 'xyz', source: 'cookie' }
  );
});

test('csrfValid requires exact double-submit match', () => {
  const req = { headers: { cookie: 'creatorx_csrf=abc123', 'x-csrf-token': 'abc123' } };
  assert.equal(auth.csrfValid(req), true);
  req.headers['x-csrf-token'] = 'wrong!';
  assert.equal(auth.csrfValid(req), false);
  delete req.headers['x-csrf-token'];
  assert.equal(auth.csrfValid(req), false);
});

test('legacy credential migration encrypts plaintext rows only', async () => {
  const updates = [];
  const query = async (sql) => sql.includes('platform_connections')
    ? { rows: [{ id: 'c1', access_token: 'plain-access', refresh_token: encryption.encrypt('already'), metadata: '{"api_key":"plain"}' }] }
    : { rows: [{ id: 'm1', credentials_encrypted: '{"refresh_token":"plain"}' }, { id: 'm2', credentials_encrypted: encryption.encrypt('{}') }] };
  const exec = async (sql, params) => { updates.push({ sql, params }); };
  const result = await migrateLegacyCredentials({ query, exec });
  assert.deepEqual(result, { platformRows: 1, mailboxRows: 1 });
  assert.equal(updates.length, 2);
  for (const u of updates) {
    for (const v of u.params.slice(0, -1)) assert.ok(encryption.isEncrypted(v), v);
  }
  assert.equal(encryption.decrypt(updates[0].params[0]), 'plain-access');
});
