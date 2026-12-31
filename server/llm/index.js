/* Author: Praveen Kumar Jayswal */
/**
 * LLM provider abstraction.
 *
 * A thin layer over Anthropic + OpenAI HTTP APIs so every agent can say
 * `llm.complete(...)` without coupling to a specific provider. Supports:
 *
 *   - Provider routing: pick by name or let ROUTER choose by capability
 *   - Token + cost metering per call
 *   - Response caching (keyed on provider:model:prompt) for idempotent use
 *   - Tool use / function calling (Anthropic + OpenAI both supported)
 *   - Retry with exponential backoff on 429/5xx
 *
 * Metering contract: a cache hit is FREE. It reports `usdCents: 0` and is kept
 * out of the billed counters, because no request was made and no provider
 * charged us. Its token counts and `cachedUsdCents` (the spend avoided) survive
 * for visibility, and `stats.cached` accumulates the same volume so the
 * persisted ledger in `agent_runs` stays reconcilable against getStats(). Only
 * calls with `temperature` 0 or absent are cacheable at all — see complete().
 *
 * NOT supported: streaming. Every provider call is a single fetch + json().
 * (This header claimed "Streaming via async iterator" for a long time; it was
 * never implemented, and Conductor's plan-progress SSE had to fall back to
 * coarse server-side phases because of it.)
 *
 * Environment (server-side fallback only; a user's BYOK key always wins):
 *   ANTHROPIC_API_KEY / OPENAI_API_KEY / GOOGLE_AI_API_KEY /
 *   OPENROUTER_API_KEY / GROQ_API_KEY / DEEPSEEK_API_KEY /
 *   OLLAMA_API_KEY / NEBIUS_API_KEY (Nebius Token Factory)
 *   LLM_DEFAULT_PROVIDER — any provider id below (default: auto-detect
 *     in BYOK_PROVIDERS order); <PROVIDER>_MODEL overrides its model,
 *     e.g. NEBIUS_MODEL.
 *   LLM_CACHE_TTL_MS   — prompt cache TTL (default 10 min)
 */

const { AsyncLocalStorage } = require('async_hooks');
const fetch = require('../proxy-fetch');
const { defaultCache } = require('../cache');

const CACHE_TTL = parseInt(process.env.LLM_CACHE_TTL_MS) || 10 * 60 * 1000;

