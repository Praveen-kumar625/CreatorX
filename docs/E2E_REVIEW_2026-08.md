<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# CreatorX  E2E Review · 2026-08-08

**HEAD:** `ce5977a`（main）
**:** ①  clone → `npm install` → `npm test` → client build；②  SQLite + seed ， 22 （///Discovery/Pipeline/Contacts/Conductor/Settings/ZH /）；③  + （ /  /  / i18n /  / a11y），。
** TL;DR:**  4 （377/377 、、、）， **2  P0 **（Pipeline approve  500、ROI  Postgres  500）、**1  P0 **（pipeline  KOL  workspace_id）、/。 [MASTER_PLAN_2026-08.md](./MASTER_PLAN_2026-08.md)。

> **（2026-08-09）： P0/P1  main**（PR #7–#15）。 377  572（server）+ 59（client）+ 5  Playwright，CI  job 。、** 9 **（ P0）， MASTER_PLAN §2b。，。

>  — **P0**: ；**P1**:  bug / ；**P2**: ；**P3**: 。
>  ✅ = /； = （，）。

---

## 0. 

|  |  |
|---|---|
| `npm test`（） | ✅ 377/377 （~1s）— ： 234， 377 |
| `cd client && npx vite build` | ✅ ， bundle 437KB（gzip 115KB） |
|  clone  `npm install` | ❌ ****（ DX-1） |
| `.claude/launch.json` | ❌  `/usr/local/bin/node`（ DX-2） |
| 22  | ✅ ， /  |
| ZH  | ✅ （1511/1511 key ） |
|  375px | ✅  + ， |
|  | ✅  → /signup  →  →  →  workspace（Editor） |

---

## 1. P0 — （）

### P0-1 ✅ （#7） · `POST /api/pipeline/jobs/:id/approve` ， 500
`server/index.js:5174`  `contacts`  `kol_email=COALESCE(kol_email, ?)` — **`contacts`  `kol_email` **（ PRAGMA ； schema  migration ， `kol_email`  `k.email AS kol_email` ）。 pipeline job  `stage='send'`， → job  send 。**Pipeline 。**
：`server/index.js:3455-3461` Cmd-K  select `kol_username, kol_email`  `contacts.updated_at` ， `.catch(() => [])`  → 。
**:** approve  `kol_email` （ `pipeline_jobs.email_to`）； join `kols` 、 `created_at`。 UPDATE 。

### P0-2 ✅ （#7） · `GET /api/campaigns/:id/roi`  Postgres  500
`server/roi-dashboard.js:21,25,30`  CTE  SQLite  `datetime('now','-30 days')`， `usePostgres` （）。 SQLite ， Cloud SQL PG15  `function datetime(unknown, unknown) does not exist` → ** ROI **。
**:** JS  ISO cutoff （`scheduler.js:52` ），。

### P0-3 ✅ （#7， #11） · `runPipeline`  `kol_database`  `workspace_id`
`server/index.js:5012-5024`  INSERT  `workspace_id`（）， nullable 。：pipeline  KOL  `/api/kol-database`（ workspace ）****； run  uuid，`ON CONFLICT (id)`  → 。
**:**  `workspace_id`（）， `(workspace_id, platform, username)`；。

---

## 2. P1 —  /  ✅ （#8 / #14）

| # |  |  |  |
|---|---|---|---|
| S-1 | `server/index.js:5761-5985` | `/api/discovery/batch-email`  kol_database  workspace ， `INSERT OR REPLACE`  id ** workspace_id**（SQLite）/ （PG） | A  batch-email，/ B  |
| S-2 | `server/index.js:2129-2214, 5239-5399` | ** `/api/data/*`  workspace **（content_data / registration_data / daily stats / dashboard combined ） | / |
| S-3 | `server/auth-google.js:98-124` | **Google SSO **：callback  +  workspace； `email_verified`  |  GOOGLE_OAUTH  Google ； |
| S-4 | `server/index.js:2596-2599` | SSE agent run  workspace ** query **， `workspace_id`  |  runId  agent  |
| S-5 | `server/index.js:1666-1698` | Resend  webhook  contact/pipeline， workspace  | ， |
| S-6 | `server/rbac.js`  | RBAC  4 ；viewer 、 campaign、 | （，） |
| S-7 | `server/index.js:1627,1820` | Resend / Apify webhook  secret **** |  secret / |
| S-8 |  `app.set('trust proxy')` | Cloudflare→Cloud Run  `req.ip` ，authLimiter 10/min  |  |
| S-9 | `server/index.js:2838-2903` |  token（ Gmail ） API-key **** |  MAILBOX_ENCRYPTION_KEY  |
| S-10 | `server/index.js:330` |  origin ， CORS  |  reset-token  |

