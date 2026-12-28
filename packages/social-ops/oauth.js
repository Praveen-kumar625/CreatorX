/* Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. */
'use strict';

const crypto = require('crypto');
const { resolvePlatformId } = require('./capabilities');
const { readJson, resolveDeps } = require('./result');

const IG_GRAPH = 'https://graph.facebook.com/v26.0';
const ERROR_NAMES = new Set(['Error', 'TypeError', 'AbortError', 'RangeError', 'SyntaxError', 'TimeoutError']);

const PROVIDERS = Object.freeze({
  x: {
    id: 'x',
    authUrl: 'https://twitter.com/i/oauth2/authorize',
    tokenUrl: 'https://api.twitter.com/2/oauth2/token',
    userInfoUrl: 'https://api.twitter.com/2/users/me',
    defaultScope: 'tweet.read tweet.write users.read offline.access media.write',
    usesPKCE: true,
    clientIdParam: 'client_id',
    tokenAuth: 'basic',
    endpointsVerified: true,
  },
  instagram: {
    id: 'instagram',
    authUrl: 'https://www.facebook.com/v26.0/dialog/oauth',
    tokenUrl: `${IG_GRAPH}/oauth/access_token`,
    defaultScope: 'instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement,instagram_manage_insights,business_management',
    usesPKCE: false,
    clientIdParam: 'client_id',
    tokenAuth: 'body',
    endpointsVerified: true,
  },
  youtube: {
    id: 'youtube',
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    defaultScope: 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly',
    usesPKCE: true,
    clientIdParam: 'client_id',
    tokenAuth: 'body',
    extraAuthParams: { access_type: 'offline', prompt: 'consent' },
    endpointsVerified: true,
  },
  tiktok: {
    id: 'tiktok',
    authUrl: 'https://www.tiktok.com/v2/auth/authorize/',
    tokenUrl: 'https://open.tiktokapis.com/v2/oauth/token/',
    defaultScope: 'user.info.basic,video.publish,video.list',
    usesPKCE: true,
    clientIdParam: 'client_key',
    tokenAuth: 'body',
    endpointsVerified: true,
  },
  reddit: {
    id: 'reddit',
    authUrl: 'https://www.reddit.com/api/v1/authorize',
    tokenUrl: 'https://www.reddit.com/api/v1/access_token',
    userInfoUrl: 'https://oauth.reddit.com/api/v1/me',
    defaultScope: 'identity submit read',
    usesPKCE: false,
    clientIdParam: 'client_id',
    tokenAuth: 'basic',
    extraAuthParams: { duration: 'permanent' },
    requiresUserAgent: true,
    endpointsVerified: true,
  },
  douyin: {
    id: 'douyin',
    authUrl: 'https://open.douyin.com/platform/oauth/connect/',
    tokenUrl: 'https://open.douyin.com/oauth/access_token/',
    refreshUrl: 'https://open.douyin.com/oauth/refresh_token/',
    userInfoUrl: null,
    defaultScope: 'user_info,video.create,video.data',
    usesPKCE: false,
    clientIdParam: 'client_key',
    tokenAuth: 'body',
    // Douyin wraps the payload: { data: { access_token, open_id, ... }, message }
    tokenEnvelope: 'data',
    endpointsVerified: false,
  },
  kuaishou: {
    id: 'kuaishou',
    authUrl: 'https://open.kuaishou.com/oauth2/connect',
    tokenUrl: 'https://open.kuaishou.com/oauth2/access_token',
    refreshUrl: 'https://open.kuaishou.com/oauth2/refresh_token',
    userInfoUrl: null,
    defaultScope: 'user_info,user_video_publish,user_video_info',
    usesPKCE: false,
    clientIdParam: 'app_id',
    clientSecretParam: 'app_secret',
    tokenAuth: 'body',
    endpointsVerified: false,
  },
  bilibili: {
    id: 'bilibili',
    authUrl: 'https://account.bilibili.com/pc/account-pc/auth/oauth',
    tokenUrl: 'https://api.bilibili.com/x/account-oauth2/v1/token',
    refreshUrl: 'https://api.bilibili.com/x/account-oauth2/v1/refresh_token',
    userInfoUrl: null,
    defaultScope: 'ARC_BASE,USER_INFO',
    usesPKCE: false,
    clientIdParam: 'client_id',
    redirectParam: 'gourl',
    tokenAuth: 'body',
    tokenEnvelope: 'data',
    endpointsVerified: false,
  },
});

