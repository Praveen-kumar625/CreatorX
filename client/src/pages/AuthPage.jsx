/* Author: Praveen Kumar Jayswal */
import { API_BASE } from '../api/client';
import React, { useState, useEffect } from 'react';
import { useAuth } from '../AuthContext';
import { useI18n } from '../i18n';
import PasswordInput from '../components/PasswordInput';
import FormField from '../components/FormField';
import BrandMark from '../components/BrandMark';
import AuthorCredit from '../components/AuthorCredit';
import useSetupStatus from '../hooks/useSetupStatus';

// Login-only page. Account creation is invite-only — admins send invitation
// links handled by AcceptInvitePage (/accept-invite?token=...).
export default function AuthPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', website: '' });
  const { status: setupStatus, setupRequired, registrationOpen, retry: retrySetup } = useSetupStatus();
  const [mode, setMode] = useState('login');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleConfigured, setGoogleConfigured] = useState(false);
  const { login, register } = useAuth();
  const { t } = useI18n();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ssoErr = params.get('sso_error');
    if (ssoErr) {
      setError(t('auth.google_failed', { error: decodeURIComponent(ssoErr) }));
      history.replaceState(null, '', window.location.pathname);
    }
    fetch(`${API_BASE}/auth/google/status`).then(r => r.json()).then(d => setGoogleConfigured(!!d.configured)).catch(() => {});
  }, [t]);

  useEffect(() => {
    if (setupStatus === 'ready' && setupRequired) setMode('register');
  }, [setupStatus, setupRequired]);

  const handleGoogleSignIn = async () => {
    try {
      const r = await fetch(`${API_BASE}/auth/google/init`).then(r => r.json());
      if (r.url) window.location.href = r.url;
      else setError(r.error || t('auth.google_unavailable'));
    } catch (e) { setError(e.message); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'register') await register(form.name, form.email, form.password, form.website);
      else await login(form.email, form.password);
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-header">
          <div className="auth-logo">
            <BrandMark size="lg" />
            <h1>CreatorX</h1>
          </div>
          <p className="auth-subtitle">{t('auth.subtitle')}</p>
          <AuthorCredit variant="auth" label="A CreatorX ledger by" />
        </div>

        <div className="auth-card">
          {googleConfigured && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="btn auth-google-btn"
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  // Google brand guidelines mandate the exact light button
                  // chrome + logo colours; these literals are intentional and
                  // are the only ones exempt from the design.md §0 rule.
                  gap: 10, padding: '10px 16px', background: '#fff', color: '#1a1a1a',
                  border: '1px solid #dadce0', borderRadius: 8, fontSize: 14, fontWeight: 500,
                  marginBottom: 16, cursor: 'pointer',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                </svg>
                {t('auth.continue_google')}
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '16px 0', color: 'var(--text-secondary)', fontSize: 12 }}>
                <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                <span>{t('auth.divider_or')}</span>
                <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
              </div>
            </>
          )}

          {setupStatus === 'loading' && (
            <p role="status" style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center', marginBottom: 16 }}>
              Checking setup…
            </p>
          )}
          {setupStatus === 'error' && (
            <p role="alert" style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center', marginBottom: 16 }}>
              Could not check setup. The server may still be waking up.{' '}
              <button type="button" onClick={retrySetup} style={{ background: 'none', border: 'none', color: 'var(--accent-text, var(--accent))', cursor: 'pointer', fontSize: 13, textDecoration: 'underline' }}>
                Retry
              </button>
            </p>
          )}
          {setupStatus === 'ready' && setupRequired && (
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center', marginBottom: 16 }}>
              Welcome to CreatorX. Create the first admin account to finish setup.
            </p>
          )}
          <form onSubmit={handleSubmit}>
            {/* Honeypot: hidden from humans, bots that fill every field trip the server guard. */}
            <input
              type="text"
              name="website"
              value={form.website}
              onChange={e => setForm(f => ({ ...f, website: e.target.value }))}
              autoComplete="off"
              tabIndex={-1}
              aria-hidden="true"
              style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
            />
            {mode === 'register' && (
              <FormField label="Name" required>
                <input
                  className="form-input"
                  type="text"
                  placeholder="Your name"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  autoComplete="name"
                  required
                />
              </FormField>
            )}
            <FormField label={t('auth.email')} required>
              <input
                className="form-input"
                type="email"
                placeholder={t('auth.email_placeholder')}
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                autoComplete="email"
                required
              />
            </FormField>
            <FormField label={t('auth.password')} required id="auth-password">
              <PasswordInput
                placeholder={t('auth.password_placeholder')}
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                required
              />
            </FormField>

            {error && (
              <div className="auth-error" role="alert">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary auth-submit" disabled={loading || (mode === 'register' && setupStatus === 'loading')}>
              {loading ? t('auth.signing_in') : setupStatus === 'loading' ? 'Checking setup…' : (mode === 'register' ? (setupRequired ? 'Create admin account' : 'Create account') : t('auth.sign_in'))}
            </button>

            <p style={{ fontSize: 12, textAlign: 'center', marginTop: 8 }}>
              <a href="#/forgot-password" style={{ color: 'var(--text-muted)' }}>{t('auth.forgot_password')}</a>
            </p>
          </form>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '16px 0', color: 'var(--text-secondary)', fontSize: 12 }}>
            <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
            <span>{t('auth.divider_or')}</span>
            <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          </div>

          {registrationOpen && !setupRequired && mode === 'login' && (
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); }}
              className="btn btn-primary auth-submit"
              style={{ width: '100%' }}
            >
              New here? Create account
            </button>
          )}
          {registrationOpen && !setupRequired && mode === 'register' && (
            <p style={{ fontSize: 13, textAlign: 'center' }}>
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); }}
                style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', fontSize: 13 }}
              >
                Already have an account? Sign in
              </button>
            </p>
          )}
          <p style={{ fontSize: 12, textAlign: 'center', marginTop: 12 }}>
            <a href="#/signup" style={{ color: 'var(--text-muted)' }}>
              Have an invite code? Use it here (optional)
            </a>
          </p>

          {!registrationOpen && (
            <div className="auth-footer">
              <p style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', marginTop: 12 }}>
                {t('auth.invite_only_note')}
              </p>
            </div>
          )}
        </div>

        <p className="auth-credit">{t('auth.powered_by')}</p>
      </div>
    </div>
  );
}