// BYOK: a user's own provider key arrives per request (headers), lives only
// in this AsyncLocalStorage context for that request, and is never stored,
// logged, cached, or returned. Fixed provider endpoints only (no arbitrary
// base URLs) so a key can never be redirected to a third-party host.
const byokContext = new AsyncLocalStorage();
const BYOK_PROVIDERS = {
  anthropic: { label: 'Anthropic Claude', env: 'ANTHROPIC_API_KEY', defaultModel: 'claude-sonnet-4-5', kind: 'anthropic' },
  openai: { label: 'OpenAI', env: 'OPENAI_API_KEY', defaultModel: 'gpt-4o', kind: 'openai', endpoint: 'https://api.openai.com/v1/chat/completions' },
  google: { label: 'Google Gemini', env: 'GOOGLE_AI_API_KEY', defaultModel: 'gemini-2.5-flash', kind: 'google' },
  openrouter: { label: 'OpenRouter', env: 'OPENROUTER_API_KEY', defaultModel: 'openai/gpt-4o-mini', kind: 'openai', endpoint: 'https://openrouter.ai/api/v1/chat/completions' },
  groq: { label: 'Groq', env: 'GROQ_API_KEY', defaultModel: 'llama-3.3-70b-versatile', kind: 'openai', endpoint: 'https://api.groq.com/openai/v1/chat/completions' },
  deepseek: { label: 'DeepSeek', env: 'DEEPSEEK_API_KEY', defaultModel: 'deepseek-chat', kind: 'openai', endpoint: 'https://api.deepseek.com/chat/completions' },
  ollama: { label: 'Ollama Cloud', env: 'OLLAMA_API_KEY', defaultModel: 'gpt-oss:120b', kind: 'openai', endpoint: 'https://ollama.com/v1/chat/completions' },
  // Nebius Token Factory — OpenAI-compatible API per official docs
  // (docs.tokenfactory.nebius.com/api-reference/introduction): base URL
  // https://api.tokenfactory.nebius.com/v1/ with Bearer auth, model IDs in
  // org/model form. Fixed endpoint: a user-supplied base URL is never
  // honoured for this provider, so the key cannot be redirected.
  nebius: { label: 'Nebius Token Factory', env: 'NEBIUS_API_KEY', defaultModel: 'meta-llama/Meta-Llama-3.1-70B-Instruct', kind: 'openai', endpoint: 'https://api.tokenfactory.nebius.com/v1/chat/completions' },
  azure: { label: 'Azure OpenAI', env: 'AZURE_OPENAI_API_KEY', defaultModel: 'gpt-4o', kind: 'azure', needsBaseUrl: true },
  custom: { label: 'Custom OpenAI-compatible', env: 'CUSTOM_LLM_API_KEY', defaultModel: 'gpt-4o-mini', kind: 'openai', needsBaseUrl: true },
};
function parseByokHeaders(headers = {}) {
  const provider = String(headers['x-llm-provider'] || '').trim().toLowerCase();
  const apiKey = String(headers['x-llm-api-key'] || '').trim();
  const model = String(headers['x-llm-model'] || '').trim();
  const baseUrl = String(headers['x-llm-base-url'] || '').trim();
  if (!provider && !apiKey && !model && !baseUrl) return null;
  if (!BYOK_PROVIDERS[provider]) throw Object.assign(new Error('Choose a supported AI provider in Connections.'), { status: 400, code: 'BYOK_PROVIDER_INVALID' });
  if (!apiKey || apiKey.length < 8 || apiKey.length > 512 || /\s/.test(apiKey)) throw Object.assign(new Error('Enter a valid API key in Connections.'), { status: 400, code: 'BYOK_KEY_INVALID' });
  if (model && (model.length > 160 || /[\s\u0000-\u001f]/.test(model))) throw Object.assign(new Error('Enter a valid model name in Connections.'), { status: 400, code: 'BYOK_MODEL_INVALID' });
  let safeBaseUrl = '';
  if (BYOK_PROVIDERS[provider].needsBaseUrl) {
    if (!baseUrl) throw Object.assign(new Error('Enter the provider base URL in Connections.'), { status: 400, code: 'BYOK_BASE_URL_REQUIRED' });
    try {
      const { assertSafeUrl } = require('../web/web-fetch');
      const u = assertSafeUrl(baseUrl);
      if (u.username || u.password) throw new Error('credentials in URL');
      if (provider === 'azure' && !/\.openai\.azure\.com$/i.test(u.hostname)) throw new Error('azure host');
      safeBaseUrl = u.href.replace(/\/+$/, '');
    } catch { throw Object.assign(new Error(provider === 'azure' ? 'Enter your https://<resource>.openai.azure.com URL.' : 'Enter a public HTTPS base URL (local/private addresses are not allowed).'), { status: 400, code: 'BYOK_BASE_URL_INVALID' }); }
  }
  return { provider, apiKey, model: model || BYOK_PROVIDERS[provider].defaultModel, baseUrl: safeBaseUrl };
}
function runWithByok(config, fn) { return config ? byokContext.run(config, fn) : fn(); }

