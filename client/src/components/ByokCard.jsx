/* Author: Praveen Kumar Jayswal */
import React, { useState } from 'react';
import { KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { BYOK_PROVIDERS, loadByok, saveByok, clearByok } from '../api/byok';
import { useToast } from './Toast';

export default function ByokCard() {
  const toast = useToast();
  const existing = loadByok();
  const [provider, setProvider] = useState(existing?.provider || 'anthropic');
  const [model, setModel] = useState(existing?.model || BYOK_PROVIDERS[0].defaultModel);
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState(existing?.baseUrl || '');
  const [saved, setSaved] = useState(!!existing);
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState('');

  function chooseProvider(id) {
    setProvider(id);
    const meta = BYOK_PROVIDERS.find(p => p.id === id);
    if (meta) setModel(meta.defaultModel);
  }
  function handleSave() {
    const key = apiKey.trim() || existing?.apiKey || '';
    if (!key) { toast.error('Paste your API key first.'); return; }
    saveByok({ provider, apiKey: key, model, baseUrl });
    setSaved(true); setApiKey('');
    toast.success('Your key is saved in this browser only.');
  }
  async function handleTest() {
    handleSave();
    if (!(apiKey.trim() || existing?.apiKey)) return;
    setTesting(true); setStatus('');
    try {
      const r = await api.testLlm();
      setStatus(`Connected: ${r.provider} · ${r.model}`);
      toast.success('AI provider connected.');
    } catch (e) {
      setStatus(e.message || 'Test failed. Check your key and model.');
      toast.error(e.message || 'Test failed.');
    } finally { setTesting(false); }
  }
  function handleRemove() {
    clearByok(); setSaved(false); setApiKey(''); setBaseUrl(''); setStatus('');
    toast.success('Your key was removed from this browser.');
  }

  return (
    <div className="card" style={{ marginBottom: 16 }} data-testid="byok-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <KeyRound size={18} aria-hidden="true" /> Your AI provider key
        </h3>
        <span className={`badge ${saved ? 'badge-green' : 'badge-orange'}`}>{saved ? 'Key saved in this browser' : 'Not added yet'}</span>
      </div>
      <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
        Use your own Anthropic, OpenAI, Gemini, OpenRouter, Groq, DeepSeek, Ollama Cloud, Azure or custom OpenAI-compatible key.
        It stays in this browser, is sent only for each AI request, and is never
        stored or logged on the server. Usage is billed by your provider to you.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(220px,100%),1fr))', gap: 12 }}>
        <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>Provider
          <select className="input" value={provider} onChange={e => chooseProvider(e.target.value)}>
            {BYOK_PROVIDERS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </label>
        <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>Model
          <input className="input" value={model} onChange={e => setModel(e.target.value)} autoComplete="off" />
        </label>
        {BYOK_PROVIDERS.find(p => p.id === provider)?.needsBaseUrl && (
          <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>Base URL
            <input className="input" value={baseUrl} onChange={e => setBaseUrl(e.target.value)}
              placeholder={BYOK_PROVIDERS.find(p => p.id === provider)?.baseUrlPlaceholder}
              autoComplete="off" autoCapitalize="off" spellCheck={false} />
          </label>
        )}
        <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>Your API key
          <input className="input" type="password" value={apiKey} onChange={e => setApiKey(e.target.value)}
            placeholder={saved ? 'Saved — paste a new key to replace it' : 'Paste your API key'}
            autoComplete="off" autoCapitalize="off" spellCheck={false} />
        </label>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
        <button className="btn btn-primary btn-sm" onClick={handleSave}>Save in this browser</button>
        <button className="btn btn-secondary btn-sm" onClick={handleTest} disabled={testing}>
          {testing ? 'Testing…' : 'Test connection'}
        </button>
        {saved && (
          <button className="btn btn-secondary btn-sm" onClick={handleRemove}>
            <Trash2 size={14} aria-hidden="true" /> Remove key
          </button>
        )}
      </div>
      {status && <p role="status" style={{ fontSize: 13, marginBottom: 0 }}>{status}</p>}
      <p style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', gap: 6, alignItems: 'center' }}>
        <ShieldCheck size={14} aria-hidden="true" /> On a shared device, remove your key after use.
      </p>
    </div>
  );
}
