/* Author: Praveen Kumar Jayswal */
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { queryOne, exec } = require('./database');
const { v4: uuidv4 } = require('uuid');

const SESSION_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days

// Rate limiting for login attempts. Three dimensions, because email-only
// keying failed both ways: an attacker could lock a victim out of their own
// account with 5 bad passwords from anywhere, and password-spraying one
// guess each across many accounts never tripped any single bucket.
//   pair  email|ip  5 failures  — the normal lockout; only locks that
//                                 (account, network) combination, so the
//                                 victim signing in from elsewhere is fine
//   ip    ip        20 failures — spraying / stuffing from one network,
//                                 across however many accounts
//   email email     30 failures — distributed-guessing backstop per account
//                                 (high enough that tripping it takes real
//                                 effort; the pair bucket is the front line)
const loginAttempts = new Map(); // key -> { count, resetAt }
const MAX_LOGIN_ATTEMPTS = 5;
const MAX_LOGIN_ATTEMPTS_PER_IP = 20;
const MAX_LOGIN_ATTEMPTS_PER_EMAIL = 30;
const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes
const MAX_LOGIN_BUCKETS = 10000;

function loginBucketKeys(email, ip) {
  const e = String(email || '').trim().toLowerCase();
  const i = String(ip || 'unknown');
  return [
    { key: `pair:${e}|${i}`, max: MAX_LOGIN_ATTEMPTS },
    { key: `ip:${i}`, max: MAX_LOGIN_ATTEMPTS_PER_IP },
    { key: `email:${e}`, max: MAX_LOGIN_ATTEMPTS_PER_EMAIL },
  ];
}

function checkLoginRateLimit(email, ip) {
  const now = Date.now();
  for (const { key, max } of loginBucketKeys(email, ip)) {
    const record = loginAttempts.get(key);
    if (!record || now > record.resetAt) continue;
    if (record.count >= max) {
      return { allowed: false, remainingMin: Math.ceil((record.resetAt - now) / 60000) };
    }
  }
  return { allowed: true };
}

function recordLoginAttempt(email, success, ip) {
  const now = Date.now();
  const buckets = loginBucketKeys(email, ip);
  if (success) {
    // Clear the account-scoped buckets. The ip bucket keeps its count: one
    // good login from a shared/spraying network must not reset the spray
    // budget for every other account.
    loginAttempts.delete(buckets[0].key);
    loginAttempts.delete(buckets[2].key);
    return;
  }
  // Bound memory: an attacker rotating emails/IPs must not grow this map
  // without limit. Expired buckets go first; beyond the cap new buckets
  // simply are not tracked (the authLimiter IP window still applies).
  if (loginAttempts.size >= MAX_LOGIN_BUCKETS) {
    for (const [key, record] of loginAttempts) {
      if (now > record.resetAt) loginAttempts.delete(key);
    }
  }
  for (const { key } of buckets) {
    if (!loginAttempts.has(key) && loginAttempts.size >= MAX_LOGIN_BUCKETS) continue;
    const record = loginAttempts.get(key) || { count: 0, resetAt: now + LOCKOUT_DURATION };
    record.count += 1;
    record.resetAt = now + LOCKOUT_DURATION;
    loginAttempts.set(key, record);
  }
}

// Cleanup stale entries every 30 minutes. unref'd (like every other timer in
// the codebase) so requiring this module doesn't pin the event loop open —
// app.listen keeps the server alive; a test or CLI script should be free to
// exit.
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of loginAttempts) {
    if (now > record.resetAt) loginAttempts.delete(key);
  }
}, 30 * 60 * 1000).unref?.();

// bcrypt cost factor. Each +1 doubles hash time; 12 is the modern OWASP
// recommendation for 2026-era hardware. Existing user hashes at cost 10
// continue to verify (bcrypt encodes cost in the digest); only NEW or RESET
// passwords pay the higher cost. Audit S-8.
const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS) || 12;
function hashPassword(password) {
  return bcrypt.hashSync(password, BCRYPT_ROUNDS);
}

function verifyPassword(password, hash) {
  return bcrypt.compareSync(password, hash);
}

