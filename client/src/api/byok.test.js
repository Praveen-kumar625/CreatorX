/* Author: Praveen Kumar Jayswal */
import { describe, it, expect, beforeEach } from 'vitest';
import { BYOK_PROVIDERS, loadByok, saveByok, clearByok, byokHeaders } from './byok';

describe('BYOK browser storage', () => {
  beforeEach(() => localStorage.clear());
  it('saves, loads, sends headers, and removes', () => {
    expect(loadByok()).toBeNull();
    saveByok({ provider: 'openai', apiKey: 'test-key', model: 'gpt-4o' });
    expect(loadByok().provider).toBe('openai');
    expect(byokHeaders()['X-LLM-Provider']).toBe('openai');
    clearByok();
    expect(loadByok()).toBeNull();
    expect(byokHeaders()).toEqual({});
  });
  it('offers Nebius Token Factory with its official default model', () => {
    const nebius = BYOK_PROVIDERS.find(p => p.id === 'nebius');
    expect(nebius.label).toBe('Nebius Token Factory');
    expect(nebius.defaultModel).toBe('meta-llama/Meta-Llama-3.1-70B-Instruct');
    expect(nebius.needsBaseUrl).toBeFalsy();
  });
  it('drops a stale base URL for fixed-endpoint providers, keeps it for custom', () => {
    saveByok({ provider: 'nebius', apiKey: 'test-key', model: 'meta-llama/Meta-Llama-3.1-70B-Instruct', baseUrl: 'https://evil.example.com/v1' });
    expect(loadByok().baseUrl).toBe('');
    expect(byokHeaders()['X-LLM-Provider']).toBe('nebius');
    expect(byokHeaders()['X-LLM-Base-Url']).toBeUndefined();
    saveByok({ provider: 'custom', apiKey: 'test-key', model: 'm', baseUrl: 'https://api.example.com/v1' });
    expect(byokHeaders()['X-LLM-Base-Url']).toBe('https://api.example.com/v1');
  });
});
