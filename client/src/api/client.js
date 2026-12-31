/* Author: Praveen Kumar Jayswal */
// API base path. Defaults to /api for root-hosted deploys (CreatorXes.com).
// Override via VITE_API_BASE at build time if serving under a sub-path.
const BASE = import.meta.env.VITE_API_BASE || '/api';
export const API_BASE = BASE;
import { byokHeaders } from './byok';

// Session lives in an HttpOnly cookie set by the server. JavaScript never
// sees or stores the session token; it only echoes the non-HttpOnly CSRF
// cookie back as a header on state-changing requests (double-submit).
export function csrfToken() {
  const m = document.cookie.match(/(?:^|; )creatorx_csrf=([^;]*)/);
  return m ? decodeURIComponent(m[1]) : '';
}
export function csrfHeaders(method = 'GET') {
  return ['GET', 'HEAD', 'OPTIONS'].includes(String(method).toUpperCase())
    ? {}
    : { 'X-CSRF-Token': csrfToken() };
}

// Aegis: BYOK key rides only AI routes, not every API request.
const BYOK_PATH = /^\/(llm|agents|conductor|translate|ads|content|discovery|pipeline)\b/;

export function currentWorkspaceId() {
  if (typeof window === 'undefined') return null;
  if (window.__CreatorX_workspace_id) return window.__CreatorX_workspace_id;
  try { return localStorage.getItem('CreatorX_current_workspace') || null; }
  catch { return null; }
}

async function request(path, options = {}) {
  const { timeoutMs, signal: callerSignal, headers: callerHeaders, body, ai, ...fetchOptions } = options;
  const headers = {
    'Content-Type': 'application/json',
    ...csrfHeaders(options.method || 'GET'),
    ...(BYOK_PATH.test(path) || options.ai ? byokHeaders() : {}),
    ...(callerHeaders || {}),
  };

  // Propagate current workspace context to the backend.
  // WorkspaceContext sets window.__CreatorX_workspace_id, but child-page
  // effects run before that provider effect on first mount. Read the same
  // persisted selection synchronously as a fallback so the first request
  // cannot race into the server's default workspace.
  const workspaceId = currentWorkspaceId();
  if (workspaceId) headers['X-Workspace-Id'] = workspaceId;

  // Hard timeout so a cold/sleeping server can never leave the app on a
  // permanent loading screen (auth/me gates the first render). Caller
  // cancellation and the timeout both abort the same fetch.
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs || 120000);
  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) controller.abort();
    else callerSignal.addEventListener('abort', onCallerAbort, { once: true });
  }
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      credentials: 'same-origin',
      ...fetchOptions,
      headers,
      signal: controller.signal,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    if (e?.name === 'AbortError') {
      if (callerSignal?.aborted && !timedOut) throw e;
      const err = new Error('Server is taking too long to respond. It may be waking up — please retry in a moment.');
      err.code = 'TIMEOUT';
      throw err;
    }
    // Raw browser text ("Failed to fetch") tells the user nothing.
    const err = new Error('Could not reach the server. It may be waking up — please retry in a moment.');
    err.code = 'NETWORK';
    throw err;
  }
  // Timer stays armed through body parsing below: a server that sends
  // headers then stalls the body must still hit the timeout.
  const finish = () => { clearTimeout(timer); callerSignal?.removeEventListener?.('abort', onCallerAbort); };

  if (res.status === 401) {
    // Token expired or invalid - clear and redirect
    const data = await res.json().catch(() => ({}));
    if (path !== '/auth/me' && path !== '/auth/login' && path !== '/auth/register') {
      window.dispatchEvent(new Event('auth:logout'));
    }
    const err = new Error(data.error || 'Authentication required');
    err.statusCode = 401;
    err.code = 'UNAUTHORIZED';
    finish();
    throw err;
  }

  if (res.status === 429) {
    const data = await res.json().catch(() => ({}));
    const retryAfterHeader = res.headers.get('Retry-After');
    const retryAfter = retryAfterHeader ? parseInt(retryAfterHeader, 10) : null;
    const err = new Error(data.error || 'Too many requests');
    err.statusCode = 429;
    err.code = 'RATE_LIMITED';
    err.retryAfter = Number.isFinite(retryAfter) ? retryAfter : null;
    finish();
    throw err;
  }

  if (!res.ok) {
    const payload = await res.json().catch(() => ({ error: res.statusText }));
    const err = new Error(payload.error || 'Request failed');
    err.statusCode = res.status;
    err.code = payload.code || null;
    finish();
    throw err;
  }
  if (res.status === 204) { finish(); return {}; }
  try {
    const data = await res.json();
    finish();
    return data;
  } catch (e) {
    finish();
    if (timedOut) {
      const err = new Error('Server is taking too long to respond. It may be waking up — please retry in a moment.');
      err.code = 'TIMEOUT';
      throw err;
    }
    const err = new Error('Server returned an unexpected response. Please retry.');
    err.code = 'BAD_RESPONSE';
    throw err;
  }
}