// Tenant scope for the response cache. Prompts routinely embed workspace-
// private data (creator emails, campaign briefs), so a cache keyed only on
// the prompt lets one workspace probe/serve another's cached answer — and
// a hit is free, so it also dodges usage metering. The workspace middleware
// sets this per request (index.js); background callers that know their
// workspace pass `workspaceId` to complete() or wrap in runWithTenant().
// No scope = no caching: fail closed rather than share across tenants.
const tenantContext = new AsyncLocalStorage();
function runWithTenant(workspaceId, fn) {
  return workspaceId ? tenantContext.run(String(workspaceId), fn) : fn();
}
function currentTenant() { return tenantContext.getStore() || null; }
function currentByok() { return byokContext.getStore() || null; }
function envProvider() {
  const preferred = String(process.env.LLM_DEFAULT_PROVIDER || '').trim().toLowerCase();
  if (preferred && BYOK_PROVIDERS[preferred]) return preferred;
  return Object.keys(BYOK_PROVIDERS).find(p => process.env[BYOK_PROVIDERS[p].env]) || null;
}
function keyFor(provider) {
  const byok = currentByok();
  if (byok && byok.provider === provider) return byok.apiKey;
  const meta = BYOK_PROVIDERS[provider];
  return meta ? process.env[meta.env] : null;
}
// Provider error bodies can echo the credential back (not every provider's
// keys match a known prefix — Nebius keys don't), so scrub the exact key
// that was sent, any Bearer token, and common key shapes before the text
// can reach an error message, log, or response.
function scrubSecrets(text, secret) {
  let out = String(text || '');
  if (secret) out = out.split(secret).join('[redacted]');
  return out
    .replace(/Bearer\s+[^\s"',}]+/gi, 'Bearer [redacted]')
    .replace(/((?:x-)?api[-_ ]?key["']?\s*[:=]\s*["']?)[^\s"',}]+/gi, '$1[redacted]')
    .replace(/(sk-[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{8,}|xai-[A-Za-z0-9_-]{8,})/g, '[redacted]');
}
// A provider response is returned to callers and (for env keys) cached, so
// if it somehow echoes the exact key, scrub it out before either happens.
function scrubRaw(raw, secret) {
  if (!secret || !raw) return raw;
  const json = JSON.stringify(raw);
  return json.includes(secret) ? JSON.parse(scrubSecrets(json, secret)) : raw;
}
const SETUP_MESSAGE = 'Add your own AI provider key in Connections to use AI features. Your key stays in your browser and is sent only for each request.';

// Usage accumulator (reset via resetStats)
//
// `byProvider` / `byModel` / `totalUsdCents` meter money that actually left the
// building: recordUsage() runs on the live-call path only, so a cache hit adds
// nothing to them. But a cache hit still reports its original token counts (see
// complete()), and those reach `agent_runs` — so with cached volume tracked
// nowhere, this meter and the persisted ledger could never be reconciled; the
// ledger would just look inexplicably larger with no way to say why.
//
// `cached` closes that gap. It counts hits separately, and its `usdCents` is
// spend *avoided* rather than spend incurred. Within one process lifetime, over
// the runs that process recorded, both of these hold:
//
//   SUM(agent_runs.cost_usd_cents) === totalUsdCents
//   SUM(agent_runs.input_tokens)   === Σ byProvider[*].inputTokens + cached.inputTokens
//
// Money agrees outright; tokens agree once cached volume is added back.
const emptyCacheBucket = () => ({ calls: 0, inputTokens: 0, outputTokens: 0, usdCents: 0 });

const stats = {
  byProvider: {},   // provider → { calls, inputTokens, outputTokens, usdCents }
  byModel: {},
  totalUsdCents: 0,
  cached: emptyCacheBucket(),   // cache hits: free, but not invisible
};

function recordUsage(provider, model, inputTokens, outputTokens, usdCents) {
  const init = () => ({ calls: 0, inputTokens: 0, outputTokens: 0, usdCents: 0 });
  stats.byProvider[provider] = stats.byProvider[provider] || init();
  stats.byModel[model] = stats.byModel[model] || init();
  for (const bucket of [stats.byProvider[provider], stats.byModel[model]]) {
    bucket.calls += 1;
    bucket.inputTokens += inputTokens;
    bucket.outputTokens += outputTokens;
    bucket.usdCents += usdCents;
  }
  stats.totalUsdCents += usdCents;
}

/**
 * Record a cache hit. Deliberately NOT recordUsage(): no request was made, so
 * no provider charged us, and folding this into the billed buckets would
 * reintroduce exactly the over-billing this separation exists to prevent.
 * `avoidedUsdCents` is what the hit would have cost had it gone out live.
 */
function recordCacheHit(inputTokens, outputTokens, avoidedUsdCents) {
  stats.cached.calls += 1;
  stats.cached.inputTokens += inputTokens;
  stats.cached.outputTokens += outputTokens;
  stats.cached.usdCents += avoidedUsdCents;
}

function getStats() {
  return JSON.parse(JSON.stringify(stats));
}

function resetStats() {
  stats.byProvider = {};
  stats.byModel = {};
  stats.totalUsdCents = 0;
  stats.cached = emptyCacheBucket();
}

// Pricing per 1M tokens. Update as prices change.
// (As of 2026-04 — ballpark; actual billing may differ.)
const PRICING = {
  'claude-opus-4': { input: 1500, output: 7500 },       // $15 / $75 per 1M → cents
  'claude-opus-4-5': { input: 1500, output: 7500 },
  'claude-sonnet-4': { input: 300, output: 1500 },
  'claude-sonnet-4-5': { input: 300, output: 1500 },
  'claude-haiku-4': { input: 25, output: 125 },
  'claude-haiku-4-5': { input: 25, output: 125 },
  // Fallback aliases (3.5 series)
  'claude-3-5-sonnet-latest': { input: 300, output: 1500 },
  'claude-3-5-haiku-latest': { input: 80, output: 400 },
  'gpt-5': { input: 750, output: 3000 },
  'gpt-4o': { input: 250, output: 1000 },
  'gpt-4o-mini': { input: 15, output: 60 },
  // Google Gemini — very cheap Flash tier; use for structured-output tasks
  'gemini-2.0-flash': { input: 10, output: 40 },        // $0.10 / $0.40 per 1M
  'gemini-2.5-flash': { input: 30, output: 250 },       // $0.30 / $2.50 per 1M
  'gemini-2.5-pro': { input: 125, output: 500 },        // $1.25 / $10 per 1M
  'gemini-1.5-flash': { input: 7, output: 30 },         // legacy
  'gemini-1.5-pro': { input: 125, output: 500 },
};

function computeCostCents(model, inputTokens, outputTokens) {
  const p = PRICING[model];
  if (!p) return 0;
  // PRICING values are cents per 1M tokens. Scale by (tokens / 1M).
  return Math.round((inputTokens * p.input + outputTokens * p.output) / 1_000_000);
}

function cacheKey(provider, model, messages, tools, system, maxTokens, scope) {
  // Aegis: full-request SHA-256 key. The old 32-bit hash omitted the
  // system prompt, so different instructions could share a cached answer.
  // `scope` is the tenant (workspace id): identical prompts from two
  // workspaces are different cache entries. Hashed into the key so the
  // workspace id itself does not sit in Redis keyspace listings.
  const tenant = scope || currentTenant() || 'unscoped';
  const raw = JSON.stringify({ tenant, provider, model, messages, tools, system, maxTokens });
  return `llm:${provider}:${model}:${require('crypto').createHash('sha256').update(raw).digest('hex')}`;
}

async function retry(fn, { maxAttempts = 3, baseMs = 500 } = {}) {
  let lastErr;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      const retryable = e.retryable !== false && (e.status === 429 || (e.status >= 500 && e.status < 600) || e.code === 'ECONNRESET');
      if (!retryable || attempt === maxAttempts) throw e;
      await new Promise(r => setTimeout(r, baseMs * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 200)));
    }
  }
  throw lastErr;
}

