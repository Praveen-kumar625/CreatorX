/* Author: Praveen Kumar Jayswal */
/**
 * Web fetch helper with SSRF guards — the single entry point for every
 * fetch of a user- or LLM-supplied URL (agent page scrapes, the
 * fetch-as-data-url proxy, TikTok/Instagram HTML fallbacks).
 *
 * - HTTPS only
 * - Blocks private IPs / localhost / metadata endpoints, including the
 *   decimal / hex / octal IPv4 spellings and IPv6 loopback + ULA + link-local
 * - Redirects are followed MANUALLY so every hop is re-validated. Letting
 *   the platform fetch follow them would let `https://evil.example/` 302 to
 *   `http://169.254.169.254/latest/meta-data/` and sail past the check that
 *   only ever saw the first URL.
 * - DNS is resolved through a pinned lookup: every address the hostname
 *   resolves to is validated, and the socket connects to one of those
 *   exact addresses (TLS SNI / certificate name still use the hostname).
 *   A hostile DNS record pointing at 169.254.169.254 — or a TTL-0 rebind
 *   between check and connect — therefore cannot reach a private target.
 *   When an HTTP(S) proxy is configured the proxy resolves remotely, so
 *   pinning is impossible; in that mode we still pre-validate the DNS
 *   answers ourselves before handing the URL to the proxy (a rebinding
 *   window at the proxy's resolver remains — see report).
 * - 30s timeout
 * - 10MB response cap, enforced while streaming (readBodyCapped)
 * - Returns { status, html, textSnippet, title, links } — textSnippet is the
 *   visible body text with HTML stripped + whitespace normalized (first 15KB)
 */

const dns = require('dns');
const net = require('net');
const { Agent, ProxyAgent, fetch: undiciFetch } = require('undici');
const { URL } = require('url');