P2/P3 （SSRF 、CSV 、session token 、Gmail RFC822 、oauth_states 、invite-code lookup 、） master plan §PR-C。

## 3. P1 —  ✅ （#9 / #13）

| # |  |  |
|---|---|---|
| C-1 ✅ | `WorkspaceSettingsPage.jsx:381-410, :89` | ** key**（`workspace.invite_link_title`  6  key ； `workspace_settings.*` ）—  |
| C-2 | `KolDatabase.jsx:45-54` | （cleanup  interval  ref， effect ）→  "scraping"  |
| C-3 | `ContactModule.jsx:57,62,231` | 5s  `loading`  true → ** 5 **，/ |
| C-4 ✅ | `ConductorPage.jsx` | Build plan ****（ toast ； 400 ）—  |
| C-5 ✅ | `DiscoveryPage.jsx` |  Start discovery  "Starting..." ， —  |
| C-6 ✅ |  `/#/signup?code=...` |  404（authed  /signup）， —  |
| C-7 | `CalendarPage.jsx:17,85` |  UTC  + isToday  — UTC+8  00:00-08:00 、""（✅  8/8  8/9） |
| C-8 | `ContentStudio.jsx:559,124` |  `toISOString().slice(0,16)`  datetime-local — UTC+8  8 ，（`ContactThreadDrawer` ） |

P2 （EventSource/interval 、、campaign 、、toast  aria-live、8+  modal 、`/data` 、Landing  "Sign In"  ✅、Ads/Translate  ✅、changelog  markdown ✅、KOL  EMAIL  ✅） master plan §PR-D/§PR-F。

## 4. P1/P2 —  ✅ （#10 / #15）

| # |  |  |
|---|---|---|
| Q-1 | `bullmq-queue.js` vs  | BullMQ  `push()`/`getStats()`  async，****： jobId  `{}`、 stats  TypeError、Redis  `setInterval`  push  unhandled rejection——** `process.on('unhandledRejection')`** → Node ≥15 ， |
| Q-2 | `email-jobs.js:78` | ""（`UPDATE ... WHERE status='pending'` + rowCount）→ BullMQ （）**** |
| Q-3 | `scheduler.js:53-127` | follow-up  `follow_up_count` （5  tick ）； due-SELECT→UPDATE→enqueue  |
| Q-4 | `scheduled-publish.js:69-81` |  UPDATE  `AND status='pending'`  →  |
| Q-5 | `index.js:1485-1499` | `/batch-send` ， workspace  →  |

## 5. DX /  ✅ （#7 / #12 / #15）

| # |  |
|---|---|
| DX-1 ✅ | ** clone  `npm install`  `undici`**（OTel auto-instrumentations peer-dep ；Dockerfile  `--legacy-peer-deps` ）→ `npm test`  MODULE_NOT_FOUND。： `.npmrc`（`legacy-peer-deps=true`） OTel  |
| DX-2 ✅ | `.claude/launch.json`  `/usr/local/bin/node`，Homebrew ARM  preview_start 。 `"node"` |
| DX-3 ✅ |  `SQLITE_BUSY`（ 3 ，）—  test runner  SQLite ， per-suite  DB  WAL + busy_timeout |
| DX-4 | `server/seed-demo.js`  `index.js`  `seedDemoData()` ； `hakko-q1-all` campaign  workspace_id， `POST /api/data/seed-demo`  |
| DX-5 | CLAUDE.md/： 234 （ 377）、~5100  index.js（ 6460）、" Sentry/OTel"（）、`POST /api/invitations`（）；MULTITENANCY.md  NOT NULL （ P0-3/S-1/S-2 ） |

## 6. （）

- `scoped()` +  scope lint ，`index.js` （join  workspace ）
- ：register 410、 token/ token  sha256 、invite-code 
- `email-jobs.js` ：/、pipeline 、 workspace 
-  401 （）、`FormField`/`ConfirmDialog`  a11y 、EN/ZH  1511 key  dev  key 
- 、、Cmd-K、onboarding、changelog ——4 

---

** PR  [MASTER_PLAN_2026-08.md](./MASTER_PLAN_2026-08.md)，、。**
