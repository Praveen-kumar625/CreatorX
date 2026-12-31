/* Author: Praveen Kumar Jayswal */
import { API_BASE } from './api/client';
import React, { useState, useEffect, Suspense, lazy } from 'react';
import { formatINR } from './utils/currency';
import { Routes, Route, NavLink, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { CampaignProvider, useCampaign } from './CampaignContext';
import { ToastProvider } from './components/Toast';
import { ConfirmProvider } from './components/ConfirmDialog';
import { I18nProvider, useI18n } from './i18n';
import { WorkspaceProvider } from './WorkspaceContext';
import { PermissionProvider, usePermissions } from './PermissionContext';
import LanguageSwitcher from './components/LanguageSwitcher';
import WorkspaceSwitcher from './components/WorkspaceSwitcher';
import GlobalContextBanners from './components/GlobalContextBanners';
import AuthorCredit from './components/AuthorCredit';
import AuthPage from './pages/AuthPage';
import LandingPage from './pages/LandingPage';
import AcceptInvitePage from './pages/AcceptInvitePage';
import SignupWithCodePage from './pages/SignupWithCodePage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import NotFoundPage from './components/NotFoundPage';
import ErrorBoundary from './components/ErrorBoundary';
import CommandPalette from './components/CommandPalette';
import OnboardingTour from './components/OnboardingTour';
import BrandMark from './components/BrandMark';
import { Activity, BarChart3, CalendarDays, ChevronDown, FileText, Globe2, Inbox, KeyRound, Layers3, Link2, Megaphone, Menu, PenTool, RefreshCw, Rocket, Search, Settings2, ShieldCheck, Star, Store, TrendingUp, UserRound, Users, Workflow, LogOut, CircleHelp } from 'lucide-react';

// Route-level code splitting: public/auth stay eager; product screens load on demand.
const CampaignList = lazy(() => import('./pages/CampaignList'));
const CampaignDetail = lazy(() => import('./pages/CampaignDetail'));
const ContactModule = lazy(() => import('./pages/ContactModule'));
const KolDatabase = lazy(() => import('./pages/KolDatabase'));
const MarketplacePage = lazy(() => import('./pages/MarketplacePage'));
const PipelinePage = lazy(() => import('./pages/PipelinePage'));
const UsersPage = lazy(() => import('./pages/UsersPage'));
const AgentsPage = lazy(() => import('./pages/AgentsPage'));
const ContentStudio = lazy(() => import('./pages/ContentStudio'));
const ConductorPage = lazy(() => import('./pages/ConductorPage'));
const ConnectionsPage = lazy(() => import('./pages/ConnectionsPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const CommunityInboxPage = lazy(() => import('./pages/CommunityInboxPage'));
const AdsPage = lazy(() => import('./pages/AdsPage'));
const TranslatePage = lazy(() => import('./pages/TranslatePage'));
const InviteCodesPage = lazy(() => import('./pages/InviteCodesPage'));
const ApifyRunsPage = lazy(() => import('./pages/ApifyRunsPage'));
const DiscoveryPage = lazy(() => import('./pages/DiscoveryPage'));
const ReviewsPage = lazy(() => import('./pages/ReviewsPage'));
const ChangelogPage = lazy(() => import('./pages/ChangelogPage'));
const WorkspaceSettingsPage = lazy(() => import('./pages/WorkspaceSettingsPage'));
const RoiDashboard = lazy(() => import('./pages/RoiDashboard'));
const InfluencerIntelPage = lazy(() => import('./pages/InfluencerIntelPage'));

function PageFallback() {
  const { t } = useI18n();
  return <div className="page-container"><div className="empty-state"><p>{t('common.loading')}</p></div></div>;
}

function useNavItems(user, can) {
  const { t } = useI18n();
  // Platform-admin surfaces (invite codes, Apify runs) key off the global
  // account role; /users keys off the effective user.manage permission, so
  // viewers/editors never see a nav entry that only leads to "admin
  // required". Fails closed while permissions load.
  const isAdmin = user?.role === 'admin';
  const items = [
    { path: '/conductor', label: t('nav.conductor'), icon: <Activity aria-hidden="true" /> },
    { path: '/studio', label: t('nav.studio'), icon: <PenTool aria-hidden="true" /> },
    { path: '/calendar', label: t('nav.calendar'), icon: <CalendarDays aria-hidden="true" /> },
    { path: '/connections', label: t('nav.connections'), icon: <Link2 aria-hidden="true" /> },
    { path: '/analytics', label: t('nav.analytics'), icon: <BarChart3 aria-hidden="true" /> },
    { path: '/inbox', label: t('nav.community'), icon: <Inbox aria-hidden="true" /> },
    { path: '/ads', label: t('nav.ads'), icon: <Megaphone aria-hidden="true" /> },
    { path: '/translate', label: t('nav.translate'), icon: <Globe2 aria-hidden="true" /> },
    { path: '/agents', label: t('nav.agents'), icon: <Settings2 aria-hidden="true" /> },
    { path: '/pipeline', label: t('nav.pipeline'), icon: <Workflow aria-hidden="true" /> },
    { path: '/campaigns', label: t('nav.campaigns'), icon: <Layers3 aria-hidden="true" /> },
    { path: '/roi', label: t('nav.roi'), icon: <TrendingUp aria-hidden="true" /> },
    { path: '/intel', label: t('nav.intel'), icon: <TrendingUp aria-hidden="true" /> },
    { path: '/contacts', label: t('nav.contacts'), icon: <Rocket aria-hidden="true" /> },
    { path: '/kol-database', label: t('nav.kol_database'), icon: <Users aria-hidden="true" /> },
    { path: '/marketplace', label: t('nav.marketplace'), icon: <Store aria-hidden="true" /> },
    { path: '/discovery', label: t('nav.discovery'), icon: <Search aria-hidden="true" /> },
    { path: '/reviews', label: t('nav.reviews'), icon: <Star aria-hidden="true" /> },
  ];
  if (can('user.manage')) {
    items.push({ path: '/users', label: t('nav.users'), icon: <UserRound aria-hidden="true" /> });
  }
  if (isAdmin) {
    items.push({
      path: '/invite-codes',
      label: t('nav.invite_codes'),
      icon: <KeyRound aria-hidden="true" />,
    });
    items.push({
      path: '/apify-runs',
      label: t('nav.apify_runs'),
      icon: <RefreshCw aria-hidden="true" />,
    });
  }
  return items;
}

// True only for the exact hash route (or its query/sub-path), so
// "#/signup-malicious" cannot hijack the public signup flow via prefix.
function isHashRoute(route) {
  const hash = window.location.hash || '';
  return hash === `#${route}` || hash.startsWith(`#${route}?`) || hash.startsWith(`#${route}/`);
}

// Platform-admin routes: hidden from nav for non-admins, but the route
// itself must also refuse — a typed URL rendered the admin page shell.
function AdminRoute({ children }) {
  const { user } = useAuth();
  if (user?.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

function AppContent() {
  const { user, loading, logout, retryAttempt = 1, authError = null, retrySession, dismissSessionCheck } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isMobileNav, setIsMobileNav] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches);
  useEffect(() => { const mq = window.matchMedia('(max-width: 768px)'); const on = () => setIsMobileNav(mq.matches); mq.addEventListener?.('change', on); return () => mq.removeEventListener?.('change', on); }, []);
  const [hasUnreadChangelog, setHasUnreadChangelog] = useState(false);
  const { t } = useI18n();
  const { can, isAdmin: isEffectiveAdmin } = usePermissions();
  const navItems = useNavItems(user, can);

  // Check changelog on mount + when route changes to /changelog so the badge
  // updates immediately after the user views it. Compares the latest
  // entry's date to localStorage.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetch(`${API_BASE}/changelog`)
      .then(r => r.ok ? r.json() : { entries: [] })
      .then(d => {
        if (cancelled) return;
        const top = d.entries?.[0]?.date;
        if (!top) { setHasUnreadChangelog(false); return; }
        let seen = null;
        try { seen = localStorage.getItem('CreatorX_changelog_last_seen_v1'); } catch { /* private mode */ }
        setHasUnreadChangelog(seen !== top);
      })
      .catch(() => { });
    return () => { cancelled = true; };
  }, [user, window.location.hash]);

  // Escape closes the mobile drawer and returns focus to the toggle.
  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setMobileNavOpen(false);
        document.querySelector('.mobile-menu-btn')?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileNavOpen]);

  if (loading) {
    // A slow or unreachable server is not a logged-out session: say what is
    // happening, keep retrying through a cold start, and always leave a
    // way through to sign-in instead of an endless loading screen.
    return (
      <div className="auth-page">
        <div className="auth-container">
          <div className="auth-header">
            <div className="auth-logo"><BrandMark size="lg" /><h1>CreatorX</h1></div>
            {authError ? (
              <>
                <p className="auth-subtitle" role="alert" style={{ marginTop: '24px' }}>{t('auth.session_unreachable_title')}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.6, maxWidth: 420, margin: '8px auto 0' }}>
                  {t('auth.session_unreachable_body')}
                </p>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 20 }}>
                  <button type="button" className="btn btn-primary" onClick={() => retrySession?.()}>{t('common.retry')}</button>
                  <button type="button" className="btn btn-secondary" onClick={() => dismissSessionCheck?.()}>{t('auth.continue_to_sign_in')}</button>
                </div>
              </>
            ) : (
              <>
                <p className="auth-subtitle" role="status" aria-live="polite" style={{ marginTop: '24px' }}>
                  {retryAttempt > 1
                    ? t('auth.retrying_session', { attempt: retryAttempt })
                    : t('auth.checking_session')}
                </p>
                {retryAttempt > 1 && (
                  <div style={{ marginTop: 16 }}>
                    <button type="button" className="btn btn-secondary" onClick={() => dismissSessionCheck?.()}>{t('auth.continue_to_sign_in')}</button>
                  </div>
                )}
              </>
            )}
            <AuthorCredit variant="loading" label="Opening the ledger of" />
            <div className="author-loading-sequence" aria-hidden="true"><span /><span /><span /><span /></div>
          </div>
        </div>
      </div>
    );
  }

  // /accept-invite and /signup work regardless of auth state. /signup is
  // the public invite-code signup; /accept-invite is the per-email invitation
  // flow. If the user is already logged in with a different email, both flows
  // return EMAIL_EXISTS and nudge them to log in instead.
  if (isHashRoute('/accept-invite')) {
    return (
      <Routes>
        <Route path="/accept-invite" element={<AcceptInvitePage />} />
        <Route path="*" element={<AcceptInvitePage />} />
      </Routes>
    );
  }
  if (isHashRoute('/signup')) {
    return (
      <Routes>
        <Route path="/signup" element={<SignupWithCodePage />} />
        <Route path="*" element={<SignupWithCodePage />} />
      </Routes>
    );
  }
  // Forgot + reset password are reachable regardless of session — we don't
  // want to hijack the reset link if the user happens to be logged into
  // another account in the same browser.
  if (isHashRoute('/forgot-password')) {
    return (
      <Routes>
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="*" element={<ForgotPasswordPage />} />
      </Routes>
    );
  }
  if (isHashRoute('/reset-password')) {
    return (
      <Routes>
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="*" element={<ResetPasswordPage />} />
      </Routes>
    );
  }

  if (!user) {
    // Public routes. /signup uses the invite-code flow (anyone with a valid
    // code can register). /accept-invite renders the per-email invitation
    // flow (creates account + logs in).
    return (
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/signup" element={<SignupWithCodePage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/accept-invite" element={<AcceptInvitePage />} />
        <Route path="*" element={<AuthPage />} />
      </Routes>
    );
  }

  return (
    <CampaignProvider>
      <CommandPalette />
      <OnboardingTour />
      {/* Aegis: href="#main-content" rewrites the HashRouter hash to a 404 route. */}
      <button type="button" className="skip-link" onClick={() => document.getElementById('main-content')?.focus()}>{t('common.skip_to_content') || 'Skip to content'}</button>
      <div className="app-layout">
        <div
          className={`sidebar-backdrop ${mobileNavOpen ? 'visible' : ''}`}
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
        <aside aria-label="CreatorX" id="creatorx-sidebar" inert={isMobileNav && !mobileNavOpen ? true : undefined} aria-hidden={isMobileNav && !mobileNavOpen ? true : undefined} className={`sidebar ${mobileNavOpen ? 'open' : ''}`}>
          <div className="sidebar-header">
            <div className="sidebar-logo">
              <BrandMark size="sm" />
              <h1>CreatorX</h1>
            </div>
          </div>
          <WorkspaceSwitcher />
          <nav className="sidebar-nav" aria-label="Primary">
            {navItems.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                aria-label={item.label}
                title={item.label}
                onClick={() => setMobileNavOpen(false)}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-author"><AuthorCredit variant="sidebar" /></div>
          <div className="sidebar-user">
            <button
              type="button"
              className="sidebar-user-info"
              onClick={() => setShowUserMenu(v => !v)}
              aria-expanded={showUserMenu}
              aria-haspopup="menu"
              aria-label={t('nav.user_menu')}
              style={{ width: '100%', background: 'none', border: 0, font: 'inherit', color: 'inherit', textAlign: 'left' }}
            >
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <div className="sidebar-avatar">
                  <img src={user.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user.name || user.email || '')}`} alt="" />
                </div>
                {isEffectiveAdmin && (
                  <span aria-hidden="true" style={{ position: 'absolute', right: -1, bottom: -1, width: 10, height: 10, borderRadius: '50%', background: 'var(--danger)', border: '2px solid var(--bg-card)' }} />
                )}
              </div>
              <div className="sidebar-user-details">
                <div className="sidebar-user-name" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</span>
                  {isEffectiveAdmin && (
                    <span className="badge badge-red" style={{ fontSize: 9, padding: '1px 5px', flexShrink: 0 }}>{t('roles.admin')}</span>
                  )}
                </div>
                <div className="sidebar-user-email">{user.email}</div>
              </div>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16" style={{ flexShrink: 0, opacity: 0.5 }}>
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            {showUserMenu && (
              <div className="sidebar-user-menu" role="menu">
                <div className="sidebar-user-menu-item" style={{ opacity: 0.5, cursor: 'default' }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                  <span>{t(`roles.${user.role || 'member'}`)}</span>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  className="sidebar-user-menu-item"
                  style={menuItemButtonStyle}
                  onClick={() => { setShowUserMenu(false); localStorage.removeItem('CreatorX_onboarding_done_v1'); window.dispatchEvent(new Event('onboarding:restart')); }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></svg>
                  <span>{t('onboarding.restart_menu')}</span>
                </button>
                <NavLink
                  to="/changelog"
                  role="menuitem"
                  className="sidebar-user-menu-item"
                  onClick={() => { setShowUserMenu(false); setHasUnreadChangelog(false); }}
                  style={{ textDecoration: 'none' }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
                  <span style={{ flex: 1 }}>{t('changelog.menu_item')}</span>
                  {hasUnreadChangelog && (
                    <span className="badge badge-green" style={{ fontSize: 9, padding: '1px 5px' }}>
                      {t('changelog.new_badge')}
                    </span>
                  )}
                </NavLink>
                <button
                  type="button"
                  role="menuitem"
                  className="sidebar-user-menu-item"
                  style={menuItemButtonStyle}
                  onClick={() => { setShowUserMenu(false); logout(); }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
                  <span>{t('auth.sign_out')}</span>
                </button>
              </div>
            )}
          </div>
        </aside>
        <div className="main-wrapper">
          <GlobalContextBanners />
          <GlobalHeader mobileNavOpen={mobileNavOpen} onToggleMobileNav={() => setMobileNavOpen(o => !o)} />
          <main id="main-content" tabIndex={-1} className="main-content" onClick={() => { if (showUserMenu) setShowUserMenu(false); if (mobileNavOpen) setMobileNavOpen(false); }}>
            {/* Per-route boundary: a render crash inside one page is contained
                to the content area, leaving the sidebar + header usable so the
                user can navigate away. Keyed on the route so navigating after
                a crash remounts a fresh (non-errored) boundary. */}
            <RouteBoundary>
              <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<HomeRedirect />} />
                <Route path="/login" element={<Navigate to="/" replace />} />
                <Route path="/auth" element={<Navigate to="/" replace />} />
                {/* Signup / invite links opened while already signed in used to
                  fall through to the 404. Show a friendly notice instead. */}
                <Route path="/signup" element={<AlreadySignedIn />} />
                <Route path="/accept-invite" element={<AlreadySignedIn showInviteHint />} />
                <Route path="/conductor" element={<ConductorPage />} />
                <Route path="/connections" element={<ConnectionsPage />} />
                <Route path="/calendar" element={<CalendarPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/inbox" element={<CommunityInboxPage />} />
                <Route path="/ads" element={<AdsPage />} />
                <Route path="/translate" element={<TranslatePage />} />
                <Route path="/studio" element={<ContentStudio />} />
                <Route path="/agents" element={<AgentsPage />} />
                <Route path="/pipeline" element={<PipelinePage />} />
                <Route path="/campaigns" element={<CampaignList />} />
                <Route path="/campaigns/:id" element={<CampaignDetail />} />
                <Route path="/roi" element={<Suspense fallback={<PageFallback />}><RoiDashboard /></Suspense>} />
                <Route path="/intel" element={<Suspense fallback={<PageFallback />}><InfluencerIntelPage /></Suspense>} />
                <Route path="/contacts" element={<ContactModule />} />
                <Route path="/kol-database" element={<KolDatabase />} />
                <Route path="/marketplace" element={<MarketplacePage />} />
                <Route path="/discovery" element={<DiscoveryPage />} />
                <Route path="/reviews" element={<ReviewsPage />} />
                <Route path="/changelog" element={<ChangelogPage />} />
                <Route path="/users" element={<UsersPage />} />
                <Route path="/invite-codes" element={<AdminRoute><InviteCodesPage /></AdminRoute>} />
                <Route path="/apify-runs" element={<AdminRoute><ApifyRunsPage /></AdminRoute>} />
                <Route path="/workspace/settings" element={<WorkspaceSettingsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
              </Suspense>
            </RouteBoundary>
          </main>
        </div>
      </div>
    </CampaignProvider>
  );
}

// Shown when a logged-in user opens /signup or /accept-invite (e.g. an admin
// clicking the invite link they just generated). Those flows are meant for
// logged-out visitors; instead of a 404, explain and point home.
function AlreadySignedIn({ showInviteHint = false }) {
  const { user } = useAuth();
  const { t } = useI18n();
  return (
    <div className="page-container fade-in">
      <div className="card" style={{ maxWidth: 520, margin: '48px auto', textAlign: 'center' }}>
        <h3 style={{ marginBottom: 10 }}>{t('already_signed_in.title')}</h3>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: showInviteHint ? 8 : 20 }}>
          {t('already_signed_in.body', { email: user?.email || '' })}
        </p>
        {showInviteHint && (
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 20, lineHeight: 1.5 }}>
            {t('already_signed_in.accept_invite_hint')}
          </p>
        )}
        <Link to="/" className="btn btn-primary" style={{ textDecoration: 'none' }}>
          {t('already_signed_in.go_home')}
        </Link>
      </div>
    </div>
  );
}

// Smart landing: first-time users with zero campaigns get sent to Conductor
// (the best place to bootstrap a plan from scratch). Returning users with
// at least one campaign land on Pipeline (their main daily workspace).
function HomeRedirect() {
  const { campaigns, loading, error } = useCampaign();
  if (loading) return null;
  // A failed campaign load is not "zero campaigns": don't misroute a
  // returning user to Conductor. The global banner offers the retry.
  if (error && campaigns.length === 0) return null;
  return <Navigate to={campaigns.length > 0 ? '/pipeline' : '/conductor'} replace />;
}

function GlobalHeader({ onToggleMobileNav, mobileNavOpen }) {
  const { campaigns, selectedCampaignId, selectedCampaign, selectCampaign } = useCampaign();
  const { t } = useI18n();

  return (
    <header className="global-header">
      <div className="global-header-left">
        <button
          className="mobile-menu-btn"
          onClick={onToggleMobileNav}
          aria-expanded={!!mobileNavOpen}
          aria-controls="creatorx-sidebar"
          aria-label={t('nav.toggle_menu')}
          title={t('nav.toggle_menu')}
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <span className="global-header-label">{t('nav.campaigns')}:</span>
        <select
          className="global-campaign-select" aria-label={t('nav.campaigns')}
          value={selectedCampaignId}
          onChange={e => selectCampaign(e.target.value)}
        >
          {campaigns.length === 0 && <option value="">{t('campaigns.no_campaigns')}</option>}
          {campaigns.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        {selectedCampaign && (
          <div className="global-header-stats">
            <span className="global-stat">
              <span className={`badge ${selectedCampaign.status === 'active' ? 'badge-green' : 'badge-gray'}`}>{t(`campaigns.status_${selectedCampaign.status}`) || selectedCampaign.status}</span>
            </span>
            <span className="global-stat">{t('campaigns.kols_total', { count: selectedCampaign.kol_total || 0 })}</span>
            <span className="global-stat">{t('campaigns.kols_approved', { count: selectedCampaign.kol_approved || 0 })}</span>
            {selectedCampaign.budget > 0 && <span className="global-stat">{t('campaigns.budget_label', { amount: formatINR(selectedCampaign.budget) })}</span>}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span className="header-author-folio" aria-label="CreatorX by Praveen Kumar Jayswal"><span>PKJ</span><span className="header-author-name">Praveen Kumar Jayswal</span></span>
        <LanguageSwitcher />
      </div>
    </header>
  );
}

function BoundaryWithI18n({ children }) {
  const { t } = useI18n();
  return <ErrorBoundary t={t}>{children}</ErrorBoundary>;
}

// Content-area boundary. `key` on the current path means a crashed page's
// boundary is thrown away when the user navigates, instead of latching the
// error UI forever.
function RouteBoundary({ children }) {
  const { t } = useI18n();
  const location = useLocation();
  return <ErrorBoundary key={location.pathname} t={t}>{children}</ErrorBoundary>;
}

const menuItemButtonStyle = {
  width: '100%', background: 'none', border: 0, font: 'inherit',
  textAlign: 'left', color: 'inherit',
};

export default function App() {
  return (
    <I18nProvider>
      <ToastProvider>
        <ConfirmProvider>
          <WorkspaceProvider>
            <PermissionProvider>
              <BoundaryWithI18n>
                <AppContent />
              </BoundaryWithI18n>
            </PermissionProvider>
          </WorkspaceProvider>
        </ConfirmProvider>
      </ToastProvider>
    </I18nProvider>
  );
}
