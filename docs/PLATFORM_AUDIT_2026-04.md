<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# CreatorX  & （2026-04-24）

> 。：、（UX）、（a11y）、、。「 →  →  → 」。

---

## 、

- ****：。（`client/src/pages/`  20+ ）， feature （`server/email-jobs.js`、`server/ab-significance.js`、`server/scheduler.js`、`server/secrets.js` ），。
- ****： 5  i18n ，（ ~3 ，）。
- ****：
  1. ** React ** → ，。
  2. **//** →  API  toast， spinner。
  3. ****： Secret Manager  Cloud Run 「 env →  secret」， `./deploy.sh` （build ，deploy ）。

。

---

## 、🔴 （）

### H1.  Error Boundary

- ****： Console 

  ```
  The above error occurred in the <AppContent> component:
      at AppContent (src/App.jsx:378)
      ...
  Consider adding an error boundary to your tree to customize error handling behavior.
  ```

  React 。（ lazy  Dashboard、），。
- ****：[client/src/App.jsx](client/src/App.jsx)  Provider  `ErrorBoundary`。
- ****：
  1.  `client/src/components/ErrorBoundary.jsx`（class component + `componentDidCatch`），「，」UI， `window.location.reload()`  reset state。
  2.  `App.jsx`  `<AppContent />`  `<ErrorBoundary>`。
  3.  Route （ `react-router` v6  `errorElement`， v6， `v6.4+`  data router  ——  data router， `<Suspense>`  `<ErrorBoundary>` ）。
  4. ：`componentDidCatch`  `fetch('/api/client-errors', {...})` ，。
- ****：0.5 （ 2  + ）。

### H2.  env → secret 

- ****： `./deploy.sh` （GCR push ）， `gcloud run deploy` ：

  ```
  Cannot update environment variable [RESEND_API_KEY] to the given type
  because it has already been set with a different type.
  ```

- ****：`669c991 ops: move sensitive env vars to GCP Secret Manager`  `--update-env-vars`  `--update-secrets`， Cloud Run service  env 。Cloud Run  env 「」 secret 。
- ****：，（， PR/Runbook ）：
  1. （ `deploy.sh`  31–68  `SECRETS_CSV`）。
  2.  `gcloud run services update CreatorX --region=us-central1 --remove-env-vars=RESEND_API_KEY,RESEND_WEBHOOK_SECRET,ADMIN_PASSWORD,MAILBOX_ENCRYPTION_KEY,GMAIL_OAUTH_CLIENT_SECRET,...`， `./deploy.sh`。
  3.  [deploy.sh](deploy.sh)  comment：「 env  secret  remove-env-vars， deploy 」， `scripts/migrate-env-to-secret.sh` 。
- ****：30 ， prod 。

### H3.  500（Mailbox / Scheduled Publishes / Publish Platforms）

- ****： Network ：

  ```
  GET /api/publish/platforms              → 500
  GET /api/scheduled-publishes?limit=50   → 500
  GET /api/mailboxes                      → 500
  GET /api/mailboxes/oauth/gmail/status   → 500
  ```

   rebase  `5aff917`（KOL outreach ）。
- ****（）：
  1. **migration ** → `mailbox_accounts`、`scheduled_publishes`  DB ， SQL 。
  2. **** → [server/secrets.js](server/secrets.js)  `MAILBOX_ENCRYPTION_KEY`， `.env` 。
  3. ** 500**（ Express ，）。
- ****：
  1.  server  fail-fast  env： `MAILBOX_ENCRYPTION_KEY`  +  `503 + { reason: 'mailbox_accounts_disabled' }`， warn。
  2. API ， message （）、。
  3.  503/500 ： Connections  mailbox 「」，。
- ****：1 （）。

### H4.  API  toast， loading