// Session tokens are bearer credentials: whoever holds one is the user. We
// therefore store only their sha256 hash, exactly like the invitation and
// password-reset tokens do — a leaked DB dump then yields no usable
// credential. The plaintext token exists only in the login response and the
// client's Authorization header.
//
// Rollout: `sessions.id` used to BE the plaintext token, so those rows cannot
// be retrofitted (you can't hash what you don't have — the stored value is
// the secret). Rather than log every user out, the migration adds a
// `token_hash` column; new sessions get `id = uuid` + `token_hash = sha256`,
// legacy rows keep `id = <plaintext>` + `token_hash IS NULL` and are matched
// by the fallback lookup below until they expire on their own (<= 7 days).
//
// The `token_hash IS NULL` guard on that fallback is load-bearing. Without
// it, an attacker who read a *hash* out of the DB could present the hash
// itself as a bearer token and match a new row by id — the exact bypass this
// change is meant to close. New rows always have a non-null token_hash, so
// they can never be reached through the legacy branch.
//
// CLEANUP: once one deploy cycle + SESSION_MAX_AGE (7 days) has passed, every
// legacy row is expired and `findSessionRow`'s second query can be deleted.
function hashSessionToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

const SESSION_SELECT = 'SELECT s.*, u.id as uid, u.email, u.name, u.role, u.avatar_url FROM sessions s JOIN users u ON s.user_id = u.id';

async function findSessionRow(token) {
  const hashed = await queryOne(`${SESSION_SELECT} WHERE s.token_hash = ?`, [hashSessionToken(token)]);
  if (hashed) return hashed;
  // Legacy pre-hash row — see CLEANUP note above.
  return queryOne(`${SESSION_SELECT} WHERE s.id = ? AND s.token_hash IS NULL`, [token]);
}

async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE).toISOString();
  await exec(
    'INSERT INTO sessions (id, user_id, expires_at, token_hash) VALUES (?, ?, ?, ?)',
    [uuidv4(), userId, expiresAt, hashSessionToken(token)]
  );
  await exec('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [userId]);
  return { token, expiresAt };
}

async function getSession(token) {
  if (!token) return null;
  const session = await findSessionRow(token);
  if (!session) return null;
  if (new Date(session.expires_at) < new Date()) {
    await exec('DELETE FROM sessions WHERE id = ?', [session.id]);
    return null;
  }
  return { id: session.uid, email: session.email, name: session.name, role: session.role, avatar_url: session.avatar_url };
}

async function destroySession(token) {
  if (!token) return;
  await exec('DELETE FROM sessions WHERE token_hash = ?', [hashSessionToken(token)]);
  await exec('DELETE FROM sessions WHERE id = ? AND token_hash IS NULL', [token]);
}


const SESSION_COOKIE = 'creatorx_session';
const CSRF_COOKIE = 'creatorx_csrf';