// ============================================================================
// Anthropic (claude-*)

async function callAnthropic({ model, messages, system, tools, maxTokens = 1024, temperature = 0.7 }) {
  const key = keyFor('anthropic');
  if (!key) throw new Error(SETUP_MESSAGE);

  const body = {
    model,
    max_tokens: maxTokens,
    temperature,
    messages,
  };
  if (system) body.system = system;
  if (tools && tools.length) body.tools = tools;

  const res = await retry(async () => {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      const err = new Error(`Anthropic API ${r.status}: ${await r.text().then(t => scrubSecrets(t, key).slice(0, 300))}`);
      err.status = r.status;
      throw err;
    }
    return r.json();
  });

  const textBlocks = (res.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  const toolUses = (res.content || []).filter(b => b.type === 'tool_use');
  const inputTokens = res.usage?.input_tokens || 0;
  const outputTokens = res.usage?.output_tokens || 0;
  const usdCents = computeCostCents(model, inputTokens, outputTokens);
  recordUsage('anthropic', model, inputTokens, outputTokens, usdCents);

  return {
    provider: 'anthropic',
    model,
    text: textBlocks,
    toolUses,
    raw: scrubRaw(res, key),
    usage: { inputTokens, outputTokens, usdCents },
    stopReason: res.stop_reason,
  };
}