// Translate a thrown error into the right toast. Callers pass their toast + t
// so i18n works. Returns the resolved message string for callers that want to
// also render it in an inline error card.
export function toastApiError(err, toast, t) {
  if (!err) return '';
  if (err.code === 'RATE_LIMITED') {
    const sec = err.retryAfter;
    const msg = sec
      ? `${t('common.error_rate_limited')} (${sec}s)`
      : t('common.error_rate_limited');
    toast?.warning?.(msg);
    return msg;
  }
  if (err.code === 'UNAUTHORIZED') {
    // Auth flow already redirects to login; skip toast to avoid noise.
    return err.message || '';
  }
  // Suppress "Workspace context required" — the server now auto-creates a
  // workspace on login + auth/me, so this error mostly fires on race
  // conditions where the SPA loaded before /auth/me settled. Toasting it
  // would just add noise during onboarding.
  if (err.message && /Workspace context required/i.test(err.message)) {
    return err.message;
  }
  const msg = sanitizeApiMessage(err.message) || t('common.error');
  toast?.error?.(msg);
  return msg;
}

// This module lives outside React, so it can't call useI18n(). The i18n
// provider installs its `t` here on mount (see I18nProvider) and we fall back
// to English only if that hasn't happened yet (e.g. an error thrown during the
// very first render pass).
let translator = null;
export function setApiTranslator(fn) {
  translator = typeof fn === 'function' ? fn : null;
}

function tr(key, fallback) {
  if (!translator) return fallback;
  const value = translator(key);
  // `t()` echoes the key back when it's missing from both dicts.
  return !value || value === key ? fallback : value;
}

