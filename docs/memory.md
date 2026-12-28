<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# CreatorX — Project Memory

> **** —— "，"、、、、。 Claude Code ****。

>  [`CLAUDE.md`](../CLAUDE.md) ：CLAUDE.md  + ； + （""）。

>  auto-memory（ `~/.claude/projects/...`）： Claude  user-specific facts；、。

---

## 1. 

|  |  |
| --- | --- |
| **Domain** | `https://CreatorXes.com/`（ `es`  `ex.com`） |
| **GCP Project** | `gameclaw-492005` (project number `740114287797`) |
| **Region** | `us-central1` |
| **Service** | `CreatorX` (Cloud Run) |
| **Cloud SQL Instance** | `CreatorX-db` (Postgres 15) |
| **Cloud SQL Connection** | `gameclaw-492005:us-central1:CreatorX-db` |
| **DB user / password** | `postgres` /  Secret Manager  `DATABASE_URL`（** `.env`**， §5.5） |
| **Database name** | `CreatorX` |
| **Image registry** | `gcr.io/gameclaw-492005/CreatorX:latest` |
| **OAuth callback base** | `https://CreatorXes.com` |
| **Resend From email** | `contact@market.hakko.ai` |
| **Resend Reply-To** | `market@hakko.ai` |
| **Cloudflare** | DNS + CDN（ Cloud Run ） |
| **Memory.md ** | 2026-08-09 (post `#20`) |

### 1.1  Admin

- **`wangharp@gmail.com`** — `users.role='admin'` +  workspace `admin` （Oratis Kamir's workspace, id `3572f1ed...`）
-  3  prod  `member`， admin 

### 1.2 Cloud SQL 

```bash
cloud-sql-proxy --port 5434 gameclaw-492005:us-central1:CreatorX-db &
#  pg client  localhost:5434
# password  Secret Manager （ .env）：
gcloud secrets versions access latest --secret=DATABASE_URL --project=gameclaw-492005
```

****： cloud-sql-proxy （`dimbluedot:us-central1:luddi-pg`， 5433）。 5434 。

---

## 2. 

### 2.1 `hakko-q1-all`  campaign， fallback

 `seedDemoData()`  `id='hakko-q1-all'`  campaign。****。

（pre-`7c825d7`） `'hakko-q1-all'`  fallback campaign id ——  bug， workspace "" campaign 。 `defaultCampaignForWorkspace(workspaceId)` 。

****： `hakko-q1-all`  fallback ，。

### 2.2  DB  — `usePostgres` 

`server/database.js`  `DATABASE_URL.startsWith('postgresql://')`  `pg`， `better-sqlite3`。：

-  SQL ****
-  Postgres-only （ `RETURNING *`、`ON CONFLICT`、`ALTER TABLE ... ALTER COLUMN`） wrap `if (usePostgres) { ... } else { ... }`
- `2026-04-19-sso-billing-blog` migration  SQLite  `ALTER COLUMN ... DROP NOT NULL` ， `usePostgres` （ `STATUS_AND_GAPS.md` §4.1 ）

****： migration ：`SQLite npm test` + `psql against staging`（ staging， prod ）。

### 2.3 `email_events`  migration 

`5aff917`（ outreach upgrade） schema A；origin PR `a566132`（Resend webhook） migration  schema B  ALTER。rebase  `MIGRATIONS`  —— schema A ，schema B  `CREATE INDEX ON ... provider_email_id` 。

****：commit `47c05f8`  origin  `2026-04-24-email-events` migration。 schema A（`provider_message_id` ， `provider_email_id`）。

****：runtime （webhook handler） `provider_message_id`。 `provider_email_id` ，，。

### 2.4 `subscriptions`  dormant

 Stripe （commit `bccfdde`）。（ migration ），。****，。

### 2.5 `pipeline_jobs`  `contacts` 

：

- Pipeline flow：`pipeline_jobs.stage`（scrape → write → review → send → monitor）
- Contact flow：`contacts.status`（draft → pending → sent → delivered → opened/replied）

`44324f9` **unified**：

- `runPipeline`  write  `contacts` ， `pipeline_jobs.contact_id`
- `/api/pipeline/jobs/:id/approve` ， push `email.send` job
- `email.send` worker  `pipeline_jobs.stage`（ → monitor，terminal  → review）

