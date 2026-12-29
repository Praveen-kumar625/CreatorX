/* Author: Praveen Kumar Jayswal */
/**
 * Proxy-aware fetch wrapper
 * Uses system proxy (HTTP_PROXY/HTTPS_PROXY) if configured
 * Falls back to global fetch if no proxy
 */

const { ProxyAgent, fetch: undiciFetch } = require('undici');

const PROXY_URL = process.env.HTTPS_PROXY || process.env.HTTP_PROXY || process.env.https_proxy || process.env.http_proxy;

let proxyAgent = null;
if (PROXY_URL) {
  try {
    proxyAgent = new ProxyAgent(PROXY_URL);
    // Never log the raw URL: proxy URLs commonly embed credentials.
    let proxyHost = 'configured';
    try { proxyHost = new URL(PROXY_URL).host; } catch { /* keep generic */ }
    console.log(`[proxy-fetch] Using proxy: ${proxyHost}`);
  } catch (e) {
    console.warn(`[proxy-fetch] Failed to create proxy agent: ${e.message}`);
  }
}

async function proxyFetch(url, options = {}) {
  // A hung provider must never strand a plan/run forever.
  const signal = options.signal || AbortSignal.timeout(120000);
  if (proxyAgent) {
    return undiciFetch(url, { ...options, signal, dispatcher: proxyAgent });
  }
  return fetch(url, { ...options, signal });
}

module.exports = proxyFetch;
