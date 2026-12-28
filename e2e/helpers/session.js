/* Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. */
/**
 * Session + API helpers for the specs.
 *
 * The admin session cookie is minted once in global-setup.js and persisted inside the
 * Playwright storageState file; reading it back here avoids a second login
 * (the server rate-limits /api/auth/* to 10 requests per minute per IP).
 */

const fs = require('fs');

const { STORAGE_STATE } = require('../env');

function sessionCookies() {
  const state = JSON.parse(fs.readFileSync(STORAGE_STATE, 'utf8'));
  const cookies = state.cookies || [];
  if (!cookies.some(c => c.name === 'creatorx_session')) throw new Error('admin session cookie missing from storage state');
  return cookies;
}
function authHeaders(workspaceId) {
  const cookies = sessionCookies();
  const csrf = cookies.find(c => c.name === 'creatorx_csrf')?.value || '';
  const headers = {
    Cookie: cookies.map(c => `${c.name}=${c.value}`).join('; '),
    'X-CSRF-Token': csrf,
    'Content-Type': 'application/json',
  };
  if (workspaceId) headers['X-Workspace-Id'] = workspaceId;
  return headers;
}

/** Fail loudly on a non-2xx instead of letting a spec assert on garbage. */
async function json(response, what) {
  if (!response.ok()) {
    throw new Error(`${what} failed (${response.status()}): ${await response.text()}`);
  }
  return response.json();
}

module.exports = { sessionCookies, authHeaders, json };