// ============================================================================
// Google Gemini (gemini-*)
//
// API:   POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key=KEY
//
// Gemini's schema differs from Anthropic/OpenAI:
//   - Messages use role 'user'/'model' (no 'assistant'/'system' — system goes in
//     systemInstruction at top level)
//   - Tools use `tools: [{ functionDeclarations: [...] }]`
//   - Tool use responses come back as parts with `functionCall: { name, args }`
//
// We translate on the way in and out so the caller can pretend it's all the
// same interface.

function toGeminiMessages(messages) {
  return messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));
}

function toGeminiTools(tools) {
  if (!tools || tools.length === 0) return undefined;
  return [{
    functionDeclarations: tools.map(t => ({
      name: t.name,
      description: t.description,
      parameters: t.input_schema || t.parameters,
    })),
  }];
}

async function callGemini({ model, messages, system, tools, maxTokens = 1024, temperature = 0.7 }) {
  const key = keyFor('google');
  if (!key) throw new Error(SETUP_MESSAGE);

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const body = {
    contents: toGeminiMessages(messages),
    generationConfig: {
      temperature,
      maxOutputTokens: maxTokens,
    },
  };
  if (system) body.systemInstruction = { parts: [{ text: system }] };
  const gTools = toGeminiTools(tools);
  if (gTools) body.tools = gTools;

  const res = await retry(async () => {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      const err = new Error(`Gemini API ${r.status}: ${await r.text().then(t => scrubSecrets(t, key).slice(0, 300))}`);
      err.status = r.status;
      throw err;
    }
    return r.json();
  });

  const candidate = res.candidates?.[0];
  const parts = candidate?.content?.parts || [];
  const text = parts.filter(p => p.text).map(p => p.text).join('');
  const toolCalls = parts
    .filter(p => p.functionCall)
    .map(p => ({
      type: 'tool_use',
      id: `gemini-${p.functionCall.name}-${Math.random().toString(36).slice(2, 8)}`,
      name: p.functionCall.name,
      input: p.functionCall.args || {},
    }));
  const usage = res.usageMetadata || {};
  const inputTokens = usage.promptTokenCount || 0;
  const outputTokens = usage.candidatesTokenCount || 0;
  const usdCents = computeCostCents(model, inputTokens, outputTokens);
  recordUsage('google', model, inputTokens, outputTokens, usdCents);

  return {
    provider: 'google',
    model,
    text,
    toolUses: toolCalls,
    raw: scrubRaw(res, key),
    usage: { inputTokens, outputTokens, usdCents },
    stopReason: candidate?.finishReason,
  };
}

// ============================================================================
// OpenAI (gpt-*)

async function callOpenAI({ provider = 'openai', model, messages, system, tools, maxTokens = 1024, temperature = 0.7 }) {
  const key = keyFor(provider);
  if (!key) throw new Error(SETUP_MESSAGE);

  const normalizedMessages = system
    ? [{ role: 'system', content: system }, ...messages]
    : messages;

  const body = {
    model,
    messages: normalizedMessages,
    temperature,
    max_tokens: maxTokens,
  };
  if (tools && tools.length) {
    body.tools = tools.map(t => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.input_schema || t.parameters } }));
  }

  const res = await retry(async () => {
    const byok = currentByok();
      let endpoint = BYOK_PROVIDERS[provider].endpoint;
      let authHeaders = { 'Authorization': `Bearer ${key}` };
      if (provider === 'custom' && byok?.baseUrl) endpoint = byok.baseUrl.endsWith('/chat/completions') ? byok.baseUrl : `${byok.baseUrl}/chat/completions`;
      if (provider === 'azure' && byok?.baseUrl) {
        endpoint = `${byok.baseUrl}/openai/deployments/${encodeURIComponent(model)}/chat/completions?api-version=2024-10-21`;
        authHeaders = { 'api-key': key };
      }
      // Custom/Azure base URLs are user-supplied: route through the
      // SSRF-guarded fetch (DNS-pinned, redirects refused for bodied
      // requests) so a rebinding hostname can't receive the API key at a
      // private address. Fixed provider endpoints keep the plain fetch.
      const r = (provider === 'custom' || provider === 'azure')
        ? (await require('../web/web-fetch').safeFetchRaw(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...authHeaders },
            body: JSON.stringify(body),
            timeoutMs: 120000,
          })).response
        : await fetch(endpoint, { redirect: 'error',
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...authHeaders },
            body: JSON.stringify(body),
          });
    if (!r.ok) {
      const err = new Error(`${BYOK_PROVIDERS[provider].label} API ${r.status}: ${await r.text().then(t => scrubSecrets(t, key).slice(0, 300))}`);
      err.status = r.status;
      throw err;
    }
    return r.json();
  });

  const choice = res.choices?.[0];
  const text = choice?.message?.content || '';
  const toolCalls = (choice?.message?.tool_calls || []).map(tc => ({
    type: 'tool_use',
    id: tc.id,
    name: tc.function.name,
    input: (() => { try { return JSON.parse(tc.function.arguments); } catch { return tc.function.arguments; } })(),
  }));
  const inputTokens = res.usage?.prompt_tokens || 0;
  const outputTokens = res.usage?.completion_tokens || 0;
  const usdCents = computeCostCents(model, inputTokens, outputTokens);
  recordUsage(provider, model, inputTokens, outputTokens, usdCents);

  return {
    provider,
    model,
    text,
    toolUses: toolCalls,
    raw: scrubRaw(res, key),
    usage: { inputTokens, outputTokens, usdCents },
    stopReason: choice?.finish_reason,
  };
}

