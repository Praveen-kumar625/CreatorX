/* Author: Praveen Kumar Jayswal */
import { describe, it, expect, beforeEach } from 'vitest';
import { loadByok, saveByok, clearByok, byokHeaders } from './byok';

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
});