- ****：
  - [client/src/pages/RoiDashboard.jsx:45](client/src/pages/RoiDashboard.jsx:45) ：`api.getCampaignRoi`  `toast.error`，loading  false  fallback，。
  - [client/src/pages/ContactModule.jsx](client/src/pages/ContactModule.jsx)  `loadContacts`  `console.error`，spinner 。
  - [client/src/pages/PipelinePage.jsx](client/src/pages/PipelinePage.jsx)  loader（`loadJobs`、`loadDiscoveryJobs`、`loadOutreachTasks`），。
- ****：
  1.  async loader ：`loading` / `error` / `ready`。「 + 」（ `components/ErrorCard.jsx`）。
  2.  loader， reload。
  3. （polling）****，「 X （）」。
  4.  `catch (e) { /* ok */ }` ， `logger.warn`。
- ****：1.5 （4  2–3 ）。

---

## 、🟠 （、）

### M1. ： 5s ，

- ****：[client/src/pages/ContactModule.jsx:46-54](client/src/pages/ContactModule.jsx:46)、[PipelinePage.jsx](client/src/pages/PipelinePage.jsx)  `setInterval(..., 5000)` 。 workspace  tab、 contacts ，rpm  rate limit（ `/contacts/batch-send`  429）。
- ****（）：
  1. ****： 5s  ****（30s→60s→120s， 5s）。
  2. ****： `useAutoRefresh(fn, { activePath })` hook， path  tab 。`document.hidden` 。
  3. ****： SSE（Server-Sent Events） WebSocket， contact/pipeline  push。Express  SSE （ `res.write('data: ...\n\n')` ）。
- ****： 1–2 ； 3 2–3 。

### M2. Rate limit 429 

- ****： Network  `POST /contacts/batch-send → 429`，「，」。
- ****：
  1.  `api`  429： response header  `Retry-After`，toast 。
  2.  cooldown 。
- ****：2 。

### M3.  / 

- ****：`preview_snapshot` ， `link → image` ，。
- ****：`client/src/App.jsx`  nav items  icon， `aria-label`  title。
- ****：
  1.  `<NavLink>`  `aria-label={t('nav.xxx')}`（key  i18n ）。
  2. （ tooltip ； `title` ）。
  3. 。
- ****：2 。

### M4. Icon 

- ****：`<button className="btn-icon" onClick={() => handleDelete(p.id)}>🗑</button>`（emoji-only）。
- ****： `<button aria-label={t('common.delete')}>...`  `title={t('common.delete')}`，。
- ****：1 （grep  `className="btn-icon"`）。

### M5. Pipeline 

- ****：[client/src/pages/PipelinePage.jsx:50](client/src/pages/PipelinePage.jsx:50)  discovery keywords `'gaming AI roleplay, ...'` 。
- ****：
  1.  workspace settings（ `workspace_settings`  `default_discovery_keywords` ， `workspaces.metadata.jsonb`）。
  2. Settings 。
  3. 。
- ****：。

### M6.  `<label>`， placeholder 

- ****：CampaignList、ContentStudio  `<input placeholder={...} />` / `<select>`  `<label for>`。WCAG 2.1 Level A 。
- ****：
  1.  `components/FormField.jsx`（label + input + error slot）。
  2.  `aria-label`，。
- ****：2–3 （）； aria-label 。

### M7.  Conductor Plan 

- ****：[client/src/pages/ConductorPage.jsx](client/src/pages/ConductorPage.jsx)  plan  10s+，「thinking...」，。
- ****：
  1.  plan  SSE， step （"…"→"…"→"…"）。
  2. 「 X 」 + 。
  3. 「 goal 」，。
- ****：1 。

---

## 、🟡 （、）

### L1. React Router v6 future flag 

- ****：Console  `React Router Future Flag Warning` 。
- ****： `<HashRouter>` ：

  ```jsx
  <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
  ```

- ****：5 。

### L2. Orphan Gmail （ rebase）

- ****： rebase  mailbox_accounts ，origin PR #1  [server/gmail.js](server/gmail.js)  + [server/email.js:11](server/email.js:11)  `const gmailSender = require('./gmail')` 。
- ****：
  1.  `server/gmail.js`。
  2.  `server/email.js`  require。
  3.  `server/migrations.js`  `platform_connections`  Gmail OAuth （ Gmail ，，）。
