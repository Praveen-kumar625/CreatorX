/* Author: Praveen Kumar Jayswal */
/**
 * Nebius Token Factory BYOK provider — offline tests only.
 * No real Nebius key exists in this repo and no test may call the network:
 * ../proxy-fetch is stubbed before ../llm loads, and every assertion is on
 * the request CreatorX *would* send to the official OpenAI-compatible
 * endpoint (https://api.tokenfactory.nebius.com/v1/, Bearer auth, org/model
 * IDs — docs.tokenfactory.nebius.com/api-reference/introduction).
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');

const calls = [];
let handler = null;
const fetchPath = require.resolve('../proxy-fetch');
require.cache[fetchPath] = {
  id: fetchPath, filename: fetchPath, loaded: true, children: [], parent: null,
  exports: async (url, options) => { calls.push({ url, options }); return handler(url, options); },
};
const llm = require('../llm');

const ENV_KEYS = ['ANTHROPIC_API_KEY', 'OPENAI_API_KEY', 'GOOGLE_AI_API_KEY', 'OPENROUTER_API_KEY',
  'GROQ_API_KEY', 'DEEPSEEK_API_KEY', 'OLLAMA_API_KEY', 'NEBIUS_API_KEY', 'NEBIUS_MODEL',
  'AZURE_OPENAI_API_KEY', 'CUSTOM_LLM_API_KEY', 'LLM_DEFAULT_PROVIDER'];
async function withEnv(vars, fn) {
  const saved = {};
  for (const k of ENV_KEYS) { saved[k] = process.env[k]; delete process.env[k]; }
  Object.assign(process.env, vars);
  try { return await fn(); } finally {
    for (const k of ENV_KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
  }
}
const okJson = (body) => ({ ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) });
const KEY = 'nebius-test-key-1234567890';

test('nebius: BYOK headers parse with official default model, base URL never honoured', () => {
  const cfg = llm.parseByokHeaders({ 'x-llm-provider': 'nebius', 'x-llm-api-key': KEY });
  assert.equal(cfg.provider, 'nebius');
  assert.equal(cfg.model, 'meta-llama/Meta-Llama-3.1-70B-Instruct');
  // A supplied base URL must not redirect the key to another host.
  const redirected = llm.parseByokHeaders({
    'x-llm-provider': 'nebius', 'x-llm-api-key': KEY,
    'x-llm-model': 'Qwen/Qwen3-235B-A22B-Instruct-2507', 'x-llm-base-url': 'https://evil.example.com/v1',
  });
  assert.equal(redirected.model, 'Qwen/Qwen3-235B-A22B-Instruct-2507');
  assert.equal(redirected.baseUrl, '');
  const entry = llm.providerCatalog().find(p => p.id === 'nebius');
  assert.deepEqual(
    { label: entry.label, defaultModel: entry.defaultModel, needsBaseUrl: entry.needsBaseUrl },
    { label: 'Nebius Token Factory', defaultModel: 'meta-llama/Meta-Llama-3.1-70B-Instruct', needsBaseUrl: false },
  );
});

test('nebius: BYOK complete() posts OpenAI-compatible chat completions with Bearer auth', async () => {
  calls.length = 0;
  handler = async () => okJson({
    choices: [{
      finish_reason: 'tool_calls',
      message: {
        content: 'hello',
        tool_calls: [{ id: 'call_1', function: { name: 'lookup', arguments: '{"q":"x"}' } }],
      },
    }],
    usage: { prompt_tokens: 11, completion_tokens: 7 },
    echo: KEY, // a provider echoing the key must not leak it back out
  });
  const cfg = llm.parseByokHeaders({ 'x-llm-provider': 'nebius', 'x-llm-api-key': KEY });
  const res = await llm.runWithByok(cfg, () => llm.complete({
    system: 'be brief',
    messages: [{ role: 'user', content: 'hi' }],
    tools: [{ name: 'lookup', description: 'd', input_schema: { type: 'object' } }],
    temperature: 0,
  }));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.tokenfactory.nebius.com/v1/chat/completions');
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[0].options.headers.Authorization, `Bearer ${KEY}`);
  const body = JSON.parse(calls[0].options.body);
  assert.equal(body.model, 'meta-llama/Meta-Llama-3.1-70B-Instruct');
  assert.deepEqual(body.messages, [
    { role: 'system', content: 'be brief' },
    { role: 'user', content: 'hi' },
  ]);
  assert.equal(body.tools[0].type, 'function');
  assert.equal(body.tools[0].function.name, 'lookup');
  assert.equal(res.provider, 'nebius');
  assert.equal(res.text, 'hello');
  assert.deepEqual(res.toolUses, [{ type: 'tool_use', id: 'call_1', name: 'lookup', input: { q: 'x' } }]);
  assert.deepEqual(
    { i: res.usage.inputTokens, o: res.usage.outputTokens },
    { i: 11, o: 7 },
  );
  assert.equal(JSON.stringify(res).includes(KEY), false, 'key must not appear in the result');
});

test('nebius: provider errors are scrubbed of the exact key and Bearer tokens', async () => {
  calls.length = 0;
  handler = async () => ({
    ok: false, status: 401,
    text: async () => `{"error":"invalid key ${KEY}","auth":"Bearer some-other-token-999","api_key":"${KEY}"}`,
    json: async () => ({}),
  });
  const cfg = llm.parseByokHeaders({ 'x-llm-provider': 'nebius', 'x-llm-api-key': KEY });
  await assert.rejects(
    () => llm.runWithByok(cfg, () => llm.complete({ messages: [{ role: 'user', content: 'hi' }], cache: false })),
    (e) => {
      assert.match(e.message, /Nebius Token Factory API 401/);
      assert.equal(e.message.includes(KEY), false);
      assert.equal(e.message.includes('some-other-token-999'), false);
      assert.equal(e.status, 401);
      return true;
    },
  );
  assert.equal(calls.length, 1, '401 is not retried');
});

test('nebius: env fallback (NEBIUS_API_KEY / NEBIUS_MODEL / LLM_DEFAULT_PROVIDER)', async () => {
  await withEnv({ NEBIUS_API_KEY: KEY }, async () => {
    assert.equal(llm.isConfigured(), true);
    assert.equal(llm.isConfigured('nebius'), true);
    assert.deepEqual(llm.resolveTarget({}), { provider: 'nebius', model: 'meta-llama/Meta-Llama-3.1-70B-Instruct' });
    calls.length = 0;
    handler = async () => okJson({ choices: [{ message: { content: 'ok' }, finish_reason: 'stop' }], usage: {} });
    const res = await llm.complete({ messages: [{ role: 'user', content: 'hi' }], cache: false });
    assert.equal(res.provider, 'nebius');
    assert.equal(calls[0].url, 'https://api.tokenfactory.nebius.com/v1/chat/completions');
    assert.equal(calls[0].options.headers.Authorization, `Bearer ${KEY}`);
  });
  await withEnv({ NEBIUS_API_KEY: KEY, NEBIUS_MODEL: 'deepseek-ai/DeepSeek-R1-0528', ANTHROPIC_API_KEY: 'a-key-123456', LLM_DEFAULT_PROVIDER: 'Nebius' }, async () => {
    assert.deepEqual(llm.resolveTarget({}), { provider: 'nebius', model: 'deepseek-ai/DeepSeek-R1-0528' });
  });
});

test('nebius: BYOK key wins over server env; no key asks for Connections setup', async () => {
  await withEnv({ ANTHROPIC_API_KEY: 'a-key-123456', NEBIUS_API_KEY: 'env-key-123456' }, async () => {
    const cfg = llm.parseByokHeaders({ 'x-llm-provider': 'nebius', 'x-llm-api-key': KEY, 'x-llm-model': 'org/custom-model' });
    await llm.runWithByok(cfg, async () => {
      assert.deepEqual(
        llm.resolveTarget({ provider: 'anthropic', model: 'claude-sonnet-4-5' }),
        { provider: 'nebius', model: 'org/custom-model' },
      );
    });
  });
  await withEnv({}, async () => {
    assert.equal(llm.isConfigured(), false);
    await assert.rejects(
      () => llm.complete({ messages: [{ role: 'user', content: 'hi' }] }),
      /Add your own AI provider key in Connections/,
    );
  });
});

test('scrubSecrets: exact secret, Bearer, api_key= and known prefixes', () => {
  const out = llm.scrubSecrets(`k=${KEY} Bearer abc123token api_key: xyz789 sk-abcdefgh1234`, KEY);
  for (const leaked of [KEY, 'abc123token', 'xyz789', 'sk-abcdefgh1234']) {
    assert.equal(out.includes(leaked), false, leaked);
  }
});
