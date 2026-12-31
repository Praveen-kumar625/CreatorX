/* Author: Praveen Kumar Jayswal */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const llm = require('../llm');

test('BYOK headers parse and validate', () => {
  assert.equal(llm.parseByokHeaders({}), null);
  const cfg = llm.parseByokHeaders({ 'x-llm-provider': 'groq', 'x-llm-api-key': 'test-key-123456' });
  assert.equal(cfg.provider, 'groq');
  assert.equal(cfg.model, 'llama-3.3-70b-versatile');
  assert.throws(() => llm.parseByokHeaders({ 'x-llm-provider': 'evil', 'x-llm-api-key': 'test-key-123456' }), /supported AI provider/);
  assert.throws(() => llm.parseByokHeaders({ 'x-llm-provider': 'openai', 'x-llm-api-key': 'bad key' }), /valid API key/);
});

test('BYOK context is request-scoped and wins over env hints', async () => {
  const cfg = llm.parseByokHeaders({ 'x-llm-provider': 'deepseek', 'x-llm-api-key': 'test-key-123456', 'x-llm-model': 'deepseek-chat' });
  await llm.runWithByok(cfg, async () => {
    assert.equal(llm.isConfigured(), true);
    assert.deepEqual(llm.resolveTarget({ provider: 'anthropic', model: 'claude-sonnet-4-5' }), { provider: 'deepseek', model: 'deepseek-chat' });
    await new Promise(r => setImmediate(r));
    assert.equal(llm.isConfigured('deepseek'), true);
  });
  assert.equal(llm.resolveTarget({}).provider === 'deepseek', false);
});

test('setup message tells user to add own key', async () => {
  const saved = {};
  for (const k of ['ANTHROPIC_API_KEY','OPENAI_API_KEY','GOOGLE_AI_API_KEY','OPENROUTER_API_KEY','GROQ_API_KEY','DEEPSEEK_API_KEY','OLLAMA_API_KEY','NEBIUS_API_KEY','AZURE_OPENAI_API_KEY','CUSTOM_LLM_API_KEY','LLM_DEFAULT_PROVIDER']) { saved[k] = process.env[k]; delete process.env[k]; }
  try {
    await assert.rejects(() => llm.complete({ messages: [{ role: 'user', content: 'hi' }] }), /Add your own AI provider key in Connections/);
  } finally { for (const [k, v] of Object.entries(saved)) if (v) process.env[k] = v; }
});