// ============================================================================
// Unified entry point

/**
 * Resolve which provider + model a `complete()` call would actually use,
 * without making the call. Callers that want to *report* the target before a
 * long request (the Conductor's `calling_llm` phase) need this; `complete()`
 * itself uses it so the two can never drift.
 *
 * @returns {{ provider: string|null, model: string|null }}
 */
function resolveTarget({ provider, model } = {}) {
  const byok = currentByok();
  // A user's own key wins over any server env provider/model hints: their
  // key only works with their chosen provider and model.
  if (byok) return { provider: byok.provider, model: model && provider === byok.provider ? model : byok.model };
  const effectiveProvider = provider || envProvider() || null;
  if (!effectiveProvider || !BYOK_PROVIDERS[effectiveProvider]) return { provider: null, model: null };
  const effectiveModel = model || process.env[`${effectiveProvider.toUpperCase()}_MODEL`] || BYOK_PROVIDERS[effectiveProvider].defaultModel;
  return { provider: effectiveProvider, model: effectiveModel };
}

async function complete({
  provider,
  model,
  messages,
  system,
  tools,
  maxTokens,
  temperature,
  cache = true,
  workspaceId,
  cacheScope,
}) {
  const { provider: effectiveProvider, model: effectiveModel } = resolveTarget({ provider, model });
  if (!effectiveProvider) {
    throw Object.assign(new Error(SETUP_MESSAGE), { code: 'LLM_NOT_CONFIGURED', status: 400 });
  }

  // Caching — skip when temperature > 0 and no explicit opt-in
  const tenantScope = cacheScope || workspaceId || currentTenant();
  const shouldCache = cache && !currentByok() && !!tenantScope && (temperature === undefined || temperature === 0);
  const cKey = shouldCache ? cacheKey(effectiveProvider, effectiveModel, messages, tools, system, maxTokens, tenantScope) : null;
  if (cKey) {
    // Aegis: Redis cache get/set are async; a Promise is truthy and was
    // being returned as a cache hit with no text.
    const cached = await defaultCache.get(cKey);
    if (cached) {
      // A cache hit costs nothing, and recordUsage() is deliberately not
      // called for it — so the in-memory stats already treat it as free.
      // Returning the original call's `usage` unchanged made callers that
      // persist it (agent_runs, and therefore the usage ledger) bill real
      // cents for a request that never left the process, and disagree with
      // getStats(). Report zero spend, keep the token counts for visibility,
      // and let `fromCache` explain the discrepancy to anyone comparing.
      //
      // The stored entry is never mutated — `usage` below is a fresh object on
      // every hit, built from the original — so `cachedUsdCents` stays accurate
      // across repeat hits on the same key rather than decaying to zero.
      const base = cached.usage || {};
      const avoidedUsdCents = base.usdCents || 0;
      // Tracked here, not in the billed buckets, so the persisted ledger's
      // token counts remain reconcilable against getStats(). See `stats`.
      recordCacheHit(base.inputTokens || 0, base.outputTokens || 0, avoidedUsdCents);
      const usage = cached.usage
        ? { ...base, usdCents: 0, billedUsdCents: 0, cachedUsdCents: avoidedUsdCents }
        : cached.usage;
      return { ...cached, usage, fromCache: true };
    }
  }

  let result;
  if (effectiveProvider === 'anthropic') {
    result = await callAnthropic({ model: effectiveModel, messages, system, tools, maxTokens, temperature });
  } else if (effectiveProvider === 'openai') {
    result = await callOpenAI({ provider: effectiveProvider, model: effectiveModel, messages, system, tools, maxTokens, temperature });
  } else if (['openai', 'azure'].includes(BYOK_PROVIDERS[effectiveProvider]?.kind)) {
    result = await callOpenAI({ provider: effectiveProvider, model: effectiveModel, messages, system, tools, maxTokens, temperature });
  } else if (effectiveProvider === 'google') {
    result = await callGemini({ model: effectiveModel, messages, system, tools, maxTokens, temperature });
  } else {
    throw new Error(`Unsupported LLM provider: ${effectiveProvider}`);
  }

  if (cKey) await defaultCache.set(cKey, result, CACHE_TTL);
  return result;
}

