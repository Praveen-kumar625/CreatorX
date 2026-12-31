/* Author: Praveen Kumar Jayswal */
import React, { useCallback, useEffect, useState } from 'react';
import { API_BASE } from '../api/client';
import { useI18n } from '../i18n';
import ErrorCard from './ErrorCard';

// Google SSO ("Continue with Google") admin support. The per-workspace
// Google OAuth apps (YouTube / Gmail) already have a setup UI on the
// Connections page, but sign-in SSO is deployment-configured
// (GOOGLE_OAUTH_CLIENT_ID / GOOGLE_OAUTH_CLIENT_SECRET) and previously had
// no admin surface at all: when unconfigured the login button simply never
// appeared, with nothing telling an admin why or what to set. This card
// only reads the public status endpoint — it never accepts or shows a
// secret; credentials stay in the deployment environment.
export default function GoogleSsoAdminCard() {
  const { t } = useI18n();
  const [state, setState] = useState({ status: 'loading', configured: false, error: null });

  const load = useCallback(async () => {
    setState(s => ({ ...s, status: 'loading', error: null }));
    try {
      const r = await fetch(`${API_BASE}/auth/google/status`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      setState({ status: 'ready', configured: !!d.configured, error: null });
    } catch (e) {
      setState({ status: 'error', configured: false, error: e });
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const expectedRedirect = `${window.location.origin}${API_BASE}/auth/google/callback`;

  return (
    <div className="card" style={{ maxWidth: 640, marginTop: 16 }} data-testid="google-sso-admin-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0 }}>{t('connections.google_sso_title')}</h3>
        {state.status === 'ready' && (
          <span className={`badge ${state.configured ? 'badge-green' : 'badge-orange'}`}>
            {state.configured ? t('connections.google_sso_configured') : t('connections.google_sso_not_configured')}
          </span>
        )}
      </div>
      {state.status === 'loading' && <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{t('common.loading')}</p>}
      {state.status === 'error' && <ErrorCard error={state.error} onRetry={load} compact />}
      {state.status === 'ready' && (
        <>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {state.configured ? t('connections.google_sso_on_hint') : t('connections.google_sso_off_hint')}
          </p>
          <ol style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, paddingLeft: 18 }}>
            <li>
              {t('connections.google_sso_step_console')}{' '}
              <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>
                console.cloud.google.com/apis/credentials
              </a>
            </li>
            <li>
              {t('connections.google_sso_step_redirect')}{' '}
              <code style={{ fontSize: 12, wordBreak: 'break-all' }}>{expectedRedirect}</code>
              {' '}{t('connections.google_sso_redirect_env_note')}
            </li>
            <li>
              {t('connections.google_sso_step_env')}{' '}
              <code style={{ fontSize: 12 }}>GOOGLE_OAUTH_CLIENT_ID</code>{' / '}
              <code style={{ fontSize: 12 }}>GOOGLE_OAUTH_CLIENT_SECRET</code>
            </li>
          </ol>
          <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('connections.google_sso_secret_note')}</p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={load}>{t('common.refresh')}</button>
        </>
      )}
    </div>
  );
}