// Defense-in-depth (audit C-2): if a message looks like a stack trace or
// driver dump (DB error, Node frame), don't render it raw — the server
// is supposed to sanitize, but we do a second pass here so a regression
// can't leak internals through the toast layer.
function sanitizeApiMessage(msg) {
  if (!msg) return '';
  const s = String(msg);
  const generic = () => tr('common.error_generic', 'Something went wrong. Please try again.');
  if (/at [\w$.]+\s*\(/.test(s)) return generic();
  if (/sqlite|sqlstate|er_\d|pg_|column .* does not exist|relation .* does not exist|deadlock|constraint failed/i.test(s)) {
    return generic();
  }
  if (s.length > 240) return s.slice(0, 240) + '…';
  return s;
}

export const auth = {
  login: (data) => request('/auth/login', { method: 'POST', body: data }),
  register: (data) => request('/auth/register', { method: 'POST', body: data }),
  setupStatus: () => request('/auth/setup-status', { cache: 'no-store', timeoutMs: 8000 }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  // AuthContext passes a shorter timeout so a cold-starting server is
  // retried with backoff instead of blocking on one long request.
  me: (timeoutMs = 20000) => request('/auth/me', { timeoutMs }),
};

export const api = {
  llmStatus: () => request('/llm/status'),
  predictIntel: (data) => request('/influencer-intel/predict', { method: 'POST', body: data }),
  allocateIntel: (data) => request('/influencer-intel/allocate', { method: 'POST', body: data }),
  testLlm: () => request('/llm/test', { method: 'POST', body: {} }),
  // Campaigns
  getCampaigns: () => request('/campaigns'),
  getCampaign: (id) => request(`/campaigns/${id}`),
  createCampaign: (data) => request('/campaigns', { method: 'POST', body: data }),
  updateCampaign: (id, data) => request(`/campaigns/${id}`, { method: 'PUT', body: data }),
  deleteCampaign: (id) => request(`/campaigns/${id}`, { method: 'DELETE' }),

  // KOLs
  getKols: (campaignId, params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/campaigns/${campaignId}/kols${q ? '?' + q : ''}`);
  },
  addKol: (campaignId, data) => request(`/campaigns/${campaignId}/kols`, { method: 'POST', body: data }),
  collectKols: (campaignId) => request(`/campaigns/${campaignId}/kols/collect`, { method: 'POST', ai: true }),
  updateKol: (id, data) => request(`/kols/${id}`, { method: 'PATCH', body: data }),
  batchUpdateKols: (ids, status) => request('/kols/batch', { method: 'PATCH', body: { ids, status } }),
  unblockKolEmail: (id) => request(`/kols/${id}/unblock-email`, { method: 'POST' }),

  // Contacts
  getContacts: (campaignId, params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/campaigns/${campaignId}/contacts${q ? '?' + q : ''}`);
  },
  updateContact: (id, data) => request(`/contacts/${id}`, { method: 'PUT', body: data }),
  sendEmail: (id) => request(`/contacts/${id}/send`, { method: 'POST' }),
  recordReply: (id, reply_content) => request(`/contacts/${id}/reply`, { method: 'POST', body: { reply_content } }),
  getContactThread: (id) => request(`/contacts/${id}/thread`),
  updateWorkflow: (id, data) => request(`/contacts/${id}/workflow`, { method: 'PATCH', body: data }),
  batchGenerateEmails: (campaignId, data) => request(`/campaigns/${campaignId}/contacts/batch-generate`, { method: 'POST', body: data, ai: true }),

  // Data
  getContentData: () => request('/data/content'),

  // KOL Database
  getKolApiStatus: () => request('/kol-database/api-status'),
  getKolDatabase: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/kol-database${q ? '?' + q : ''}`);
  },
  addKolByUrl: (data) => request('/kol-database', { method: 'POST', body: data }),
  batchAddKolUrls: (urls) => request('/kol-database/batch', { method: 'POST', body: { urls } }),
  deleteKolDatabaseEntry: (id) => request(`/kol-database/${id}`, { method: 'DELETE' }),
  retryKolDatabaseScrape: (id) => request(`/kol-database/${id}/retry-scrape`, { method: 'POST' }),
  retryKolDatabaseAll: () => request('/kol-database/retry-all', { method: 'POST' }),
  importCampaignKols: (campaignId) => request(`/kol-database/import-campaign/${campaignId}`, { method: 'POST' }),

  // Creator Marketplace (roadmap D2) — shared, cross-workspace catalog of
  // public creator profiles. Contains no email / contact data by design.
  getMarketplaceCreators: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const q = new URLSearchParams(clean).toString();
    return request(`/marketplace/creators${q ? '?' + q : ''}`);
  },
  addMarketplaceCreatorToCampaign: (id, campaignId) =>
    request(`/marketplace/creators/${id}/add-to-campaign`, { method: 'POST', body: { campaign_id: campaignId } }),
  contributeToMarketplace: () => request('/marketplace/contribute', { method: 'POST', body: {} }),

  // Pipeline (Task 1)
  startPipeline: (data) => request('/pipeline/start', { method: 'POST', body: data }),
  getPipelineJobs: () => request('/pipeline/jobs'),
  getPipelineJob: (id) => request(`/pipeline/jobs/${id}`),
  getPipelineJobThread: (id) => request(`/pipeline/jobs/${id}/thread`),
  editPipelineEmail: (id, data) => request(`/pipeline/jobs/${id}/edit`, { method: 'POST', body: data }),
  approvePipelineEmail: (id, data) => request(`/pipeline/jobs/${id}/approve`, { method: 'POST', body: data }),
  rejectPipelineEmail: (id) => request(`/pipeline/jobs/${id}/reject`, { method: 'POST' }),

  // Discovery (Task 3)
  startDiscovery: (data) => request('/discovery/start', { method: 'POST', body: data }),
  getDiscoveryJobs: () => request('/discovery/jobs'),
  getDiscoveryJob: (id) => request(`/discovery/jobs/${id}`),
  processDiscoveryResults: (id, data) => request(`/discovery/jobs/${id}/process`, { method: 'POST', body: data }),
  getDiscoveryPlatforms: () => request('/discovery/platforms'),

  // Email Templates
  listAllEmailTemplates: () => request('/email-templates/all'),
  createEmailTemplate: (data) => request('/email-templates', { method: 'POST', body: data }),
  updateEmailTemplate: (id, data) => request(`/email-templates/${id}`, { method: 'PUT', body: data }),
  deleteEmailTemplate: (id) => request(`/email-templates/${id}`, { method: 'DELETE' }),
  // A/B variants
  listTemplateVariants: (id) => request(`/email-templates/${id}/variants`),
  createTemplateVariant: (id, data) => request(`/email-templates/${id}/variants`, { method: 'POST', body: data }),
  pickTemplateVariant: (contactId, template_id) => request(`/contacts/${contactId}/pick-variant`, { method: 'POST', body: { template_id } }),
  getTemplateStats: (id) => request(`/email-templates/${id}/stats`),
  promoteTemplateWinner: (id, winner_id) => request(`/email-templates/${id}/promote-winner`, { method: 'POST', body: { winner_id } }),
  setTemplateAutoPromote: (id, enabled) => request(`/email-templates/${id}/auto-promote`, { method: 'PATCH', body: { enabled } }),
  renderContactTemplate: (contactId, data) => request(`/contacts/${contactId}/render-template`, { method: 'POST', body: data }),

  // Outreach email sending
  retryEmail: (id) => request(`/contacts/${id}/retry`, { method: 'POST' }),
  batchSendEmails: (campaignId, contact_ids, template_id) => request(`/campaigns/${campaignId}/contacts/batch-send`, { method: 'POST', body: { contact_ids, template_id: template_id || null } }),
  getEmailQueueStats: () => request('/email-queue/stats'),
  getOutreachTasks: () => request('/outreach/tasks'),
  syncEmailStatus: () => request('/email-queue/sync-status', { method: 'POST' }),

  // Mailbox accounts (Connections — mailbox cards)
  listMailboxes: () => request('/mailboxes'),
  createMailbox: (data) => request('/mailboxes', { method: 'POST', body: data }),
  updateMailbox: (id, data) => request(`/mailboxes/${id}`, { method: 'PATCH', body: data }),
  deleteMailbox: (id) => request(`/mailboxes/${id}`, { method: 'DELETE' }),
  verifyMailbox: (id) => request(`/mailboxes/${id}/verify`, { method: 'POST' }),
  dnsCheckMailbox: (id) => request(`/mailboxes/${id}/dns-check`),
  // Gmail OAuth
  getGmailOAuthStatus: () => request('/mailboxes/oauth/gmail/status'),
  initGmailOAuth: () => request('/mailboxes/oauth/gmail/init', { method: 'POST' }),

  // Permissions (RBAC)
  getMyPermissions: () => request('/auth/permissions'),
  getRoles: () => request('/auth/roles'),

  // Download CSV with auth (for buttons in UI)
  downloadCsv: async (path, filename) => {
    const res = await fetch(`${BASE}${path}`, { credentials: 'same-origin', headers: currentWorkspaceId() ? { 'X-Workspace-Id': currentWorkspaceId() } : {} });
    if (!res.ok) throw new Error(`Export failed: ${res.status}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'export.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  // Scheduler
  scheduleContact: (id, scheduled_send_at) => request(`/contacts/${id}/schedule`, { method: 'POST', body: { scheduled_send_at } }),
  cancelScheduledContact: (id) => request(`/contacts/${id}/schedule`, { method: 'DELETE' }),

  // ROI Dashboard
  getCampaignRoi: (id) => request(`/campaigns/${id}/roi`),

  // User management (admin only)
  listUsers: () => request('/users'),
  inviteUser: (data) => request('/users/invite', { method: 'POST', body: data }),
  updateUserRole: (id, role) => request(`/users/${id}/role`, { method: 'PATCH', body: { role } }),
  deleteUser: (id) => request(`/users/${id}`, { method: 'DELETE' }),

  // Workspaces
  listWorkspaces: () => request('/auth/workspaces'),
  createWorkspace: (data) => request('/workspaces', { method: 'POST', body: data }),
  updateWorkspace: (id, data) => request(`/workspaces/${id}`, { method: 'PATCH', body: data }),
  updateWorkspaceSettings: (id, patch) => request(`/workspaces/${id}/settings`, { method: 'PATCH', body: patch }),
  deleteWorkspace: (id) => request(`/workspaces/${id}`, { method: 'DELETE' }),
  listWorkspaceMembers: (id) => request(`/workspaces/${id}/members`),
  inviteToWorkspace: (id, data) => request(`/workspaces/${id}/members`, { method: 'POST', body: data }),
  updateMemberRole: (wsId, userId, role) => request(`/workspaces/${wsId}/members/${userId}/role`, { method: 'PATCH', body: { role } }),
  removeMember: (wsId, userId) => request(`/workspaces/${wsId}/members/${userId}`, { method: 'DELETE' }),

  // Agents (Phase A Week 2)
  listAgents: () => request('/agents'),
  getAgent: (id) => request(`/agents/${id}`),
  runAgent: (id, input) => request(`/agents/${id}/run`, { method: 'POST', body: input }),
  listAgentRuns: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/agents/runs${q ? '?' + q : ''}`);
  },
  getAgentRun: (id) => request(`/agents/runs/${id}`),
  getAgentCostSummary: () => request('/agents/cost'),
  // SSE stream: EventSource sends the HttpOnly session cookie same-origin.
  streamAgentRun: (runId) => new EventSource(`${BASE}/agents/runs/${runId}/stream`),

  // Conductor
  conductorPlan: (goal, opts = {}) => request('/conductor/plan', { method: 'POST', body: { goal }, ...opts }),
  // Streaming variant: returns { planId } right away; progress arrives on the
  // plan's SSE channel. Falls back to conductorPlan when EventSource is absent.
  conductorPlanStart: (goal, opts = {}) => request('/conductor/plan/start', { method: 'POST', body: { goal }, ...opts }),
  listConductorPlans: (opts = {}) => request('/conductor/plans', opts),
  getConductorPlan: (id, opts = {}) => request(`/conductor/plans/${encodeURIComponent(id)}`, opts),
  conductorRun: (planId, body = {}) => request(`/conductor/plans/${encodeURIComponent(planId)}/run`, { method: 'POST', body }),
  // SSE stream of a plan's build + execution progress. The server resolves the
  // workspace from the plan row, so no workspace param is sent (or trusted).
  streamConductorPlan: (planId) => new EventSource(`${BASE}/conductor/plans/${encodeURIComponent(planId)}/stream`),

  // Content pieces (saved agent outputs)
  listContentPieces: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/content/pieces${q ? '?' + q : ''}`);
  },
  createContentPiece: (data) => request('/content/pieces', { method: 'POST', body: data }),
  updateContentPiece: (id, data) => request(`/content/pieces/${id}`, { method: 'PATCH', body: data }),
  deleteContentPiece: (id) => request(`/content/pieces/${id}`, { method: 'DELETE' }),

  // Fetch a remote URL via our server and return as data URL (for
  // persisting expiring image URLs like Volcengine's 24h signed ones)
  fetchAsDataUrl: (url) => request('/util/fetch-as-data-url', { method: 'POST', body: { url } }),

  // Usage ledger — persisted token/cost by month × agent for this workspace.
  // Unlike getAgentCostSummary(), this survives a server restart.
  getUsage: (params = {}) => {
    const q = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v != null && v !== '')
    ).toString();
    return request(`/usage${q ? '?' + q : ''}`);
  },

  // Analytics
  getPresetAnalytics: () => request('/analytics/presets'),
  getPlatformAnalytics: () => request('/analytics/platforms'),
  getAgentAnalytics: () => request('/analytics/agents'),
  getContentAnalytics: () => request('/analytics/content'),

  // Prompt presets
  listPromptPresets: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/prompt-presets${q ? '?' + q : ''}`);
  },
  createPromptPreset: (data) => request('/prompt-presets', { method: 'POST', body: data }),
  updatePromptPreset: (id, data) => request(`/prompt-presets/${id}`, { method: 'PATCH', body: data }),
  deletePromptPreset: (id) => request(`/prompt-presets/${id}`, { method: 'DELETE' }),
  usePromptPreset: (id) => request(`/prompt-presets/${id}/use`, { method: 'POST' }),

  // Scheduled publishes
  listScheduledPublishes: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/scheduled-publishes${q ? '?' + q : ''}`);
  },
  schedulePublish: (data) => request('/scheduled-publishes', { method: 'POST', body: data }),
  cancelScheduledPublish: (id) => request(`/scheduled-publishes/${id}`, { method: 'DELETE' }),

  // Platform OAuth
  listPublishPlatforms: () => request('/publish/platforms'),
  initOAuth: (platform) => request(`/publish/oauth/${platform}/init`, { method: 'POST' }),
  saveOAuthCredentials: (platform, data) => request(`/publish/oauth/${platform}/credentials`, { method: 'POST', body: data }),
  deleteOAuthCredentials: (platform) => request(`/publish/oauth/${platform}/credentials`, { method: 'DELETE' }),
  getDataApiKeys: () => request('/connections/data-keys'),
  saveDataApiKey: (name, api_key) => request(`/connections/data-keys/${name}`, { method: 'POST', body: { api_key } }),
  deleteDataApiKey: (name) => request(`/connections/data-keys/${name}`, { method: 'DELETE' }),
  disconnectPlatform: (platform) => request(`/publish/platforms/${platform}`, { method: 'DELETE' }),

  // Brand voices
  listBrandVoices: () => request('/brand-voices'),
  createBrandVoice: (data) => request('/brand-voices', { method: 'POST', body: data }),
  deleteBrandVoice: (id) => request(`/brand-voices/${id}`, { method: 'DELETE' }),

  // Community inbox
  listInboxMessages: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/inbox-messages${q ? '?' + q : ''}`);
  },
  updateInboxMessage: (id, data) => request(`/inbox-messages/${id}`, { method: 'PATCH', body: data }),

  // Ads strategist — synchronous plan generation.
  createAdsPlan: (data) => request('/ads/plan', { method: 'POST', body: data }),

  // Translate — batched multi-language localization.
  translate: (data) => request('/translate', { method: 'POST', body: data }),

  // Invite codes (admin-managed, public-redeemable)
  listInviteCodes: () => request('/invite-codes'),
  createInviteCode: (data) => request('/invite-codes', { method: 'POST', body: data }),
  revokeInviteCode: (id) => request(`/invite-codes/${id}`, { method: 'DELETE' }),

  // Apify ops (admin only)
  listApifyRuns: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/admin/apify-runs${q ? '?' + q : ''}`);
  },
  reapApifyRuns: () => request('/admin/apify-runs/reap', { method: 'POST' }),

  // Inbox sync via Apify (IG / TikTok comments)
  syncInboxFromApify: (data) => request('/inbox-messages/sync-apify', { method: 'POST', body: data }),

  // Reviews + sentiment harvest (Phase D)
  harvestReviews: (data) => request('/reviews/harvest', { method: 'POST', body: data }),

  // Discovery results — export + save-to-KOL-Database
  saveDiscoveryResultsToDb: (jobId, data) => request(`/discovery/jobs/${jobId}/save-to-db`, { method: 'POST', body: data }),

  // Cross-entity search (Cmd-K palette)
  search: (q) => request(`/search?q=${encodeURIComponent(q)}`),
};