function isConfigured(provider) {
  const byok = currentByok();
  if (byok) return !provider || provider === byok.provider;
  if (provider) return !!keyFor(provider);
  return !!envProvider();
}
function providerCatalog() {
  return Object.entries(BYOK_PROVIDERS).map(([id, m]) => ({ id, label: m.label, defaultModel: m.defaultModel, needsBaseUrl: !!m.needsBaseUrl, serverConfigured: !!process.env[m.env] }));
}
async function testByok() {
  const byok = currentByok();
  if (!byok) throw Object.assign(new Error(SETUP_MESSAGE), { code: 'LLM_NOT_CONFIGURED', status: 400 });
  const res = await complete({ messages: [{ role: 'user', content: 'Reply with OK only.' }], maxTokens: 8, temperature: 0, cache: false });
  return { ok: true, provider: res.provider, model: res.model };
}

/**
 * Embed one or more texts as dense vectors. Used by brand-voice similarity
 * (pgvector) and RAG lookup.
 *
 * Currently routes to OpenAI `text-embedding-3-small` (1536-dim) — cheapest
 * model that covers multilingual content well. Returns { vectors, model,
 * dims, usdCents }. Callers persist into a pgvector column.
 *
 * @param {string|string[]} input   single string or array
 * @param {object} [opts]
 * @param {string} [opts.model='text-embedding-3-small']
 * @param {string} [opts.provider='openai']   only 'openai' supported for now
 */
async function embed(input, opts = {}) {
  const texts = Array.isArray(input) ? input : [input];
  if (texts.length === 0) return { vectors: [], model: null, dims: 0, usdCents: 0 };
  const provider = opts.provider || 'openai';
  if (provider !== 'openai') throw new Error(`Embedding provider not supported: ${provider}`);
  const apiKey = keyFor('openai');
  if (!apiKey) throw new Error('Embeddings need an OpenAI key. Add your own OpenAI key in Connections.');
  const model = opts.model || 'text-embedding-3-small';

  const res = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({ model, input: texts }),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`OpenAI embeddings ${res.status}: ${scrubSecrets(t, apiKey).slice(0, 300)}`);
  }
  const data = await res.json();
  // $0.02 per 1M tokens for text-embedding-3-small as of 2026-04 → 2 cents / 1M tokens.
  const inputTokens = data.usage?.total_tokens || 0;
  const usdCents = (inputTokens / 1_000_000) * 2;
  recordUsage('openai', model, inputTokens, 0, usdCents);
  const vectors = (data.data || []).map(d => d.embedding);
  return {
    vectors,
    model,
    dims: vectors[0]?.length || 0,
    inputTokens,
    usdCents,
  };
}

module.exports = {
  complete,
  parseByokHeaders,
  runWithByok,
  runWithTenant,
  currentTenant,
  providerCatalog,
  testByok,
  SETUP_MESSAGE,
  resolveTarget,
  embed,
  isConfigured,
  getStats,
  resetStats,
  computeCostCents,
  PRICING,
  scrubSecrets,
  // exported for tests — lets a test prime defaultCache for the exact key
  // complete() will look up, so cache-hit accounting is testable offline.
  cacheKey,
};
