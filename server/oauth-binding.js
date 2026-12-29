/* Author: Praveen Kumar Jayswal */
/**
 * OAuth state session-binding.
 *
 * The `state` value alone is a bearer capability: whoever presents a valid
 * code+state pair at the callback completes the flow, regardless of which
 * browser started it. That enables login / account-linking CSRF — an
 * attacker starts a flow in their own browser, completes consent as
 * themselves, then tricks a victim into visiting the callback URL; the
 * victim's session/workspace ends up linked to the attacker's account
 * (Google SSO login CSRF, Gmail mailbox linking, publish-platform linking).
 *
 * Fix: at init, set an HttpOnly cookie whose name and value are derived
 * from the state. Only the initiating browser holds it, and an attacker
 * cannot plant a cookie for our origin in the victim's browser. The
 * callback verifies the cookie (constant-time) BEFORE consuming the state
 * or exchanging the code, so a forged callback neither links anything nor
 * burns the legitimate flow's state.
 *
 * The cookie name embeds a state digest so concurrent flows (e.g. linking
 * two platforms in two tabs) don't overwrite each other's binding.
 * SameSite=Lax is required: the provider redirect back to the callback is
 * a cross-site top-level GET, which Lax permits.
 */

const crypto = require('crypto');
const { parseCookies } = require('./auth');

const BINDING_MAX_AGE_SECONDS = 600; // matches the 10-minute state TTL

function stateDigest(state) {
  return crypto.createHash('sha256').update(String(state)).digest('hex');
}

function cookieNameForState(state) {
  return `creatorx_oauth_${stateDigest(state).slice(0, 16)}`;
}

function isSecureRequest(req) {
  return process.env.NODE_ENV === 'production'
    || req?.secure
    || String(req?.headers?.['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}

function appendSetCookie(res, cookie) {
  const existing = typeof res.getHeader === 'function' ? res.getHeader('Set-Cookie') : undefined;
  const list = existing ? [].concat(existing, cookie) : [cookie];
  res.setHeader('Set-Cookie', list);
}

function setOAuthBindingCookie(res, state, req) {
  const parts = [
    `${cookieNameForState(state)}=${stateDigest(state)}`,
    'Path=/',
    `Max-Age=${BINDING_MAX_AGE_SECONDS}`,
    'SameSite=Lax',
    'HttpOnly',
  ];
  if (isSecureRequest(req)) parts.push('Secure');
  appendSetCookie(res, parts.join('; '));
}

function verifyOAuthBinding(req, state) {
  if (!state) return false;
  const expected = stateDigest(state);
  const supplied = parseCookies(req)[cookieNameForState(state)] || '';
  if (supplied.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(supplied), Buffer.from(expected));
}

function clearOAuthBindingCookie(res, state, req) {
  if (!state) return;
  const parts = [
    `${cookieNameForState(state)}=`,
    'Path=/',
    'Max-Age=0',
    'SameSite=Lax',
    'HttpOnly',
  ];
  if (isSecureRequest(req)) parts.push('Secure');
  appendSetCookie(res, parts.join('; '));
}

module.exports = {
  setOAuthBindingCookie,
  verifyOAuthBinding,
  clearOAuthBindingCookie,
  cookieNameForState,
};