function getProvider(name) {
  const id = resolvePlatformId(name) || String(name || '').toLowerCase();
  return PROVIDERS[id] || null;
}

function buildAuthorizeUrl(providerName, { clientId, redirectUri, state, scope } = {}) {
  const p = getProvider(providerName);
  if (!p) throw new Error(`Unknown OAuth provider: ${providerName}`);
  if (!clientId) throw new Error(`${providerName}: clientId is required`);
  const u = new URL(p.authUrl);
  u.searchParams.set('response_type', 'code');
  u.searchParams.set(p.clientIdParam, clientId);
  if (redirectUri) u.searchParams.set(p.redirectParam || 'redirect_uri', redirectUri);
  u.searchParams.set('scope', scope || p.defaultScope);
  if (state) u.searchParams.set('state', state);
  if (p.extraAuthParams) {
    for (const [k, v] of Object.entries(p.extraAuthParams)) u.searchParams.set(k, v);
  }
  let codeVerifier = null;
  if (p.usesPKCE) {
    codeVerifier = crypto.randomBytes(32).toString('base64url');
    const challenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
    u.searchParams.set('code_challenge', challenge);
    u.searchParams.set('code_challenge_method', 'S256');
  }
  return { url: u.toString(), codeVerifier };
}

async function postToken(p, body, { clientId, clientSecret }, deps) {
  const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
  if (p.requiresUserAgent) headers['User-Agent'] = deps.userAgent;
  if (p.tokenAuth === 'basic') {
    headers.Authorization = `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`;
  } else {
    body.set(p.clientSecretParam || 'client_secret', clientSecret);
  }
  const res = await deps.fetch(p.tokenUrl, { method: 'POST', headers, body: body.toString() });
  const raw = await readJson(res);
  if (!res.ok) {
    throw new Error(`${p.id} token exchange failed (${res.status}): ${raw ? JSON.stringify(raw).slice(0, 300) : ''}`);
  }
  const data = (p.tokenEnvelope && raw && raw[p.tokenEnvelope]) || raw || {};
  return { data, raw };
}

function identityIssue(reason, extra = {}) {
  return {
    reason,
    httpStatus: null,
    graphError: null,
    pageCount: null,
    morePages: null,
    errorName: null,
    ...extra,
  };
}

function sanitizeGraphMessage(rawMessage, secrets = []) {
  if (typeof rawMessage !== 'string') return { message: null, withheld: false };
  if (rawMessage.length === 0) return { message: null, withheld: false };
  // Judge length and control characters before trimming.
  if (rawMessage.length > 300 || /[\r\n\t]/.test(rawMessage)) {
    return { message: null, withheld: true };
  }
  const trimmed = rawMessage.trim();
  if (!trimmed) return { message: null, withheld: true };
  for (const s of secrets) {
    if (s && trimmed.includes(s)) return { message: null, withheld: true };
  }
  // Withhold URLs, bearer/token-like long runs, key=value pairs, or emails.
  if (
    /https?:\/\//i.test(trimmed) ||
    /\bBearer\b/i.test(trimmed) ||
    /[A-Za-z0-9_-]{32,}/.test(trimmed) ||
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/.test(trimmed) ||
    /[A-Za-z0-9_]+=[^\s]+/.test(trimmed)
  ) {
    return { message: null, withheld: true };
  }
  return { message: trimmed, withheld: false };
}