const PRIVATE_HOST_RE = /^(0\.|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/;
// Max redirect hops before we give up. Matches the browser/undici default.
const MAX_REDIRECTS = 5;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

// Headers that must never cross an origin boundary on redirect. Browsers
// strip Authorization cross-origin; a manual redirect loop that replays
// opts.headers verbatim would hand a caller's Ghost/WordPress/API-key
// credential to whatever host a 302 points at. Cookie and the common
// API-key spellings get the same treatment.
const SENSITIVE_HEADERS = new Set([
  'authorization', 'cookie', 'proxy-authorization',
  'x-api-key', 'api-key', 'x-goog-api-key', 'x-auth-token',
]);

function stripSensitiveHeaders(headers) {
  const out = {};
  for (const [k, v] of Object.entries(headers || {})) {
    if (!SENSITIVE_HEADERS.has(k.toLowerCase())) out[k] = v;
  }
  return out;
}

/**
 * Normalize the non-dotted-quad IPv4 spellings the URL parser happily
 * accepts — `http://2130706433/`, `http://0x7f.1/`, `http://017700000001/`
 * all reach 127.0.0.1 but none of them match a dotted-quad regex. Returns a
 * dotted-quad string, or null when the host isn't an IPv4 literal at all.
 */
function normalizeIpv4(hostname) {
  const parts = hostname.split('.');
  if (parts.length > 4 || parts.length === 0) return null;
  const nums = [];
  for (const part of parts) {
    if (part === '') return null;
    let n;
    if (/^0[xX][0-9a-fA-F]+$/.test(part)) n = parseInt(part, 16);
    else if (/^0[0-7]+$/.test(part)) n = parseInt(part, 8);
    else if (/^\d+$/.test(part)) n = parseInt(part, 10);
    else return null; // contains letters — a real hostname, not an IP literal
    if (!Number.isFinite(n) || n < 0) return null;
    nums.push(n);
  }
  // Trailing part absorbs the remaining octets (a.b.c.d / a.b.c / a.b / a).
  const last = nums.pop();
  const maxLast = Math.pow(256, 4 - nums.length);
  if (last >= maxLast) return null;
  if (nums.some(n => n > 255)) return null;
  let value = last;
  for (let i = nums.length - 1; i >= 0; i--) {
    value += nums[i] * Math.pow(256, 4 - 1 - i);
  }
  return [
    Math.floor(value / 16777216) % 256,
    Math.floor(value / 65536) % 256,
    Math.floor(value / 256) % 256,
    value % 256,
  ].join('.');
}

function isBlockedIpv6(hostname) {
  // URL parser keeps IPv6 literals in brackets.
  if (!hostname.startsWith('[') || !hostname.endsWith(']')) return false;
  const addr = hostname.slice(1, -1).toLowerCase();
  if (addr === '::1' || addr === '::' || addr === '::0') return true;
  // NAT64 (64:ff9b::/96) and 6to4 (2002::/16) embed an IPv4 target.
  if (addr.startsWith('64:ff9b:') || addr.startsWith('2002:')) return true;
  // IPv4-compatible ::a.b.c.d / ::xxxx:xxxx (deprecated but routable).
  const compat = addr.match(/^::([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (compat) {
    const hi = parseInt(compat[1], 16), lo = parseInt(compat[2], 16);
    return PRIVATE_HOST_RE.test([hi >> 8, hi & 0xFF, lo >> 8, lo & 0xFF].join('.'));
  }
  // Unique-local (fc00::/7) and link-local (fe80::/10)
  if (/^f[cd][0-9a-f]{2}:/.test(addr)) return true;
  if (/^fe[89ab][0-9a-f]:/.test(addr)) return true;
  // IPv4-mapped. Written as `::ffff:127.0.0.1`, but the WHATWG URL parser
  // normalizes that to the hex form `::ffff:7f00:1` — handle both.
  const mappedDotted = addr.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mappedDotted) return PRIVATE_HOST_RE.test(mappedDotted[1]);
  const mappedHex = addr.match(/^::ffff:(?:0:)?([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (mappedHex) {
    const hi = parseInt(mappedHex[1], 16);
    const lo = parseInt(mappedHex[2], 16);
    const dotted = [hi >> 8, hi & 0xFF, lo >> 8, lo & 0xFF].join('.');
    return PRIVATE_HOST_RE.test(dotted);
  }
  return false;
}

/**
 * True when the hostname literally is something we refuse to talk to.
 * This is only the first gate; DNS answers are validated separately by
 * the pinned lookup at connect time (createPinnedLookup).
 */
function isBlockedHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/\.+$/, '');
  if (!host) return true;
  if (host === 'localhost' || host.endsWith('.localhost')) return true;
  if (host.endsWith('.internal') || host.endsWith('.local')) return true;
  if (isBlockedIpv6(host)) return true;
  if (PRIVATE_HOST_RE.test(host)) return true;
  const v4 = normalizeIpv4(host);
  if (v4 && isBlockedIpAddress(v4)) return true;
  if (net.isIP(host) && isBlockedIpAddress(host)) return true;
  return false;
}

function assertSafeUrl(urlString) {
  if (!/^https:\/\//i.test(urlString)) throw new Error('Only HTTPS URLs allowed');
  const u = new URL(urlString);
  if (isBlockedHost(u.hostname)) {
    throw new Error(`URL points to a blocked host range: ${u.hostname}`);
  }
  return u;
}

/**
 * True when a *resolved* IP address is in a range we refuse to connect to:
 * private, loopback, link-local (incl. cloud metadata), CGNAT, documentation
 * TEST-NETs, benchmarking, multicast and reserved space, plus the IPv6
 * equivalents and IPv4-mapped/embedded forms. This is the check DNS answers
 * go through; isBlockedHost above only sees the literal hostname.
 */
function isBlockedIpAddress(ip) {
  const addr = String(ip || '').trim().toLowerCase();
  if (net.isIPv4(addr)) {
    const [a, b, c] = addr.split('.').map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64/10
    if (a === 192 && b === 0 && c === 0) return true; // 192.0.0/24 special-purpose
    // Deliberately NOT blocked: 198.18/15 (benchmarking) and the TEST-NET
    // documentation ranges. They are never assigned to internal hosts, and
    // 198.18/15 is the fake-IP range used by common proxy DNS setups —
    // blocking it breaks every fetch in those environments for no gain.
    if (a >= 224) return true; // multicast + reserved + broadcast
    return false;
  }
  if (net.isIPv6(addr)) {
    if (addr === '::' || addr === '::1') return true;
    // IPv4-mapped / compatible, dotted or hex form.
    const mapped = addr.match(/^::(?:ffff:)?(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isBlockedIpAddress(mapped[1]);
    const mappedHex = addr.match(/^::ffff:(?:0:)?([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (mappedHex) {
      const hi = parseInt(mappedHex[1], 16);
      const lo = parseInt(mappedHex[2], 16);
      return isBlockedIpAddress([hi >> 8, hi & 0xFF, lo >> 8, lo & 0xFF].join('.'));
    }
    if (addr.startsWith('64:ff9b:')) return true; // NAT64 embeds an IPv4 target
    if (addr.startsWith('2002:')) return true; // 6to4 embeds an IPv4 target
    if (/^f[cd]/.test(addr)) return true; // unique-local fc00::/7
    if (/^fe[89ab]/.test(addr)) return true; // link-local fe80::/10
    if (addr.startsWith('ff')) return true; // multicast ff00::/8
    if (addr.startsWith('2001:db8:') || addr === '2001:db8::') return true; // documentation
    if (addr.startsWith('100::') || addr.startsWith('100:0:0:0:')) return true; // discard-only 100::/64
    return false;
  }
  return true; // not an IP at all — refuse rather than guess
}

/**
 * Build a dns.lookup-compatible function that validates every resolved
 * address and only ever hands validated addresses to the socket layer.
 * That is what makes the check and the connect atomic (resolve-then-pin):
 * there is no second, unchecked resolution for a rebinding record to win.
 * A single private address in a mixed answer poisons the whole lookup,
 * because the connector is free to pick any of them.
 */
function createPinnedLookup({ lookupImpl } = {}) {
  const resolve = lookupImpl || ((hostname, opts, cb) => dns.lookup(hostname, { ...opts, all: true }, cb));
  return function pinnedLookup(hostname, options, callback) {
    if (typeof options === 'function') { callback = options; options = {}; }
    const host = String(hostname || '').replace(/^\[|\]$/g, '');
    const finish = (addresses) => {
      if (!addresses || addresses.length === 0) {
        return callback(Object.assign(new Error(`DNS lookup returned no addresses for ${host}`), { code: 'ENOTFOUND' }));
      }
      const blocked = addresses.find(a => isBlockedIpAddress(a.address));
      if (blocked) {
        return callback(new Error(`URL host ${host} resolves to a blocked address range: ${blocked.address}`));
      }
      if (options && options.all) return callback(null, addresses);
      return callback(null, addresses[0].address, addresses[0].family);
    };
    if (net.isIP(host)) {
      return finish([{ address: host, family: net.isIPv6(host) ? 6 : 4 }]);
    }
    resolve(host, { all: true }, (err, addresses) => {
      if (err) return callback(err);
      // Tolerate resolvers that answer in the single-address shape.
      const list = Array.isArray(addresses)
        ? addresses
        : [{ address: addresses, family: net.isIPv6(addresses) ? 6 : 4 }];
      finish(list);
    });
  };
}

// One shared dispatcher: undici pools connections per origin, and the
// pinned lookup runs on every new connection, redirect hops included.
let pinnedAgent = null;
function getPinnedAgent() {
  if (!pinnedAgent) {
    pinnedAgent = new Agent({ connect: { lookup: createPinnedLookup() } });
  }
  return pinnedAgent;
}

let proxyAgent = null;
let proxyAgentUrl = null;
function getProxyAgent(proxyUrl) {
  if (!proxyAgent || proxyAgentUrl !== proxyUrl) {
    proxyAgent = new ProxyAgent(proxyUrl);
    proxyAgentUrl = proxyUrl;
  }
  return proxyAgent;
}

/** Validate a hostname's DNS answers without connecting (SMTP pinning). */
async function resolvePublicAddresses(hostname, { lookupImpl } = {}) {
  const lookup = createPinnedLookup({ lookupImpl });
  return new Promise((resolve, reject) => {
    lookup(hostname, { all: true }, (err, addresses) => (err ? reject(err) : resolve(addresses)));
  });
}

function stripHtml(html) {
  if (!html) return '';
  // Remove script/style blocks entirely (including content)
  let text = html.replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
  // Replace block-level tags with newlines
  text = text.replace(/<\/(p|div|h[1-6]|li|tr|section|article|header|footer|aside|main)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n');
  // Strip remaining tags
  text = text.replace(/<[^>]+>/g, ' ');
  // Decode common HTML entities
  text = text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
  // Collapse whitespace
  return text.replace(/[ \t]+/g, ' ').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function extractTitle(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? stripHtml(m[1]).slice(0, 200) : null;
}

function extractLinks(html, baseUrl, limit = 50) {
  const links = [];
  const re = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  let count = 0;
  while ((m = re.exec(html)) !== null && count < limit) {
    try {
      const href = new URL(m[1], baseUrl).href;
      if (!/^https?:/.test(href)) continue;
      const text = stripHtml(m[2]).slice(0, 120);
      links.push({ href, text });
      count++;
    } catch { /* skip bad URLs */ }
  }
  return links;
}

const DEFAULT_UA = 'CreatorX-Agent/1.0 (+https://CreatorXes.com)';

/**
 * Low-level guarded fetch. Returns the raw Response plus the URL we actually
 * ended up on, having validated every redirect hop. Callers that need bytes
 * rather than parsed HTML (image proxying, JSON APIs) use this directly.
 *
 * @param {string} url
 * @param {Object} [opts]
 * @param {Object} [opts.headers]
 * @param {number} [opts.timeoutMs=30000]
 * @param {number} [opts.maxRedirects=5]
 * @param {AbortSignal} [opts.signal] — caller-owned abort, honoured alongside the timeout
 * @param {Function} [opts.fetchImpl] — injectable for tests
 * @param {Function} [opts.lookupImpl] — injectable DNS resolver for tests
 * @param {*} [opts.body] — request body; redirects are refused when set
 * @returns {Promise<{ response: Response, finalUrl: string, redirects: string[] }>}
 */
async function safeFetchRaw(url, opts = {}) {
  const timeoutMs = opts.timeoutMs || 30000;
  const maxRedirects = opts.maxRedirects ?? MAX_REDIRECTS;
  // Production path: undici with the pinned-lookup dispatcher, so the
  // socket can only land on a validated public address. Tests inject
  // fetchImpl; when they also inject lookupImpl we run the same DNS
  // validation up front so rebinding is exercised without a network.
  const proxyUrl = process.env.HTTPS_PROXY || process.env.HTTP_PROXY
    || process.env.https_proxy || process.env.http_proxy;
  const doFetch = opts.fetchImpl || ((u, init) => undiciFetch(u, {
    ...init,
    dispatcher: proxyUrl ? getProxyAgent(proxyUrl) : getPinnedAgent(),
  }));

  let current = String(url);
  assertSafeUrl(current);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  if (opts.signal) opts.signal.addEventListener('abort', onAbort, { once: true });

  const redirects = [];
  let hopHeaders = { ...(opts.headers || {}) };
  let currentOrigin = new URL(current).origin;
  try {
    for (let hop = 0; ; hop++) {
      if ((opts.fetchImpl && opts.lookupImpl) || (!opts.fetchImpl && proxyUrl)) {
        await resolvePublicAddresses(new URL(current).hostname, { lookupImpl: opts.lookupImpl });
      }
      const response = await doFetch(current, {
        method: opts.method || 'GET',
        body: opts.body,
        signal: controller.signal,
        // The whole point: never let the HTTP client follow a redirect for
        // us, because that hop would skip assertSafeUrl.
        redirect: 'manual',
        headers: {
          'User-Agent': DEFAULT_UA,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          ...hopHeaders,
        },
      });

      const location = REDIRECT_STATUSES.has(response.status)
        ? response.headers.get('location')
        : null;
      if (!location) return { response, finalUrl: current, redirects };

      // Drain/cancel the redirect body so the connection is not held open
      // by an unread stream (and a hostile hop can't drip-feed forever).
      try { await response.body?.cancel(); } catch { /* already closed */ }

      if (hop >= maxRedirects) throw new Error(`Too many redirects (>${maxRedirects})`);
      // A redirect must never downgrade a credentialed POST into a replay:
      // 301/302/303 rewrite to GET in browsers, but silently re-sending a
      // body (BYOK keys, Ghost/WordPress credentials) to a new origin is
      // exactly what redirect:'error' callers were guarding against.
      if (opts.body && REDIRECT_STATUSES.has(response.status)) {
        throw new Error(`Refusing to follow redirect (${response.status}) for a request with a body`);
      }
      let next;
      try { next = new URL(location, current).href; }
      catch { throw new Error('Redirect to a malformed URL'); }
      // Re-validate the hop. A 302 to http://169.254.169.254/ dies here,
      // and the pinned lookup re-validates its DNS at connect time.
      assertSafeUrl(next);
      // Cross-origin hop: credentials stay with the origin they were
      // minted for (see SENSITIVE_HEADERS). Same-origin keeps them.
      const nextOrigin = new URL(next).origin;
      if (nextOrigin !== currentOrigin) hopHeaders = stripSensitiveHeaders(hopHeaders);
      currentOrigin = nextOrigin;
      redirects.push(next);
      current = next;
    }
  } finally {
    clearTimeout(timer);
    if (opts.signal) opts.signal.removeEventListener('abort', onAbort);
  }
}

/**
 * Read a response body with a hard byte cap enforced *while streaming*.
 * The old pattern (`await res.text()` then compare lengths) buffered the
 * entire body first, so a chunked/gzip-bomb response could exhaust memory
 * long before the cap was checked. Counts decoded bytes, cancels the
 * reader on overflow, and rejects as soon as the cap is crossed.
 *
 * @returns {Promise<Buffer>}
 */
async function readBodyCapped(response, maxBytes) {
  const declared = parseInt(response.headers?.get?.('content-length') || '0', 10);
  if (declared > maxBytes) {
    try { await response.body?.cancel(); } catch { /* ignore */ }
    throw new Error(`Content too large (${declared} > ${maxBytes})`);
  }
  const reader = response.body?.getReader?.();
  if (!reader) {
    // Mock/minimal responses without a stream: fall back to arrayBuffer,
    // still enforcing the cap on what came back.
    const buf = Buffer.from(await response.arrayBuffer());
    if (buf.length > maxBytes) throw new Error(`Content too large (${buf.length} > ${maxBytes})`);
    return buf;
  }
  const chunks = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        try { await reader.cancel(); } catch { /* ignore */ }
        throw new Error(`Content too large (>${maxBytes} bytes)`);
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    try { reader.releaseLock(); } catch { /* ignore */ }
  }
  return Buffer.concat(chunks, total);
}

/**
 * Fetch a URL safely and return structured payload.
 *
 * @param {string} url
 * @param {Object} [opts]
 * @param {number} [opts.maxBytes=10485760]  — cap on response size
 * @param {number} [opts.timeoutMs=30000]
 * @param {boolean} [opts.extractLinks=true]
 */
async function safeFetch(url, opts = {}) {
  const maxBytes = opts.maxBytes || 10 * 1024 * 1024;
  // The timeout must cover body streaming too, not just the headers:
  // safeFetchRaw's own timer stops once the final response arrives.
  const timeoutSignal = AbortSignal.timeout(opts.timeoutMs || 30000);
  const signal = opts.signal ? AbortSignal.any([opts.signal, timeoutSignal]) : timeoutSignal;

  const { response: r, finalUrl } = await safeFetchRaw(url, { ...opts, signal });
  const contentType = r.headers.get('content-type') || 'text/html';
  const bodyBuffer = await readBodyCapped(r, maxBytes);
  const body = bodyBuffer.toString('utf8');

  const isHtml = /html|xml/.test(contentType);
  const textSnippet = isHtml ? stripHtml(body).slice(0, 15000) : body.slice(0, 15000);
  const title = isHtml ? extractTitle(body) : null;
  // Relative hrefs resolve against the URL we actually landed on, not the
  // one we asked for.
  const links = isHtml && opts.extractLinks !== false ? extractLinks(body, finalUrl) : [];

  return {
    ok: r.ok,
    status: r.status,
    url: finalUrl,
    requested_url: url,
    content_type: contentType,
    html: body.slice(0, maxBytes),
    text: textSnippet,
    title,
    links,
    byte_size: bodyBuffer.length,
  };
}

module.exports = {
  safeFetch, safeFetchRaw, stripHtml, extractTitle, extractLinks,
  assertSafeUrl, isBlockedHost, normalizeIpv4,
  isBlockedIpAddress, createPinnedLookup, resolvePublicAddresses, readBodyCapped,
  stripSensitiveHeaders,
};