****： approve  fork 。（）， worker。

### 2.6 

`POST /api/workspaces/:id/members` ，**branches**：

-  `users`  →  INSERT INTO `workspace_members`
-  → INSERT INTO `invitations`（ token）， admin

 `POST /api/invitations/:token/accept`（）——  user +  workspace + 。

****： admin  UI ； `/api/auth/register` （ 410 Gone）。

### 2.7 `mailAgent.sendEmail` 

：`sendEmail({ to, subject, body, fromName, workspaceId, replyTo })` —— `workspaceId`  `platform_connections`  Gmail token。

（rebase ）：`sendEmail({ to, subject, body, fromName, mailboxAccount, onCredsRefreshed })` —— `mailboxAccount`  `mailbox_accounts` （ credentials）。

**`workspaceId` **。 `workspaceId`， bug。`/api/pipeline/jobs/:id/approve` ，。

### 2.8 i18n 

`client/src/i18n.jsx`（~2900 ） + Provider + hook。 key ** locale **。 key （ `auth.invite_only_note`）。

### 2.9  i18n key 

-  `.`， snake_case
- /：`auth.*`, `nav.*`, `common.*`, `pipeline.*`, `contacts.*` 
-  `common.*`
-  `common.error_*`
-  `{{var}}` 

---

## 3. （ADR-style，）

### 3.1 Why HashRouter not BrowserRouter

`/#/path`  ——  Cloud Run + Cloudflare ，BrowserRouter  catch-all rewrite，HashRouter 。：URL ""。SEO （B2B SaaS  landing page，）。

### 3.2 Why no SSR / Next.js

CreatorX ， LandingPage。 SEO ，。Vite SPA + Express  Next.js monorepo  50%。

### 3.3 Why custom job queue not BullMQ

： Cloud Run（max-instances=1），in-process 。 —— Sprint 1 task A3  BullMQ。

### 3.4 Why no Redis (yet)

。Sprint 1 task A4  Redis（Memorystore）， cache + rate-limit。

### 3.5 Why no ORM

Raw SQL （ `scoped(workspace.id)` helper）。Prisma / Drizzle " WHERE"。：CRUD 。

### 3.6 Why ZH + EN, not full i18n framework

i18next、react-intl （2 、~500 keys）。 `t(key, vars)`  30 。 key  2000  4 。

### 3.7 Why pgvector enabled but unused

migration `2026-04-22-brand-voice-embeddings` ，`brand_voices.embedding` ，`llm.embed()` ，** agent **。Sprint 2 task D3  content-text agent。

### 3.8 Why the social-ops capability layer is a credential-free sub-package（2026-09-08）

Cuddler（），：**Cuddler ，**。 `packages/social-ops`（`@CreatorX/social-ops`，，CJS）：，** `process.env`**（），。——** HTTP**， HTTP  token 。

：

- `server/publish/oauth.js`  X / IG / YouTube / TikTok / Reddit `publish*`  stub，****； `packages/social-ops/connectors/`， oauth.js 。
- **Dockerfile  `COPY packages/`**（ `COPY server/` ）； `MODULE_NOT_FOUND`， `npm test` 。
- （bot  /  /  DM  /  / ） `packages/social-ops/refusals.js`  `manifest()` ； `matrix/policy`、`edm/*`、`community` agent 、`manual_package` 。 `docs/SOCIAL_OPS_CAPABILITY_LAYER.md`。

**2026-09-08 ——（Cuddler，`LuddiAI/Cuddler#3482`），**：

-  `pnpm add "github:oratis/CreatorX#path:/packages/social-ops"`，
  **codeload tarball +  commit**， git  URL —— ** git**
  （alpine ）。 =  `pnpm add`  commit。
- ** Next.js `output: "standalone"` **：`.pnpm` ，
  **** `node_modules/@CreatorX/social-ops`  pnpm link。
  「30 、」， vitest / tsc / next build ，
  「 503」。 CI 。

**2026-11-17 ——（Cuddler #8108）**：

- **Reddit connector  `publish()` **，（`manual_package`，、）； `/api/submit`  `submit()`， Reddit 。 `publishReddit`  `community.promoteOnReddit` / `contributeOnReddit`  `submit()`。 `manifest()`  manual  `null`，Reddit  manual 。
- ，； `UNVERIFIED`。Instagram （100 / 50）， `connectors.instagram.fetchPublishingLimit()` ， `limits.perDay`。