function parseGraphError(body, secrets) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const err = body.error;
  if (!err || typeof err !== 'object' || Array.isArray(err)) return null;
  const code = Number.isInteger(err.code) ? err.code : null;
  const subcode = Number.isInteger(err.error_subcode) ? err.error_subcode : null;
  const type = typeof err.type === 'string' && /^[A-Z][A-Za-z0-9]*Exception$/.test(err.type) ? err.type : null;
  // Require at least a numeric code or an Exception type; generic message-only bodies are not Graph errors.
  if (code === null && type === null) return null;
  const { message, withheld } = sanitizeGraphMessage(err.message, secrets);
  return { code, subcode, type, message, messageWithheld: withheld };
}

async function resolveInstagramIdentity(result, { clientId, clientSecret, code }, deps) {
  const secrets = [result.accessToken, clientId, clientSecret, code];
  try {
    // Exchange short-lived token for long-lived user token.
    const longUrl = `${IG_GRAPH}/oauth/access_token?grant_type=fb_exchange_token&client_id=${encodeURIComponent(clientId)}&client_secret=${encodeURIComponent(clientSecret)}&fb_exchange_token=${encodeURIComponent(result.accessToken)}`;
    const longRes = await deps.fetch(longUrl);
    if (longRes.ok) {
      const longData = await readJson(longRes);
      if (longData && longData.access_token) {
        result.accessToken = longData.access_token;
        if (longData.expires_in != null) result.expiresIn = Number(longData.expires_in);
        secrets.push(longData.access_token);
      }
    }

    const pagesRes = await deps.fetch(`${IG_GRAPH}/me/accounts?fields=id,name,access_token,instagram_business_account&access_token=${encodeURIComponent(result.accessToken)}`);
    const status = Number.isInteger(pagesRes.status) && pagesRes.status >= 100 && pagesRes.status <= 599 ? pagesRes.status : null;
    const body = await readJson(pagesRes);

    if (!pagesRes.ok) {
      const ge = parseGraphError(body, secrets);
      result.identityIssue = ge
        ? identityIssue('pages_request_failed', { httpStatus: status, graphError: ge })
        : identityIssue('invalid_pages_response', { httpStatus: status });
      return;
    }

    if (!body || typeof body !== 'object' || Array.isArray(body) || !Array.isArray(body.data)) {
      result.identityIssue = identityIssue('invalid_pages_response', { httpStatus: status });
      return;
    }

    const pages = body.data.filter((p) => p && typeof p === 'object' && !Array.isArray(p));
    if (body.data.length > 0 && pages.length === 0) {
      result.identityIssue = identityIssue('invalid_pages_response', { httpStatus: status });
      return;
    }

    const morePages = Boolean(body.paging && typeof body.paging.next === 'string' && body.paging.next);
    if (pages.length === 0) {
      result.identityIssue = identityIssue('no_pages', { httpStatus: status, pageCount: 0, morePages });
      return;
    }

    const linked = pages.find((p) => p.instagram_business_account && p.instagram_business_account.id);
    if (!linked) {
      result.identityIssue = identityIssue('no_linked_instagram', { httpStatus: status, pageCount: pages.length, morePages });
      return;
    }

    const igId = linked.instagram_business_account.id;
    result.account.id = igId;
    if (linked.access_token) result.accessToken = linked.access_token;

    const igRes = await deps.fetch(`${IG_GRAPH}/${encodeURIComponent(igId)}?fields=username&access_token=${encodeURIComponent(result.accessToken)}`);
    if (igRes.ok) {
      const igData = await readJson(igRes);
      if (igData && igData.username) result.account.name = `@${igData.username}`;
    }
  } catch (err) {
    if (!result.account.id) {
      result.identityIssue = identityIssue('lookup_failed', {
        errorName: err && typeof err.name === 'string' && ERROR_NAMES.has(err.name) ? err.name : 'Error',
      });
    }
  }
}

