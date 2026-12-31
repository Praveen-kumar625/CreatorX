/* Author: Praveen Kumar Jayswal */
// BYOK: each user's own AI provider key lives only in this browser
// (localStorage on this device). It is sent to CreatorX as a request header
// for that single request; the server never stores or logs it.
const STORAGE_KEY = 'creatorx_byok_v1';

export const BYOK_PROVIDERS = [
  { id: 'anthropic', label: 'Anthropic Claude', defaultModel: 'claude-sonnet-4-5' },
  { id: 'openai', label: 'OpenAI', defaultModel: 'gpt-4o' },
  { id: 'google', label: 'Google Gemini', defaultModel: 'gemini-2.5-flash' },
  { id: 'openrouter', label: 'OpenRouter', defaultModel: 'openai/gpt-4o-mini' },
  { id: 'groq', label: 'Groq', defaultModel: 'llama-3.3-70b-versatile' },
  { id: 'deepseek', label: 'DeepSeek', defaultModel: 'deepseek-chat' },
  { id: 'ollama', label: 'Ollama Cloud', defaultModel: 'gpt-oss:120b' },
  { id: 'nebius', label: 'Nebius Token Factory', defaultModel: 'meta-llama/Meta-Llama-3.1-70B-Instruct', keyUrl: 'https://tokenfactory.nebius.com', hint: 'Create a key in Nebius Token Factory under API keys. Model IDs use the org/model form from its model catalog.' },
  { id: 'azure', label: 'Azure OpenAI', defaultModel: 'gpt-4o', needsBaseUrl: true, baseUrlPlaceholder: 'https://your-resource.openai.azure.com' },
  { id: 'custom', label: 'Custom OpenAI-compatible', defaultModel: 'gpt-4o-mini', needsBaseUrl: true, baseUrlPlaceholder: 'https://api.example.com/v1' },
];

export function loadByok() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.provider || !parsed?.apiKey) return null;
    return parsed;
  } catch { return null; }
}
export function saveByok({ provider, apiKey, model, baseUrl }) {
  // Only providers that need a base URL keep one: switching from Custom/Azure
  // to a fixed-endpoint provider must not carry the old URL (and the key)
  // along to a host the user did not choose for this provider.
  const needsBaseUrl = BYOK_PROVIDERS.find(p => p.id === provider)?.needsBaseUrl;
  const value = { provider, apiKey: String(apiKey).trim(), model: String(model || '').trim(), baseUrl: needsBaseUrl ? String(baseUrl || '').trim() : '' };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  return value;
}
export function clearByok() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* private mode */ }
}
export function byokHeaders() {
  const byok = loadByok();
  if (!byok) return {};
  const headers = { 'X-LLM-Provider': byok.provider, 'X-LLM-Api-Key': byok.apiKey };
  if (byok.model) headers['X-LLM-Model'] = byok.model;
  if (byok.baseUrl && BYOK_PROVIDERS.find(p => p.id === byok.provider)?.needsBaseUrl) headers['X-LLM-Base-Url'] = byok.baseUrl;
  return headers;
}