- ****：30 。

### L3.  console.warn 

- ****：[server/email-jobs.js:43](server/email-jobs.js:43)  `console.warn(...)`。
- ****： `pino`  wrapper（`log.debug` / `log.warn` / `log.error`）， warn 。。
- ****：1 （ logger + ）。

### L4.  API 

- ****： `'No recipient email'`、`'Email not configured. Set RESEND_API_KEY...'` ， toast 。
- ****：
  1.  code（`NO_RECIPIENT`、`EMAIL_NOT_CONFIGURED` …）。
  2.  `api`  error， code  i18n 。
- ****：1 。

### L5.  / 

- ****： `campaigns/:id/roi`、`campaigns` list ； SWR/React-Query。
- ****：
  1.  `@tanstack/react-query`（ ~12KB gzipped， loading/error state）。
  2. ，。
- ****： 1 ；。

---

## 、⚙️ 

### X1. Bundle 

 build （ `./deploy.sh` ）：

| Asset | Size | Gzipped |
| --- | --- | --- |
| `recharts-*.js` | 434 KB | 115 KB |
| `index-*.js` | 346 KB | 92 KB |
| `react-*.js` | 164 KB | 54 KB |

recharts 。：

-  lazy import（`RoiDashboard`、`AnalyticsPage`  lazy ， recharts  chunk ）。
-  [echarts](https://echarts.apache.org/)  treeshake ， [visx](https://airbnb.io/visx/)（）。

### X2. 

- ****：`server/__tests__/`  ab-significance、email-jobs、roi-dashboard、scheduler、secrets、workspace-scope 。
- ****：
  -  / （ `client/src/**/__tests__/`）。
  -  E2E（Playwright / Cypress）「 →  campaign → 」。
- ****： Playwright， 3  case（、 demo 、 ROI）。

### X3. 

-  Sentry / Datadog ；（ H1  client-errors ）。
-  structured logging，Cloud Run  severity 。

---

## 、（ 2 ）

### Sprint 1（ & ）—  4 

| Item | Owner |  |  |
| --- | --- | --- | --- |
| H1 ErrorBoundary | frontend | 0.5d | ☐ |
| H2 Cloud Run env→secret （Runbook + ） | devops | 0.5d | ☐ |
| H3 500 （fail-fast + ） | full-stack | 1d | ☐ |
| H4 RoiDashboard / ContactModule / PipelinePage  | frontend | 1.5d | ☐ |
| M2 429  | frontend | 0.25d | ☐ |
| L1 React Router future flag | frontend | 5 min | ☐ |
| L2  orphan gmail  | backend | 0.5h | ☐ |

### Sprint 2（ & ）—  5 

| Item | Owner |  |  |
| --- | --- | --- | --- |
| M1  →  + SSE（） | full-stack | 2–3d | ☐ |
| M3 + M4  aria-label + icon  aria-label | frontend | 0.5d | ☐ |
| M5  workspace settings | full-stack | 0.5d | ☐ |
| M6 `<FormField>`  +  | frontend | 2d | ☐ |
| M7 Conductor plan SSE  | full-stack | 1d | ☐ |

### （）

- **L3 **： pino，。
- **L4 API  + i18n**。
- **L5 React Query **。
- **X1 bundle **：lazy + recharts 。
- **X2  & Playwright **。
- **X3 Sentry **。

---

## 、：

- ****： `client/src/pages/`、`server/`，、、、TODO/FIXME。
- ****：`preview_start`  client（:5173） server（:8080）， `preview_snapshot`  ROI Dashboard、Pipeline  a11y ， `preview_console_logs` / `preview_network` 。
- ****：`./deploy.sh`  GCP  `gcloud builds submit` + `gcloud run deploy`，、 env→secret 。

****：2026-04-24（commit `879b2c3`）。
