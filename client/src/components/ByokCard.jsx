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
  const [model, setModel] = useState(existing?.model
    || BYOK_PROVIDERS.find(p => p.id === existing?.provider)?.defaultModel
    || BYOK_PROVIDERS[0].defaultModel);
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState(existing?.baseUrl || '');
  const [savedProvider, setSavedProvider] = useState(existing?.provider || null);
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState('');

  const providerMeta = BYOK_PROVIDERS.find(p => p.id === provider) || BYOK_PROVIDERS[0];
  const providerLabel = providerMeta.label;
  const saved = savedProvider === provider;

  function chooseProvider(id) {
    setProvider(id);
    setStatus('');
    const meta = BYOK_PROVIDERS.find(p => p.id === id);
    if (meta) setModel(meta.defaultModel);
  }
  function handleSave() {
    // Re-read storage: `existing` is only the mount-time snapshot, so it
    // goes stale after a save/remove in this same session.
    const stored = loadByok();
    const key = apiKey.trim() || (stored?.provider === provider ? stored.apiKey : '');
    if (!key) { toast.error(`Paste your ${providerLabel} API key first.`); return false; }
    saveByok({ provider, apiKey: key, model, baseUrl });
    setSavedProvider(provider); setApiKey('');
    toast.success(`Your ${providerLabel} key is saved in this browser only.`);
    return true;
  }
  async function handleTest() {
    if (!handleSave()) return;
    setTesting(true); setStatus('');
    try {
      const r = await api.testLlm();
      const connectedLabel = BYOK_PROVIDERS.find(p => p.id === r.provider)?.label || r.provider;
      setStatus(`Connected: ${connectedLabel} · ${r.model}`);
      toast.success(`${connectedLabel} connected.`);
    } catch (e) {
      setStatus(e.message || 'Test failed. Check your key and model.');
      toast.error(e.message || 'Test failed.');
    } finally { setTesting(false); }
  }
  function handleRemove() {
    clearByok(); setSavedProvider(null); setApiKey(''); setBaseUrl(''); setStatus('');
    toast.success(`Your ${BYOK_PROVIDERS.find(p => p.id === savedProvider)?.label || providerLabel} key was removed from this browser.`);
  }

  return (
    <div className="card" style={{ marginBottom: 16 }} data-testid="byok-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <KeyRound size={18} aria-hidden="true" /> Your AI provider key
        </h3>
        <span className={`badge ${saved ? 'badge-green' : 'badge-orange'}`}>{saved ? `${providerLabel} key saved in this browser` : `${providerLabel} key not added yet`}</span>
      </div>
      <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
        Use your own {providerLabel} key. It stays in this browser, is sent
        only for each AI request, and is never stored or logged on the server.
        Usage is billed by {providerLabel} to you. Switch Provider above to
        use a different provider instead.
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
        {providerMeta.needsBaseUrl && (
          <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>Base URL
            <input className="input" value={baseUrl} onChange={e => setBaseUrl(e.target.value)}
              placeholder={providerMeta.baseUrlPlaceholder}
              autoComplete="off" autoCapitalize="off" spellCheck={false} />
          </label>
        )}
        <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>Your {providerLabel} API key
          <input className="input" type="password" name="byok_api_key" value={apiKey} onChange={e => setApiKey(e.target.value)}
            placeholder={saved ? `Saved — paste a new ${providerLabel} key to replace it` : `Paste your ${providerLabel} API key`}
            autoComplete="off" autoCapitalize="off" spellCheck={false} />
        </label>
      </div>
      {providerMeta.hint && (
        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '10px 0 0' }}>
          {providerMeta.hint}{' '}
          {providerMeta.keyUrl && <a href={providerMeta.keyUrl} target="_blank" rel="noopener noreferrer">Open {providerLabel}</a>}
        </p>
      )}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
        <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>Save in this browser</button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleTest} disabled={testing}>
          {testing ? 'Testing…' : 'Test connection'}
        </button>
        {savedProvider && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleRemove}>
            <Trash2 size={14} aria-hidden="true" /> Remove {BYOK_PROVIDERS.find(p => p.id === savedProvider)?.label || ''} key
          </button>
        )}
      </div>
      {status && <p role="status" style={{ fontSize: 13, marginBottom: 0 }}>{status}</p>}
      <p style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', gap: 6, alignItems: 'center' }}>
        <ShieldCheck size={14} aria-hidden="true" /> On a shared device, remove your {providerLabel} key after use.
      </p>
    </div>
  );
}
