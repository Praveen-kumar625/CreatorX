/* Author: Praveen Kumar Jayswal */
/**
 * Redis-backed sliding-window rate limiter. API-compatible with
 * `./rate-limit.js`'s in-process version so handlers don't change shape.
 *
 * Algorithm: per (key, window) we keep a sorted set of timestamps in Redis.
 * Trim + count + conditional add + expire run as ONE Lua script, so the
 * check and the add are atomic across replicas. (The previous MULTI only
 * made trim+count atomic; the ZADD was a separate round trip, so N
 * concurrent replicas could all read count < max and all add.)
 *
 * Sprint Q2 task A4. Pairs with redis-cache.js — same lazy ioredis client
 * connection.
 *
 * Fail-open behavior: any Redis error returns next() so a blip in the
 * cache layer doesn't block real users. Per-replica buckets (the in-process
 * fallback) take over implicitly because we still let the request through.
 */

let _client = null;

function getClient(redisUrl) {
  if (_client) return _client;
  const IORedis = require('ioredis');
  _client = new IORedis(redisUrl, { maxRetriesPerRequest: 1, enableReadyCheck: false });
  _client.on('error', () => { }); // suppress noisy errors; handled per-call
  return _client;
}

// Atomic sliding-window reservation. ARGV: now, cutoff, max, n, ttlMs, nonce.
// Returns { allowed(0|1), countBefore, oldestScore }.
const RESERVE_SCRIPT = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local cutoff = tonumber(ARGV[2])
local max = tonumber(ARGV[3])
local n = tonumber(ARGV[4])
redis.call('ZREMRANGEBYSCORE', key, 0, cutoff)
local count = redis.call('ZCARD', key)
local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
local oldestScore = 0
if oldest[2] then oldestScore = tonumber(oldest[2]) end
if count + n > max then
  return {0, count, oldestScore}
end
for i = 1, n do
  redis.call('ZADD', key, now, now .. '-' .. ARGV[6] .. '-' .. i)
end
redis.call('PEXPIRE', key, tonumber(ARGV[5]))
return {1, count, oldestScore}
`;

async function reserve(client, key, { max, windowMs, n = 1 }) {
  const now = Date.now();
  const nonce = Math.random().toString(36).slice(2, 10);
  const r = await client.eval(RESERVE_SCRIPT, 1, key, now, now - windowMs, max, n, windowMs * 2, nonce);
  const [allowed, count, oldestScore] = r || [];
  const retryAfterSec = oldestScore
    ? Math.max(1, Math.ceil((windowMs - (now - oldestScore)) / 1000))
    : Math.ceil(windowMs / 1000);
  return { allowed: allowed === 1, count: count || 0, retryAfterSec };
}

// Bucket namespacing, mirroring rate-limit.js. Without it every limiter built
// on the default IP keyFn — auth (10/min), discovery (5/min), export (10/min),
// sendEmail (20/min) — hashed to one sorted set per IP, so five discovery
// calls ate half the login budget and the tightest max governed them all.
// The in-process limiter fixed this in #15; because rate-limit.js swaps to
// this module whenever REDIS_URL is set, the bug survived in production until
// the same namespacing landed here.
//
// Naming must agree ACROSS REPLICAS, unlike the in-process case where the
// bucket is local: two replicas that disagree on a namespace silently split
// one logical limiter into two buckets (doubling the effective cap). The
// auto-generated `rl<n>` fallback is a per-process construction counter, so
// it only agrees when every limiter is built unconditionally at module load
// in a fixed order. That holds today, but it is a silent failure mode — pass
// an explicit `name` for anything Redis-backed. autoName() warns when you
// don't.
let limiterSeq = 0;
let _warnedAnon = false;
function namespaced(name, key) {
  return `${name}|${key}`;
}

function autoName() {
  const ns = `rl${++limiterSeq}`;
  // Once per process: the message is identical every time, and one is enough
  // to prompt the fix.
  if (!_warnedAnon) {
    _warnedAnon = true;
    console.warn(
      `[rate-limit] Redis limiter built without a name (using positional "${ns}"). ` +
      'Positional names only agree across replicas while limiter construction order is ' +
      'identical; pass { name } to make the bucket explicit.'
    );
  }
  return ns;
}

function rateLimit({ max, windowMs, keyFn, message, name, redisUrl = process.env.REDIS_URL, prefix = process.env.REDIS_RATELIMIT_PREFIX || 'CreatorX:rl:' } = {}) {
  if (!redisUrl) {
    throw new Error('Redis rateLimit requires REDIS_URL (or pass redisUrl)');
  }
  const client = getClient(redisUrl);
  const getKey = keyFn || ((req) => req.ip || req.headers['x-forwarded-for'] || 'anonymous');
  const errorMsg = message || 'Too many requests, please slow down';
  const ns = name || autoName();

  return async (req, res, next) => {
    const rawKey = getKey(req);
    const key = prefix + namespaced(ns, rawKey);

    try {
      const r = await reserve(client, key, { max, windowMs });
      if (!r.allowed) {
        res.set('Retry-After', String(r.retryAfterSec));
        return res.status(429).json({
          error: errorMsg,
          code: 'RATE_LIMITED',
          retryAfter: r.retryAfterSec,
        });
      }
      next();
    } catch (e) {
      // Fail-open: don't block the user on infrastructure trouble.
      next();
    }
  };
}

/**
 * Redis counterpart of rate-limit.js's consume(): reserve `n` tickets from
 * the same sorted-set window the middleware uses, atomically via the same
 * Lua script; fail-open on Redis trouble so a cache
 * blip doesn't block real users.
 *
 * `name` must match the `name` the limiter it shadows was built with —
 * otherwise the reservation lands in a bucket nothing ever checks and a batch
 * sidesteps the cap entirely. Defaults to 'shared', same as rate-limit.js.
 */
async function consume({ key: rawKey, n = 1, max, windowMs, name, redisUrl = process.env.REDIS_URL, prefix = process.env.REDIS_RATELIMIT_PREFIX || 'CreatorX:rl:' } = {}) {
  if (!redisUrl) {
    throw new Error('Redis consume requires REDIS_URL (or pass redisUrl)');
  }
  const client = getClient(redisUrl);
  const key = prefix + namespaced(name || 'shared', rawKey);
  try {
    const r = await reserve(client, key, { max, windowMs, n });
    if (!r.allowed) {
      return { allowed: false, remaining: Math.max(0, max - r.count), retryAfterSec: r.retryAfterSec };
    }
    return { allowed: true, remaining: Math.max(0, max - r.count - n) };
  } catch (e) {
    // Fail-open, mirroring the middleware.
    return { allowed: true, remaining: max, failOpen: true };
  }
}

async function status() {
  if (!_client) return { backend: 'redis', connected: false };
  try {
    const info = await _client.info('keyspace');
    return { backend: 'redis', connected: true, info: info.split('\n').filter(l => l.includes('CreatorX')).join('\n') };
  } catch (e) {
    return { backend: 'redis', connected: false, error: e.message };
  }
}

module.exports = { rateLimit, status, consume, RESERVE_SCRIPT };