async function resolveIdentity(p, result, opts, deps) {
  try {
    if (p.id === 'instagram') {
      await resolveInstagramIdentity(result, opts, deps);
      return;
    }
    if (!p.userInfoUrl) return;
    const headers = { Authorization: `Bearer ${result.accessToken}` };
    if (p.requiresUserAgent) headers['User-Agent'] = deps.userAgent;
    const res = await deps.fetch(p.userInfoUrl, { headers });
    if (!res.ok) return;
    const j = await readJson(res);
    if (!j) return;
    if (p.id === 'x' && j.data) {
      result.account.id = j.data.id || null;
      result.account.name = j.data.username ? `@${j.data.username}` : null;
    } else if (p.id === 'reddit') {
      result.account.id = j.id || null;
      result.account.name = j.name ? `u/${j.name}` : null;
    }
  } catch {
    /* identity is best-effort for non-Instagram providers */
  }
}

async function exchangeCode(providerName, { clientId, clientSecret, code, redirectUri, codeVerifier } = {}, depsIn) {
  const p = getProvider(providerName);
  if (!p) throw new Error(`Unknown OAuth provider: ${providerName}`);
  if (!clientId || !clientSecret || !code) throw new Error(`${providerName}: clientId, clientSecret, and code are required`);
  const deps = resolveDeps(depsIn);

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    [p.clientIdParam]: clientId,
  });
  if (redirectUri) body.set('redirect_uri', redirectUri);
  if (p.usesPKCE && codeVerifier) body.set('code_verifier', codeVerifier);

  const { data } = await postToken(p, body, { clientId, clientSecret }, deps);

  const result = {
    provider: p.id,
    accessToken: data.access_token,
    refreshToken: data.refresh_token || null,
    expiresIn: data.expires_in != null ? Number(data.expires_in) : null,
    // TikTok / Douyin report the refresh token's own lifetime (TikTok: 180 days).
    refreshExpiresIn: data.refresh_expires_in != null ? Number(data.refresh_expires_in) : null,
    scope: data.scope || p.defaultScope,
    tokenType: data.token_type || 'Bearer',
    account: { id: null, name: null },
    metadata: {},
  };

  if (data.open_id) {
    result.account.id = data.open_id;
    result.metadata.openId = data.open_id;
    if (data.union_id) result.metadata.unionId = data.union_id;
  }
  if (data.mid) {
    result.account.id = String(data.mid);
    result.metadata.mid = String(data.mid);
  }

  await resolveIdentity(p, result, { clientId, clientSecret, code }, deps);
  return result;
}

/**
 * Refresh an access token. Returns the same shape as exchangeCode minus
 * identity. Providers that rotate refresh tokens (X, TikTok, Douyin) return the
 * new one; the host must store it or the next refresh fails.
 */
async function refreshAccessToken(providerName, { clientId, clientSecret, refreshToken } = {}, depsIn) {
  const p = getProvider(providerName);
  if (!p) throw new Error(`Unknown OAuth provider: ${providerName}`);
  if (!refreshToken) throw new Error(`${providerName}: refreshToken is required`);
  if (!clientId || !clientSecret) throw new Error(`${providerName}: clientId and clientSecret are required`);
  const deps = resolveDeps(depsIn);

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    [p.clientIdParam]: clientId,
  });
  const target = { ...p, tokenUrl: p.refreshUrl || p.tokenUrl };
  const { data } = await postToken(target, body, { clientId, clientSecret }, deps);
  return {
    provider: p.id,
    accessToken: data.access_token,
    refreshToken: data.refresh_token || refreshToken,
    expiresIn: data.expires_in != null ? Number(data.expires_in) : null,
    refreshExpiresIn: data.refresh_expires_in != null ? Number(data.refresh_expires_in) : null,
    scope: data.scope || p.defaultScope,
    tokenType: data.token_type || 'Bearer',
  };
}

module.exports = { PROVIDERS, getProvider, buildAuthorizeUrl, exchangeCode, refreshAccessToken };