function parseCookies(req) {
  const out = {};
  for (const part of String(req?.headers?.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i < 1) continue;
    try { out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); } catch {}
  }
  return out;
}
function getRequestToken(req) {
  const h = req?.headers?.authorization;
  if (h && h.startsWith('Bearer ')) return { token: h.slice(7), source: 'bearer' };
  const token = parseCookies(req)[SESSION_COOKIE];
  return token ? { token, source: 'cookie' } : { token: null, source: null };
}
function isSecureRequest(req) {
  return process.env.NODE_ENV === 'production' || req?.secure || String(req?.headers?.['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}
function cookieValue(name, value, req, httpOnly) {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', `Max-Age=${Math.floor(SESSION_MAX_AGE/1000)}`, 'SameSite=Lax'];
  if (httpOnly) parts.push('HttpOnly');
  if (isSecureRequest(req)) parts.push('Secure');
  return parts.join('; ');
}
function setSessionCookies(res, token, req) {
  const csrf = crypto.randomBytes(32).toString('hex');
  res.setHeader('Set-Cookie', [cookieValue(SESSION_COOKIE, token, req, true), cookieValue(CSRF_COOKIE, csrf, req, false)]);
  return csrf;
}
function clearSessionCookies(res, req) {
  const base = `Path=/; Max-Age=0; SameSite=Lax${isSecureRequest(req) ? '; Secure' : ''}`;
  res.setHeader('Set-Cookie', [`${SESSION_COOKIE}=; ${base}; HttpOnly`, `${CSRF_COOKIE}=; ${base}`]);
}
function csrfValid(req) {
  const expected = parseCookies(req)[CSRF_COOKIE] || '';
  const supplied = String(req?.headers?.['x-csrf-token'] || '');
  if (!expected || expected.length !== supplied.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(supplied));
}

// Middleware: extract user from Authorization header or HttpOnly cookie
async function authMiddleware(req, res, next) {
  const { token, source } = getRequestToken(req);
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  if (source === 'cookie' && !['GET','HEAD','OPTIONS'].includes(req.method) && !csrfValid(req)) {
    return res.status(403).json({ error: 'CSRF token required', code: 'CSRF_REQUIRED' });
  }
  try {
    const user = await getSession(token);
    if (!user) return res.status(401).json({ error: 'Invalid or expired session' });
    req.user = user;
    req.authSource = source;
    next();
  } catch (e) {
    return res.status(500).json({ error: 'Auth error' });
  }
}

// `db` is an optional transaction handle ({queryOne, exec}) so callers
// that must create the user atomically with other writes (invite
// redemption, first-admin setup) can run the insert inside their
// transaction instead of leaving an orphan account on partial failure.
async function registerUser(email, password, name, db) {
  const q1 = db?.queryOne || queryOne;
  const ex = db?.exec || exec;
  email = String(email || '').trim().toLowerCase();
  const existing = await q1('SELECT id FROM users WHERE LOWER(email) = ?', [email]);
  if (existing) return { error: 'Email already registered' };
  const id = uuidv4();
  const passwordHash = hashPassword(password);
  const avatarUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`;
  await ex('INSERT INTO users (id, email, password_hash, name, avatar_url) VALUES (?, ?, ?, ?, ?)', [id, email, passwordHash, name, avatarUrl]);
  return { id, email, name, avatar_url: avatarUrl };
}

async function loginUser(email, password, { ip } = {}) {
  email = String(email || '').trim().toLowerCase();
  if (typeof password !== 'string' || !password) return { error: 'Invalid email or password' };
  // Check rate limit
  const rateCheck = checkLoginRateLimit(email, ip);
  if (!rateCheck.allowed) {
    return { error: `Too many login attempts. Please try again in ${rateCheck.remainingMin} minutes.` };
  }

  const user = await queryOne('SELECT * FROM users WHERE LOWER(email) = ?', [email]);
  if (!user) {
    // Dummy verify so unknown-email timing matches wrong-password timing.
    try { verifyPassword(password, '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv'); } catch { }
    recordLoginAttempt(email, false, ip);
    return { error: 'Invalid email or password' };
  }
  if (!verifyPassword(password, user.password_hash)) {
    recordLoginAttempt(email, false, ip);
    return { error: 'Invalid email or password' };
  }
  recordLoginAttempt(email, true, ip);
  const session = await createSession(user.id);
  return {
    token: session.token,
    expiresAt: session.expiresAt,
    user: { id: user.id, email: user.email, name: user.name, role: user.role, avatar_url: user.avatar_url }
  };
}

async function cleanupExpiredSessions() {
  try {
    await exec('DELETE FROM sessions WHERE expires_at < CURRENT_TIMESTAMP');
  } catch (e) {
    console.error('Session cleanup error:', e.message);
  }
}

// Run cleanup every hour
setInterval(cleanupExpiredSessions, 60 * 60 * 1000).unref?.();

module.exports = { authMiddleware, registerUser, loginUser, checkLoginRateLimit, recordLoginAttempt, verifyPassword, destroySession, getSession, cleanupExpiredSessions, createSession, hashSessionToken, parseCookies, getRequestToken, setSessionCookies, clearSessionCookies, csrfValid, SESSION_COOKIE, CSRF_COOKIE };
