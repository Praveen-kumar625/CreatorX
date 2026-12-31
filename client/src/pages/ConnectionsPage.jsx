/* Author: Praveen Kumar Jayswal */
import React, { useState, useEffect, useRef } from 'react';
import { safeHref } from '../utils/safeUrl';
import { api, csrfHeaders, API_BASE } from '../api/client';
import { useToast } from '../components/Toast';
import { useConfirm } from '../components/ConfirmDialog';
import { useI18n } from '../i18n';
import { usePermissions } from '../PermissionContext';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import ErrorCard from '../components/ErrorCard';
import ByokCard from '../components/ByokCard';
import { isSafeHttpUrl } from '../utils/safeUrl';

/**
 * Platform connections + scheduled publishes overview.
 */
export default function ConnectionsPage() {
  const [platforms, setPlatforms] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [mailboxes, setMailboxes] = useState([]);
  const [envFallback, setEnvFallback] = useState(null);
  const [gmailConfigured, setGmailConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [apiKeyModal, setApiKeyModal] = useState(null); // provider obj or null
  const [apiKeyValues, setApiKeyValues] = useState({});
  const [apiKeyErrors, setApiKeyErrors] = useState({});
  const [apiKeySaving, setApiKeySaving] = useState(false);
  const [setupModal, setSetupModal] = useState(null); // oauth platform obj or null
  const [setupValues, setSetupValues] = useState({ client_id: '', client_secret: '' });
  const [setupSaving, setSetupSaving] = useState(false);
  const [ytKey, setYtKey] = useState(null);
  const [ytKeyValue, setYtKeyValue] = useState('');
  const [ytKeySaving, setYtKeySaving] = useState(false);
  const [mailboxEditor, setMailboxEditor] = useState(null); // null | 'new' | mailbox row
  const [loadError, setLoadError] = useState(null);
  const [sectionErrors, setSectionErrors] = useState({ mailboxes: null, gmail: null, dataKeys: null });
  const toast = useToast();
  const { confirm: confirmDialog } = useConfirm();
  const { t } = useI18n();
  const { can } = usePermissions();
  const connectPollRef = useRef(null);
  const gmailTimerRef = useRef(null);
  const gmailMsgHandlerRef = useRef(null);
  const loadSeqRef = useRef(0);
  const busyRef = useRef(new Set());
  // Synchronous duplicate guard: state flags (apiKeySaving etc.) only take
  // effect after a re-render, so a fast double submit slipped through.
  function claimBusy(key) {
    if (busyRef.current.has(key)) return false;
    busyRef.current.add(key);
    return true;
  }
  function releaseBusy(key) { busyRef.current.delete(key); }

  useEffect(() => {
    loadAll();
    const iv = setInterval(loadAll, 15_000);
    return () => {
      loadSeqRef.current++;
      clearInterval(iv);
      // OAuth connect poll + Gmail fallback timer/listener must not outlive
      // the page — they call loadAll/setState.
      if (connectPollRef.current) clearInterval(connectPollRef.current);
      if (gmailTimerRef.current) clearTimeout(gmailTimerRef.current);
      if (gmailMsgHandlerRef.current) window.removeEventListener('message', gmailMsgHandlerRef.current);
    };
  }, []);

  // Returns the freshly fetched platforms list (or null on failure) so
  // pollers can inspect current data instead of a stale state closure.
  async function loadAll() {
    // Sequence guard: the 15s refresh, OAuth poller and post-action reloads
    // overlap; a slower earlier load must not overwrite a newer one.
    const seq = ++loadSeqRef.current;
    try {
      // Mailbox/Gmail/data-key failures used to be swallowed into empty
      // defaults, rendering as "no mailboxes / Gmail not configured".
      const capture = (key) => (e) => { sectionErr[key] = e; return null; };
      const sectionErr = { mailboxes: null, gmail: null, dataKeys: null };
      const [p, s, mRaw, gRaw, dkRaw] = await Promise.all([
        api.listPublishPlatforms(),
        api.listScheduledPublishes({ limit: 50 }),
        api.listMailboxes().catch(capture('mailboxes')),
        api.getGmailOAuthStatus().catch(capture('gmail')),
        (api.getDataApiKeys ? api.getDataApiKeys() : Promise.resolve({ keys: {} })).catch(capture('dataKeys')),
      ]);
      const m = mRaw || { items: [], envFallback: null };
      const g = gRaw || { configured: false };
      const dk = dkRaw || { keys: {} };
      if (seq !== loadSeqRef.current) return null;
      const platformList = Array.isArray(p.platforms) ? p.platforms : [];
      setPlatforms(platformList);
      setSchedules(Array.isArray(s.items) ? s.items : []);
      // Preserve last-good section data on a transient section failure.
      if (mRaw) { setMailboxes(Array.isArray(m.items) ? m.items : []); setEnvFallback(m.envFallback || null); }
      if (gRaw) setGmailConfigured(!!g.configured);
      if (dkRaw) setYtKey(dk.keys?.youtube || null);
      setSectionErrors(sectionErr);
      setLoadError(null);
      setLoading(false);
      return platformList;
    } catch (e) {
      if (seq !== loadSeqRef.current) return null;
      // Don't let a failed load masquerade as "nothing connected yet".
      setLoadError(e);
      setLoading(false);
      return null;
    }
  }

  async function handleConnectGmail() {
    if (!claimBusy('gmail-connect')) return;
    try {
      const r = await api.initGmailOAuth();
      if (!isSafeHttpUrl(r.url)) throw new Error(t('common.error'));
      window.open(r.url, 'gmail-oauth', 'width=520,height=700');
      // Listen for the callback postMessage so we can reload without the
      // user having to do anything.
      if (gmailMsgHandlerRef.current) window.removeEventListener('message', gmailMsgHandlerRef.current);
      const onMsg = (e) => {
        if (e.origin !== window.location.origin) return;
        if (e?.data?.type === 'gmail-oauth-complete') {
          window.removeEventListener('message', onMsg);
          if (gmailMsgHandlerRef.current === onMsg) gmailMsgHandlerRef.current = null;
          toast.success(t('connections.mailbox_gmail_connected'));
          loadAll();
        }
      };
      gmailMsgHandlerRef.current = onMsg;
      window.addEventListener('message', onMsg);
      // Also re-poll after 45s in case the postMessage is blocked (cross-origin).
      if (gmailTimerRef.current) clearTimeout(gmailTimerRef.current);
      gmailTimerRef.current = setTimeout(() => {
        window.removeEventListener('message', onMsg);
        if (gmailMsgHandlerRef.current === onMsg) gmailMsgHandlerRef.current = null;
        gmailTimerRef.current = null;
        loadAll();
      }, 45_000);
    } catch (e) { toast.error(e.message); } finally { releaseBusy('gmail-connect'); }
  }

  async function handleSaveMailbox(form) {
    if (!claimBusy('mailbox-save')) return;
    try {
      if (form.id && form.id !== 'new') {
        await api.updateMailbox(form.id, form);
      } else {
        await api.createMailbox(form);
      }
      toast.success(t('connections.mailbox_saved'));
      setMailboxEditor(null);
      loadAll();
    } catch (e) { toast.error(e.message); } finally { releaseBusy('mailbox-save'); }
  }
  async function handleDeleteMailbox(id) {
    const ok = await confirmDialog(t('connections.mailbox_confirm_delete'), { title: t('connections.mailbox_delete_title'), danger: true });
    if (!ok) return;
    try {
      await api.deleteMailbox(id);
      toast.success(t('connections.mailbox_deleted'));
      loadAll();
    } catch (e) { toast.error(e.message); }
  }
  async function handleVerifyMailbox(id) {
    try {
      const r = await api.verifyMailbox(id);
      toast[r.verified ? 'success' : 'error'](r.verified ? t('connections.mailbox_verified') : (r.error || t('connections.mailbox_verify_failed')));
      loadAll();
    } catch (e) { toast.error(e.message); }
  }

  const [dnsResult, setDnsResult] = useState(null);
  async function handleDnsCheck(id) {
    try {
      const r = await api.dnsCheckMailbox(id);
      setDnsResult(r);
    } catch (e) { toast.error(e.message); }
  }

  async function handleConnect(platform) {
    const p = platforms.find(x => x.id === platform);
    if (p?.kind === 'api_key') {
      const initial = {};
      for (const f of (p.fields || [])) initial[f.name] = '';
      setApiKeyValues(initial);
      setApiKeyErrors({});
      setApiKeyModal(p);
      return;
    }
    if (!claimBusy(`connect:${platform}`)) return;
    try {
      const r = await api.initOAuth(platform);
      if (!isSafeHttpUrl(r.authorize_url)) throw new Error(t('common.error'));
      window.open(r.authorize_url, '_blank', 'width=640,height=720');
      toast.info(t('connections.oauth_info'));
      let tries = 0;
      if (connectPollRef.current) clearInterval(connectPollRef.current);
      connectPollRef.current = setInterval(async () => {
        tries++;
        // Read the freshly fetched list — the `platforms` state in this
        // closure is frozen at click time and would never show `connection`.
        const fresh = await loadAll();
        const row = (fresh || []).find(x => x.id === platform);
        if (row?.connection || tries > 60) {
          clearInterval(connectPollRef.current);
          connectPollRef.current = null;
        }
      }, 2000);
    } catch (e) {
      toast.error(e.message);
    } finally { releaseBusy(`connect:${platform}`); }
  }

  async function handleDisconnect(platform) {
    const ok = await confirmDialog(t('connections.confirm_disconnect', { platform }), { title: t('connections.disconnect_title'), danger: true, confirmText: t('connections.disconnect') });
    if (!ok) return;
    try {
      await api.disconnectPlatform(platform);
      toast.success(t('connections.disconnected'));
      loadAll();
    } catch (e) { toast.error(e.message); }
  }

  // Medium / Ghost / WordPress credential validation. Empty or malformed
  // values must fail here with a visible per-field error — never reach the
  // server and never look like a successful connect.
  function validateApiKeyField(f, raw) {
    const v = String(raw || '').trim();
    if (!v) return t('connections.field_required', { label: f.label });
    if (f.name === 'site_url') {
      try {
        const u = new URL(v);
        if (!['http:', 'https:'].includes(u.protocol) || !u.hostname) throw new Error('bad url');
      } catch {
        return `${f.label} must be a valid URL, e.g. https://yoursite.com`;
      }
    }
    if (f.name === 'admin_api_key' && !/^[^:\s]+:[^:\s]+$/.test(v)) {
      return 'Admin API Key must be in id:secret format (Ghost Admin → Integrations → Add custom integration).';
    }
    if (f.name === 'integration_token' && /\s/.test(v)) {
      return `${f.label} must not contain spaces.`;
    }
    return '';
  }

  async function handleApiKeySubmit() {
    if (!apiKeyModal || !claimBusy('api-key-submit')) return;
    const errors = {};
    const fields = {};
    for (const f of apiKeyModal.fields) {
      fields[f.name] = String(apiKeyValues[f.name] || '').trim();
      const err = validateApiKeyField(f, fields[f.name]);
      if (err) errors[f.name] = err;
    }
    setApiKeyErrors(errors);
    const firstError = Object.values(errors)[0];
    if (firstError) { releaseBusy('api-key-submit'); toast.error(firstError); return; }
    setApiKeySaving(true);
    try {
      const ws = window.__CreatorX_workspace_id;
      const headers = { 'Content-Type': 'application/json', ...csrfHeaders('POST') };
      if (ws) headers['X-Workspace-Id'] = ws;
      const r = await fetch(`${API_BASE}/publish/connect/${apiKeyModal.id}`, {
        method: 'POST', headers, credentials: 'same-origin', body: JSON.stringify({ fields }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Failed to connect');
      toast.success(t('connections.connected_msg', { platform: apiKeyModal.label, name: data.account_name }));
      setApiKeyModal(null);
      loadAll();
    } catch (e) {
      toast.error(e.message);
    }
    releaseBusy('api-key-submit');
    setApiKeySaving(false);
  }


  function openSetup(p) {
    setSetupValues({ client_id: '', client_secret: '' });
    setSetupModal(p);
  }

  async function handleSetupSubmit() {
    if (!setupModal || !claimBusy('oauth-setup')) return;
    const client_id = setupValues.client_id.trim();
    const client_secret = setupValues.client_secret.trim();
    if (!client_id || !client_secret) {
      releaseBusy('oauth-setup');
      toast.error(t('connections.field_required', { label: !client_id ? t('connections.setup_client_id') : t('connections.setup_client_secret') }));
      return;
    }
    setSetupSaving(true);
    try {
      await api.saveOAuthCredentials(setupModal.id, { client_id, client_secret });
      toast.success(t('connections.setup_saved', { platform: setupModal.label }));
      setSetupModal(null);
      setSetupValues({ client_id: '', client_secret: '' });
      loadAll();
    } catch (e) { toast.error(e.message); }
    releaseBusy('oauth-setup');
    setSetupSaving(false);
  }

  async function handleRemoveSetup(p) {
    const ok = await confirmDialog(t('connections.setup_remove_confirm', { platform: p.label }), { title: t('connections.setup_remove'), danger: true });
    if (!ok) return;
    try {
      await api.deleteOAuthCredentials(p.id);
      toast.success(t('connections.setup_removed', { platform: p.label }));
      loadAll();
    } catch (e) { toast.error(e.message); }
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t('connections.setup_copied'));
    } catch { /* clipboard unavailable — user can select the readonly field */ }
  }


  async function handleSaveYtKey() {
    const key = ytKeyValue.trim();
    if (!key || !claimBusy('yt-key')) return;
    setYtKeySaving(true);
    try {
      await api.saveDataApiKey('youtube', key);
      toast.success(t('connections.yt_key_saved'));
      setYtKeyValue('');
      loadAll();
    } catch (e) { toast.error(e.message); }
    releaseBusy('yt-key');
    setYtKeySaving(false);
  }

  async function handleRemoveYtKey() {
    try {
      await api.deleteDataApiKey('youtube');
      toast.success(t('connections.yt_key_removed'));
      loadAll();
    } catch (e) { toast.error(e.message); }
  }

  async function handleCancelSchedule(id) {
    const ok = await confirmDialog(t('connections.cancel_prompt'), { title: t('connections.cancel_title') });
    if (!ok) return;
    try {
      await api.cancelScheduledPublish(id);
      toast.success(t('connections.cancelled'));
      loadAll();
    } catch (e) { toast.error(e.message); }
  }

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <div>
          <h2>{t('connections.title')}</h2>
          <p>{t('connections.subtitle')}</p>
        </div>
      </div>

      {/* A failed load previously rendered as "no platforms / no mailboxes",
          identical to a fresh workspace. Show the failure + a retry. */}
      {loadError && (
        <ErrorCard error={loadError} onRetry={loadAll} compact={platforms.length > 0 || mailboxes.length > 0} />
      )}

      <ByokCard />

      {/* Mailbox accounts */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>{t('connections.mailbox_section')}</h3>
          {can('mailbox.manage') && (
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                if (gmailConfigured) { handleConnectGmail(); return; }
                const gmail = platforms.find(x => x.id === 'gmail');
                if (gmail) openSetup(gmail);
              }}
              title={gmailConfigured ? '' : t('connections.mailbox_gmail_unconfigured')}
            >
              {gmailConfigured ? `✉️ ${t('connections.mailbox_gmail_connect')}` : `✉️ ${t('connections.mailbox_gmail_connect_needs_setup')}`}
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setMailboxEditor('new')}>
              + {t('connections.mailbox_add')}
            </button>
          </div>
          )}
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 0 }}>{t('connections.mailbox_hint')}</p>
        {sectionErrors.gmail && <ErrorCard error={sectionErrors.gmail} onRetry={loadAll} compact />}

        {envFallback && !mailboxes.length && (envFallback.hasResend || envFallback.hasSmtp) && (
          <div className="card" style={{ padding: 12, marginBottom: 10, background: 'var(--bg-elevated)' }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {t('connections.mailbox_env_fallback', {
                provider: envFallback.hasResend ? 'Resend' : 'SMTP',
                email: envFallback.fromEmail || '(unset)',
              })}
            </div>
          </div>
        )}

        {sectionErrors.mailboxes && mailboxes.length === 0 ? (
          <ErrorCard error={sectionErrors.mailboxes} onRetry={loadAll} compact />
        ) : mailboxes.length === 0 ? (
          <div className="empty-state" style={{ padding: 14, fontSize: 13 }}>
            <p>{t('connections.mailbox_empty')}</p>
          </div>
        ) : (
          <div className="responsive-cards">
            {mailboxes.map(mb => (
              <div key={mb.id} className="card" style={{ padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <div style={{ fontWeight: 600 }}>
                    {mb.from_email}
                    {mb.is_default ? <span className="badge badge-purple" style={{ marginLeft: 6, fontSize: 10 }}>{t('connections.mailbox_default')}</span> : null}
                  </div>
                  <span className={`badge ${mb.status === 'active' ? 'badge-green' : 'badge-red'}`}>{mb.status}</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
                  {(mb.provider || 'mailbox').toUpperCase()} · {mb.from_name || t('connections.mailbox_no_name')}
                </div>
                {mb.last_error && (
                  <div style={{ fontSize: 11, color: 'var(--danger)', marginBottom: 8 }}>{mb.last_error}</div>
                )}
                {can('mailbox.manage') && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => setMailboxEditor(mb)}>{t('common.edit')}</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => handleVerifyMailbox(mb.id)}>{t('connections.mailbox_verify')}</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => handleDnsCheck(mb.id)}>{t('connections.mailbox_dns_check')}</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => handleDeleteMailbox(mb.id)}>{t('common.delete')}</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>


      {/* YouTube Data API key (BYOK) — powers Pipeline + Discovery */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
          <h3 style={{ margin: 0 }}>{t('connections.yt_key_title')}</h3>
          {ytKey?.configured ? (
            <span className="badge badge-green" style={{ fontSize: 10 }}>
              {ytKey.configured_source === 'workspace' ? t('connections.yt_key_yours', { hint: ytKey.hint || '' }) : t('connections.yt_key_env')}
            </span>
          ) : (
            <span className="badge badge-orange" style={{ fontSize: 10 }}>{t('connections.yt_key_none')}</span>
          )}
        </div>
        {sectionErrors.dataKeys && !ytKey && <ErrorCard error={sectionErrors.dataKeys} onRetry={loadAll} compact />}
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 0 }}>
          {t('connections.yt_key_hint')}{' '}
          <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>
            {t('connections.yt_key_open')} →
          </a>
        </p>
        {can('connection.manage') && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              className="form-input" type="password" name="youtube_api_key"
              autoComplete="new-password" autoCapitalize="off" spellCheck={false}
              placeholder={t('connections.yt_key_placeholder')}
              value={ytKeyValue}
              onChange={e => setYtKeyValue(e.target.value)}
              style={{ flex: '1 1 220px', minWidth: 0 }}
            />
            <button className="btn btn-primary btn-sm" onClick={handleSaveYtKey} disabled={ytKeySaving || !ytKeyValue.trim()}>
              {t('connections.yt_key_save')}
            </button>
            {ytKey?.configured_source === 'workspace' && (
              <button className="btn btn-secondary btn-sm" onClick={handleRemoveYtKey}>{t('connections.yt_key_remove')}</button>
            )}
          </div>
        )}
      </div>

      {/* Platforms */}
      <div className="card">
        <h3 style={{ marginBottom: 14 }}>{t('connections.platforms')}</h3>
        {loading ? <div className="empty-state"><p>{t('common.loading')}</p></div> :
          <div className="responsive-cards">
            {platforms.map(p => (
              <div key={p.id} className="card" style={{ padding: 14, border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ fontWeight: 600 }}>{p.label}</div>
                  {p.connection ? (
                    <span className="badge badge-green" style={{ fontSize: 10 }}>{t('connections.connected')}</span>
                  ) : p.configured ? (
                    <span className="badge badge-gray" style={{ fontSize: 10 }}>{t('connections.available')}</span>
                  ) : (
                    <span className="badge badge-orange" style={{ fontSize: 10 }}>{t('connections.needs_setup')}</span>
                  )}
                </div>
                {p.connection ? (
                  <>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8 }}>
                      {p.connection.account_name || t('connections.connected')}
                      {p.connection.expires_at && (
                        <span style={{ color: 'var(--text-muted)', marginLeft: 8 }}>
                          {t('connections.expires', { date: new Date(p.connection.expires_at).toLocaleDateString() })}
                        </span>
                      )}
                    </div>
                    {can('connection.manage') && <button className="btn btn-secondary btn-sm" onClick={() => handleDisconnect(p.id)}>{t('connections.disconnect')}</button>}
                  </>
                ) : (
                  <>
                    {p.kind === 'oauth' && p.configured && (
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8 }}>
                        {p.configured_source === 'workspace'
                          ? t('connections.setup_your_app', { hint: p.client_id_hint || '' })
                          : t('connections.setup_env_app')}
                      </div>
                    )}
                    {!p.configured && (
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8 }}>
                        {can('connection.manage') ? t('connections.admin_setup') : t('connections.admin_setup_no_permission')}
                      </div>
                    )}
                    {can('connection.manage') && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {p.configured ? (
                          <button className="btn btn-primary btn-sm" onClick={() => handleConnect(p.id)}>
                            {t('connections.connect_cta', { platform: p.label })}
                          </button>
                        ) : p.kind === 'oauth' ? (
                          <button className="btn btn-primary btn-sm" onClick={() => openSetup(p)}>
                            {t('connections.setup_cta', { platform: p.label })}
                          </button>
                        ) : null}
                        {p.kind === 'oauth' && p.configured && (
                          <button className="btn btn-secondary btn-sm" onClick={() => openSetup(p)}>
                            {t('connections.setup_edit')}
                          </button>
                        )}
                        {p.kind === 'oauth' && p.has_workspace_credentials && (
                          <button className="btn btn-secondary btn-sm" onClick={() => handleRemoveSetup(p)}>
                            {t('connections.setup_remove')}
                          </button>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        }
      </div>

      {/* Scheduled publishes */}
      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginBottom: 14 }}>{t('connections.scheduled', { count: schedules.length })}</h3>
        {schedules.length === 0 ? (
          <div className="empty-state"><p>{t('connections.scheduled_empty')}</p></div>
        ) : (
          <div className="table-container">
            <table>
              <thead><tr><th>{t('connections.col_content')}</th><th>{t('connections.col_platforms')}</th><th>{t('connections.col_when')}</th><th>{t('connections.col_status')}</th><th></th></tr></thead>
              <tbody>
                {schedules.map(s => (
                  <tr key={s.id}>
                    <td style={{ maxWidth: 340 }}>
                      <div style={{ fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {s.content_snapshot?.title || s.content_snapshot?.body?.slice(0, 80) || t('calendar.no_title')}
                      </div>
                    </td>
                    <td style={{ fontSize: 11 }}>
                      {(s.platforms || []).map(p => (
                        <span key={p} className="badge badge-gray" style={{ fontSize: 10, marginRight: 4 }}>{p}</span>
                      ))}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(s.scheduled_at).toLocaleString()}</td>
                    <td>
                      <span className={`badge ${s.status === 'complete' ? 'badge-green' :
                          s.status === 'error' ? 'badge-red' :
                            s.status === 'running' ? 'badge-orange' :
                              s.status === 'cancelled' ? 'badge-gray' : 'badge-purple'
                        }`}>{t(`calendar.status_${s.status}`)}</span>
                    </td>
                    <td>
                      {s.status === 'pending' && can('content.delete') && (
                        <button className="btn btn-sm btn-secondary" onClick={() => handleCancelSchedule(s.id)}>{t('common.cancel')}</button>
                      )}
                      {s.status === 'complete' && s.result?.results && (
                        <details style={{ fontSize: 12 }}>
                          <summary style={{ cursor: 'pointer', color: 'var(--accent)' }}>{t('connections.open_urls')}</summary>
                          <div style={{ marginTop: 6 }}>
                            {s.result.results.map(r => (
                              <div key={r.platform} style={{ marginBottom: 4 }}>
                                {isSafeHttpUrl(r.intent_url) ? (
                                  <a href={safeHref(r.intent_url)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', fontSize: 11 }}>
                                    {r.platform} →
                                  </a>
                                ) : (
                                  <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>{r.platform}</span>
                                )}
                              </div>
                            ))}
                          </div>
                        </details>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {dnsResult && (
        <DnsCheckModal result={dnsResult} onClose={() => setDnsResult(null)} t={t} />
      )}

      {mailboxEditor && (
        <MailboxEditorModal
          mailbox={mailboxEditor === 'new' ? null : mailboxEditor}
          onCancel={() => setMailboxEditor(null)}
          onSave={handleSaveMailbox}
          t={t}
        />
      )}


      {setupModal && (
        <Modal
          onClose={() => { if (!setupSaving) setSetupModal(null); }}
          labelledBy="connections-oauth-setup-title"
          overlayClassName=""
          overlayStyle={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 100,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
          className="card"
          style={{ maxWidth: 520, width: '92%', padding: 24, maxHeight: '88vh', overflowY: 'auto' }}
        >
          <h3 id="connections-oauth-setup-title" style={{ marginTop: 0 }}>{t('connections.setup_title', { platform: setupModal.label })}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{t('connections.setup_intro')}</p>
          {setupModal.setup_steps && (
            <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{setupModal.setup_steps}</p>
          )}
          {setupModal.setup_url && isSafeHttpUrl(setupModal.setup_url) && (
            <p style={{ fontSize: 13 }}>
              <a href={safeHref(setupModal.setup_url)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>
                {t('connections.setup_open_console', { platform: setupModal.label })} →
              </a>
            </p>
          )}
          {setupModal.redirect_uri && (
            <FormField label={t('connections.setup_redirect_label')} style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <input className="form-input" readOnly value={setupModal.redirect_uri} onFocus={e => e.target.select()} style={{ flex: 1, fontSize: 12 }} />
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyText(setupModal.redirect_uri)}>{t('connections.setup_copy')}</button>
              </div>
            </FormField>
          )}
          {setupModal.id === 'gmail' && (
            <FormField label={t('connections.setup_redirect_gmail_label')} style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <input className="form-input" readOnly value={`${window.location.origin}/api/mailboxes/oauth/gmail/callback`} onFocus={e => e.target.select()} style={{ flex: 1, fontSize: 12 }} />
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyText(`${window.location.origin}/api/mailboxes/oauth/gmail/callback`)}>{t('connections.setup_copy')}</button>
              </div>
            </FormField>
          )}
          <form noValidate onSubmit={e => { e.preventDefault(); handleSetupSubmit(); }}>
            <FormField label={t('connections.setup_client_id')} required style={{ marginBottom: 12 }}>
              <input
                className="form-input" style={{ width: '100%' }}
                name="client_id" autoComplete="off" autoCapitalize="off" spellCheck={false}
                value={setupValues.client_id}
                onChange={e => setSetupValues(v => ({ ...v, client_id: e.target.value }))}
              />
            </FormField>
            <FormField label={t('connections.setup_client_secret')} hint={t('connections.setup_secret_help')} required style={{ marginBottom: 12 }}>
              <input
                className="form-input" style={{ width: '100%' }}
                type="password" name="client_secret" autoComplete="new-password" autoCapitalize="off" spellCheck={false}
                value={setupValues.client_secret}
                onChange={e => setSetupValues(v => ({ ...v, client_secret: e.target.value }))}
              />
            </FormField>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setSetupModal(null)} disabled={setupSaving}>{t('common.cancel')}</button>
              <button type="submit" className="btn btn-primary" disabled={setupSaving}>
                {setupSaving ? t('connections.setup_saving') : t('connections.setup_save')}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {apiKeyModal && (
        <Modal
          onClose={() => { if (!apiKeySaving) setApiKeyModal(null); }}
          labelledBy="connections-api-key-title"
          overlayClassName=""
          overlayStyle={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 100,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
          className="card"
          style={{ maxWidth: 480, width: '90%', padding: 24 }}
        >
          <h3 id="connections-api-key-title" style={{ marginTop: 0 }}>{t('connections.api_key_modal_title', { platform: apiKeyModal.label })}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 16 }}>
            {t('connections.api_key_modal_help')}
          </p>
          <form noValidate onSubmit={e => { e.preventDefault(); handleApiKeySubmit(); }}>
          {apiKeyModal.fields.map(f => (
            <FormField key={f.name} label={f.label} hint={f.help} required
              error={apiKeyErrors[f.name]} style={{ marginBottom: 12 }}>
              <input
                type={f.type === 'password' ? 'password' : 'text'}
                name={f.name}
                required
                autoComplete={f.type === 'password' ? 'off' : f.name === 'username' ? 'username' : f.name === 'site_url' ? 'url' : 'off'}
                inputMode={f.name === 'site_url' ? 'url' : undefined}
                autoCapitalize="off"
                spellCheck={false}
                value={apiKeyValues[f.name] || ''}
                onChange={e => {
                  setApiKeyValues(v => ({ ...v, [f.name]: e.target.value }));
                  setApiKeyErrors(v => (v[f.name] ? { ...v, [f.name]: '' } : v));
                }}
                className="form-input"
                style={{ width: '100%' }}
              />
            </FormField>
          ))}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setApiKeyModal(null)} disabled={apiKeySaving}>{t('common.cancel')}</button>
            <button type="submit" className="btn btn-primary" disabled={apiKeySaving}>
              {apiKeySaving ? t('connections.api_key_connecting') : t('connections.connect')}
            </button>
          </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function DnsCheckModal({ result, onClose, t }) {
  result = {
    domain: result?.domain || '',
    spf: result?.spf || {},
    dmarc: result?.dmarc || {},
    dkim: { found: result?.dkim?.found || {}, selectors_checked: result?.dkim?.selectors_checked || [] },
    advice: Array.isArray(result?.advice) ? result.advice : [],
  };
  const ok = result.spf.present && result.dmarc.present && Object.keys(result.dkim.found).length > 0;
  return (
    <Modal
      onClose={onClose}
      labelledBy="connections-dns-check-title"
      overlayClassName=""
      overlayStyle={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      className="card"
      style={{ width: 620, maxWidth: '92%', padding: 22, maxHeight: '85vh', overflow: 'auto' }}
    >
      <h3 id="connections-dns-check-title" style={{ marginTop: 0 }}>
        <span aria-hidden="true">{ok ? '✅' : '⚠️'}</span> {t('connections.dns_check_title', { domain: result.domain })}
      </h3>
      <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('connections.dns_check_subtitle')}</p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 13 }}>SPF {result.spf.present ? '✅' : '❌'}</div>
          <pre style={{ fontSize: 11, background: 'var(--bg-elevated)', padding: 8, borderRadius: 4, overflow: 'auto', margin: '4px 0 0' }}>{result.spf.record || t('connections.dns_not_found')}</pre>
        </div>
        <div>
          <div style={{ fontWeight: 600, fontSize: 13 }}>DKIM {Object.keys(result.dkim.found).length > 0 ? '✅' : '❌'}</div>
          {Object.entries(result.dkim.found).length > 0 ? (
            Object.entries(result.dkim.found).map(([sel, rec]) => (
              <div key={sel}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{sel}._domainkey.{result.domain}</div>
                <pre style={{ fontSize: 11, background: 'var(--bg-elevated)', padding: 8, borderRadius: 4, overflow: 'auto', margin: '2px 0 0' }}>{rec}</pre>
              </div>
            ))
          ) : (
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {t('connections.dns_checked_selectors', { selectors: result.dkim.selectors_checked.join(', ') })}
            </div>
          )}
        </div>
        <div>
          <div style={{ fontWeight: 600, fontSize: 13 }}>DMARC {result.dmarc.present ? '✅' : '❌'}</div>
          <pre style={{ fontSize: 11, background: 'var(--bg-elevated)', padding: 8, borderRadius: 4, overflow: 'auto', margin: '4px 0 0' }}>{result.dmarc.record || t('connections.dns_not_found')}</pre>
        </div>
      </div>

      <div style={{ marginBottom: 14 }}>
        <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 6 }}>{t('connections.dns_advice')}</div>
        <ul style={{ fontSize: 12, color: 'var(--text-secondary)', paddingLeft: 18, margin: 0 }}>
          {result.advice.map((a, i) => <li key={i} style={{ marginBottom: 4 }}>{a}</li>)}
        </ul>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn btn-primary" onClick={onClose}>{t('common.close')}</button>
      </div>
    </Modal>
  );
}

function MailboxEditorModal({ mailbox, onCancel, onSave, t }) {
  const isEdit = !!mailbox?.id;
  const [form, setForm] = useState(() => ({
    id: mailbox?.id || 'new',
    provider: mailbox?.provider || 'resend',
    from_email: mailbox?.from_email || '',
    from_name: mailbox?.from_name || '',
    reply_to: mailbox?.reply_to || '',
    signature_html: mailbox?.signature_html || '',
    is_default: mailbox?.is_default || mailbox?.is_default === 1 || false,
    credentials: {
      api_key: '',
      smtp_host: mailbox?.credentials?.smtp_host || '',
      smtp_port: mailbox?.credentials?.smtp_port || 587,
      smtp_user: mailbox?.credentials?.smtp_user || '',
      smtp_pass: '',
    },
  }));

  const providerFields = form.provider === 'resend' ? (
    <FormField
      label={t('connections.mailbox_api_key')}
      hint={isEdit ? t('connections.mailbox_api_key_help_edit') : undefined}
      style={{ marginBottom: 12 }}
    >
      <input
        type="password"
        name="api_key"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        className="form-input"
        placeholder={isEdit ? t('connections.mailbox_api_key_edit_ph') : 're_xxx...'}
        value={form.credentials.api_key || ''}
        onChange={e => setForm(f => ({ ...f, credentials: { ...f.credentials, api_key: e.target.value } }))}
      />
    </FormField>
  ) : (
    <>
      <div style={{ display: 'flex', gap: 10 }}>
        <FormField label={t('connections.smtp_host')} style={{ flex: 2, marginBottom: 12 }}>
          <input className="form-input" value={form.credentials.smtp_host} onChange={e => setForm(f => ({ ...f, credentials: { ...f.credentials, smtp_host: e.target.value } }))} placeholder="smtp.gmail.com" />
        </FormField>
        <FormField label={t('connections.smtp_port')} style={{ flex: 1, marginBottom: 12 }}>
          <input type="number" className="form-input" value={form.credentials.smtp_port} onChange={e => setForm(f => ({ ...f, credentials: { ...f.credentials, smtp_port: parseInt(e.target.value) || 587 } }))} />
        </FormField>
      </div>
      <FormField label={t('connections.smtp_user')} style={{ marginBottom: 10 }}>
        <input name="smtp_user" autoComplete="username" autoCapitalize="off" spellCheck={false} className="form-input" value={form.credentials.smtp_user} onChange={e => setForm(f => ({ ...f, credentials: { ...f.credentials, smtp_user: e.target.value } }))} />
      </FormField>
      <FormField label={t('connections.smtp_password')} style={{ marginBottom: 12 }}>
        <input type="password" name="smtp_pass" autoComplete="new-password" autoCapitalize="off" spellCheck={false} className="form-input" placeholder={isEdit ? t('connections.mailbox_api_key_edit_ph') : ''} value={form.credentials.smtp_pass} onChange={e => setForm(f => ({ ...f, credentials: { ...f.credentials, smtp_pass: e.target.value } }))} />
      </FormField>
    </>
  );

  function submit() {
    // On edit with no new credential entered, strip empties so server keeps existing.
    const creds = { ...form.credentials };
    if (isEdit) {
      for (const k of Object.keys(creds)) {
        if (creds[k] === '' || creds[k] == null) delete creds[k];
      }
    }
    onSave({
      id: form.id,
      provider: form.provider,
      from_email: form.from_email,
      from_name: form.from_name,
      reply_to: form.reply_to || null,
      signature_html: form.signature_html || null,
      is_default: !!form.is_default,
      credentials: creds,
    });
  }

  return (
    <Modal
      onClose={onCancel}
      labelledBy="connections-mailbox-editor-title"
      overlayClassName=""
      overlayStyle={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      className="card"
      style={{ width: 520, maxWidth: '90%', padding: 20, maxHeight: '85vh', overflowY: 'auto' }}
    >
      <h3 id="connections-mailbox-editor-title" style={{ marginTop: 0 }}>{isEdit ? t('connections.mailbox_edit_title') : t('connections.mailbox_add_title')}</h3>

      <FormField label={t('connections.mailbox_provider')} style={{ marginBottom: 12 }}>
        <select className="form-select" value={form.provider} disabled={isEdit} onChange={e => setForm(f => ({ ...f, provider: e.target.value }))}>
          <option value="resend">Resend</option>
          <option value="smtp">SMTP</option>
        </select>
      </FormField>

      <div style={{ display: 'flex', gap: 10 }}>
        <FormField label={t('connections.mailbox_from_email')} required style={{ flex: 1, marginBottom: 12 }}>
          <input type="email" className="form-input" value={form.from_email} onChange={e => setForm(f => ({ ...f, from_email: e.target.value }))} placeholder="you@yourdomain.com" />
        </FormField>
        <FormField label={t('connections.mailbox_from_name')} style={{ flex: 1, marginBottom: 12 }}>
          <input className="form-input" value={form.from_name} onChange={e => setForm(f => ({ ...f, from_name: e.target.value }))} />
        </FormField>
      </div>

      <FormField label={t('connections.mailbox_reply_to')} style={{ marginBottom: 12 }}>
        <input type="email" className="form-input" value={form.reply_to} onChange={e => setForm(f => ({ ...f, reply_to: e.target.value }))} />
      </FormField>

      {providerFields}

      <FormField label={t('connections.mailbox_signature')} style={{ marginBottom: 12 }}>
        <textarea className="form-textarea" style={{ minHeight: 80 }} value={form.signature_html} onChange={e => setForm(f => ({ ...f, signature_html: e.target.value }))} placeholder="&lt;p&gt;Best,&lt;br/&gt;Team&lt;/p&gt;" />
      </FormField>

      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, marginBottom: 16 }}>
        <input type="checkbox" checked={form.is_default} onChange={e => setForm(f => ({ ...f, is_default: e.target.checked }))} />
        {t('connections.mailbox_default_hint')}
      </label>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button className="btn btn-secondary" onClick={onCancel}>{t('common.cancel')}</button>
        <button className="btn btn-primary" onClick={submit} disabled={!form.from_email}>{t('common.save')}</button>
      </div>
    </Modal>
  );
}