---

## 4. 

### 4.1 `deploy.sh`  `^##^` 

`gcloud run deploy --update-env-vars`  `,` 。 `CORS_ORIGINS=https://a.com,https://b.com`  —— 。

`deploy.sh`  `^##^`  `##`，：

```
^##^BASE_PATH=##NODE_ENV=production##CORS_ORIGINS=https://a.com,https://b.com##...
```

****： `deploy.sh`  `ENV_VARS` ** `^##^` ** `##\` 。

### 4.2 Secret Manager API 

`gcloud run deploy --update-secrets`  secret ，**Secret Manager API  GCP **。：

```
Cannot update environment variable to the given type because it has already been set with a different type.
```

：

```
Secret Manager API has not been used in project 740114287797 before or it is disabled.
```

****： `./setup-secrets.sh`（ `gcloud services enable secretmanager.googleapis.com`）。idempotent，。

### 4.3 env → secret 

** env**（`--update-env-vars=FOO=bar`）， secret （`--update-secrets=FOO=foo-secret:latest`），Cloud Run "can't change type"。

****： `./migrate-env-to-secret.sh`  `--remove-env-vars=FOO,...` ， redeploy。idempotent。

### 4.4 Cloud Run env 

`--update-env-vars="FOO=bar,BAZ=qux"` ****，。 `deploy.sh`  env  `ENV_VARS`  ——  deploy  env （ `2728811`  17  env ）。

---

## 5. 

### 5.1  SQLite （ prod）

```bash
mv .env .env.prod-backup     #  prod env
#  API key  .env
preview_start CreatorX     # server  SQLite fallback
preview_start CreatorX-client
# ... 
rm .env && mv .env.prod-backup .env   # 
```

****：preview_start  `.env`  cloud-sql （ DATABASE_URL  postgresql://）。

### 5.2 

```bash
node --test server/__tests__/email-jobs.test.js
node --test --test-name-pattern "specific test" server/__tests__/*.test.js
```

`npm test` ，~1 （`c7c7d5b`  680  / 71 ）。 vitest（`cd client && npx vitest run`）+ Playwright（`npx playwright test`）。

**。** ， commit  ——  PR 。#26  5  `234`/`377`/`656`  `678`，#28  679。****，。

**`SQLITE_BUSY` 。** `npm test`  `node --test`，，**** `CreatorX.db`。 2-5  `{ code: 'SQLITE_BUSY' }`，。：

```bash
node --test --test-concurrency=1 server/__tests__/*.test.js   # ，~8 ，
```

 =  flake。。（ main ， PR 。）

### 5.3  build 

```bash
cd client && npx vite build   #  client/dist/
```

build ：

-  i18n key  `t('key')`  —— ， key 
-  type / import  —— 

### 5.4  prod 

```bash
gcloud run services logs read CreatorX --region=us-central1 --limit=50 --project=gameclaw-492005
```

Sentry（`server/sentry.js`， `891f209`） OpenTelemetry（`server/otel.js`， `8f00ad1`）**** ——  `SENTRY_DSN` / OTLP endpoint 。 grep Cloud Run 。

### 5.5 prod DB 

```bash
cloud-sql-proxy --port 5434 gameclaw-492005:us-central1:CreatorX-db &
node -e "
const { Client } = require('pg');
const c = new Client({ host: 'localhost', port: 5434, user: 'postgres', password: '< gcloud >', database: 'CreatorX' });
c.connect().then(async () => {
  const r = await c.query('SELECT ...');
  console.log(r.rows);
  await c.end();
});
"
kill %1
```

****。（admin  user ）。

---

## 6.  bug（）

> **2026-08-09 ** ——  e2e review + 15  PR（#6–#20）。 [E2E_REVIEW_2026-08.md](./E2E_REVIEW_2026-08.md)  [MASTER_PLAN_2026-08.md](./MASTER_PLAN_2026-08.md)。

### 

|  |  |
| --- | --- |
|  frontend  | 13  / 82  vitest + 5  Playwright， CI（#12/#13） |
|  Sentry / OTEL | ； #7  |
| In-process job queue  | BullMQ API  +  + （#10） |
| pgvector  agent  | ****（embed ，`findBestBrandVoice`  null）→ #20 。**2026-08-09  prod：`brand_voices`  0 **，， backfill |
| ContactModule 5s  429 |  loading + （#9）；（#15） |
| Hunter API  KOL  | ，（ API ） bug |

###  / 

| Bug |  |  |
| --- | --- | --- |
| `subscriptions`  dormant |  |  |
| ** approve  `stage='send'`** |  Resend/SMTP ， monitor | dry-run  pipeline  return；#12  |
| **`generateOutreachEmail` ** |  LLM  |  workspaceId， 5  |
| **** | viewer  403 toast | #14  RBAC  |
| **SSE token  query string** | / | ， stream ticket |
| **DNS-rebinding SSRF** |  IP  | `assertSafeUrl` ， resolve-then-pin |
| ** platform token ** |  | 、 |
| `content_daily_stats`  UNIQUE(content_url, stat_date) |  URL  | fail-closed， |
| Marketplace / |  listing  DELETE | provenance ， opt-out |
| **design.md ** | §10.3 、§12  FUNNEL_COLORS、§8.3 modal  | #13  |
| **brand voice  embedding** |  | `POST /api/brand-voices` （`server/index.js:3419`）， GET/POST/DELETE， update  |
| `ContactModule.jsx`  `PipelinePage.jsx` UI  |  page  |  |

### 、

1. ****： CSS token（ErrorCard ）、 class（`className="input"` ）、（`llm.embed`  null）——，。**"" bug 。**
2. ** = **：session  schema，，。563 。** schema 。**
3. ** = **：`workspace_id`  nullable， INSERT 、 scoped 。#11  NOT NULL 。
4. ** =  review **：`usage-ledger.js`  `0x00`， `\u0000` 。NUL  8000 ，git **** —— `git diff`  `Bin N -> M bytes`，`git blame` 。**：，。** #30 （#27  PR， close），`.gitattributes`  `diff` （ NUL  diff）。** diff  `Bin`， bug 。**

## 7. 

### 7.1 

 build  model /  API endpoint /  component —— **，**。/。

### 7.2 commit message 

 git log  `7c825d7` / `44324f9` / `fa692ca`  commit。：

```
<type>(<scope>): <>

< 1:  / >

< 2: >
-  1
-  2

< 3: >

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
```

type: `feat` / `fix` / `chore` / `docs` / `refactor`。scope: `discovery` / `outreach` / `auth` / `deploy` 。

### 7.3 deploy 

- （i18n /  / a11y） ——  deploy，
- bug  ——  deploy（push + run `./deploy.sh`）
-  ——  deploy + 
-  —— （，""）+  build +  preview ， deploy

### 7.4 push  checklist

- [ ] `npm test` 
- [ ] `cd client && npx vite build` 
- [ ] git diff 
- [ ] commit message  "why"， "what"
- [ ]  API  `docs/MULTITENANCY.md` 
- [ ]  ENV / SECRET  `.env.example` + `setup-secrets.sh` + `deploy.sh` 

---

## 8. （）

1. ** `git push --force`  main** ——  PR 
2. ** `.env`  git** ——  .gitignore，
3. ** `console.log`** ——  `server/logger.js`  `log.debug/info/warn/error`
4. ** prod DB  UPDATE / DELETE** ——  SELECT 
5. ** fork ** ——  `email.send` job queue
6. ** `'hakko-q1-all'`** ——  `defaultCampaignForWorkspace()`
7. ** Stripe / billing ** —— 
8. ** `runPipeline`  `workspaceId`** —— 5 
9. **** —— `/api/auth/register`  410
10. ** ErrorBoundary  throw** ——  React 

---

## 9. 

 memory.md ****：

-  bug →  §6  bug
-  →  §3 ADR
-  Cloud Run / GCP  →  §4 
-  →  §2 

： sprint 。 review ：**Sprint 1 （2 ）**。

---

**Last reviewed:** 2026-08-09 (post `#29` / `c7c7d5b`, main green: server 679 serialized / client 82 / e2e 5).
Prod revision unchanged since `00049-w2x` — **this batch has not been deployed yet**; see
[MASTER_PLAN_2026-08.md](./MASTER_PLAN_2026-08.md) §5 for the pre-deploy checklist (the startup
contract changed: MAILBOX_ENCRYPTION_KEY now fail-fast, webhooks fail-closed without secrets).
