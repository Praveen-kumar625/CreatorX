<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# CreatorX  · 2026-08

**:** [E2E_REVIEW_2026-08.md](./E2E_REVIEW_2026-08.md)（ e2e review，HEAD `ce5977a`）
**:**  review  + `ROADMAP_2026-Q2.md`  + `memory.md` §6  bug 
**:**  PR ，、（`npm test` + client build + ）

---

## 0. 

（→→→→ + 18 agents +  + ），****： API  500、pipeline 、 6 、CI  5 。（PR-A/B/C/D），（PR-E）， Q2 roadmap （§4）。

---

## 1. Q2 Roadmap （TODO ）

>  2026-08-09 。。

|  |  |  |
| --- | --- | --- |
| A1 Sentry | ✅  | `891f209` |
| A2 OTel | ✅  | `8f00ad1`； #7  |
| A3 BullMQ | ✅  | #10  API  +  |
| A4 Redis cache/rate-limit | ✅  | `b15201e` |
| A5 /metrics | ✅  | `98a0d2d`；BullMQ  #10  |
| B1  | ✅  | `98a0d2d` |
| B2 A/B winner UI | ✅  | `4619956` |
| B3 Conductor  SSE | ✅  |  → #9 ，#18  SSE  |
| B4 Hunter Email-Finder | ✅  | `4619956` |
| B5 EMAIL_EXISTS  | ✅  | `98a0d2d`； key  #9  |
| C1 Playwright  | ✅  | #12（5 ， CI） |
| C2  | ✅  | 4  → 13  / 82 （#12/#13/#17/#18/#19） |
| C3  | ✅  | #12  discovery→pipeline→contact→send  |
| C4 CI  | ✅  | #7 ；#12  client vitest + Playwright job（ 5  job） |
| C5 FormField a11y  | ✅  | #13（ CSS class） |
| D1 Ads  | ⏸  |  + sandbox ， |
| D2 Marketplace  | ✅  | #19（， §4-3） |
| D3 pgvector wiring | ✅  | `4619956` ，****（embed ） → #20  |
| D4 Plugin API spec | ✅  | `docs/PLUGIN_API_v0.md` |
| D5 Token metering | ✅  | #17（， §4-2） |

 TODO/FIXME ：**0 **（，——）。

---

## 2. PR （，）

### PR-0 · docs:  review + 

`docs/E2E_REVIEW_2026-08.md` +  + CLAUDE.md/memory.md （377 、6460 、Sentry/OTel 、 `POST /api/invitations` ）。
**:** ，。

### PR-A · fix: P0  +  + CI 

|  |  |
| --- | --- |
| A-1 | approve  `contacts.kol_email`（ `pipeline_jobs.email_to` ）；Cmd-K  join `kols` 、 `created_at` |
| A-2 | `roi-dashboard.js`  CTE  cutoff  JS  ISO （） |
| A-3 | `runPipeline`  `kol_database` INSERT  `workspace_id`， `(workspace_id, platform, username)`  |
| A-4 |  `.npmrc`（`legacy-peer-deps=true`）→  clone `npm install`  |
| A-5 | `ci.yml`  `npm ci`  `--legacy-peer-deps` → CI  |
| A-6 | `.claude/launch.json` `runtimeExecutable`  `"node"`（） |
| A-7 | ：approve  UPDATE、ROI 、runPipeline  workspace_id |
**:** `npm test` （）；GitHub Actions ； approve 。

### PR-B · fix(security):  + 

|  |  |
| --- | --- |
| B-1 | `/api/discovery/batch-email`：kol_database / workspace ， REPLACE |
| B-2 | `/api/data/*`  `scoped()`，INSERT  `workspace_id` |
| B-3 | `/api/stats`  skip  workspace  |
| B-4 | SSE run ： run  `findMembership(run.workspace_id, user.id)`， query  |
| B-5 | Google SSO：/，； `email_verified` |
| B-6 | `app.set('trust proxy', 1)` +  client IP |
| B-7 |  webhook secret （fail-closed），dev  |
| B-8 | （batch-email 、/api/data 、SSE ） |
**:** ； workspace  batch-email / data 。

### PR-C · fix(queue): BullMQ  +  + 

|  |  |
| --- | --- |
| C-1 |  `process.on('unhandledRejection'/'uncaughtException')` → Sentry + ， |
| C-2 | BullMQ `push`/`getStats`  async （ shim）； stats  + /metrics  |
| C-3 | `email-jobs`：（ UPDATE + rowCount）， |
| C-4 | follow-up  `follow_up_pending`，tick  |
| C-5 | `scheduled-publish`  `AND status='pending'`  |
| C-6 | `/batch-send`  workspace  |
**:** ；`REDIS_URL` /（push 、stats、 Redis ）。

### PR-D · fix(client):  bug 

|  |  |
| --- | --- |
| D-1 |  6  `workspace.*`  key（EN+ZH， `workspace_settings.*` ）+ `pipeline.*` 3  + `nav.*` 2 ； |
| D-2 | ConductorPage：Build plan  toast + ErrorCard； try/catch + unmount  |
| D-3 | DiscoveryPage： |
| D-4 | KolDatabase： ref （ scraping） |
| D-5 | ContactModule： loading（）；campaign  |
| D-6 | CalendarPage / ContentStudio ：（ `toLocalInputValue`） |
| D-7 |  `/signup`、`/accept-invite` → ， 404 |
| D-8 | Landing  "Sign In"  "Sign up with invite code" |
| D-9 | ConnectionsPage/AgentsPage/ContentStudio  interval/EventSource unmount  |
**:** client build + vitest ；（EN+ZH ）。

### PR-E · test: （roadmap C1/C3/C4 ）

Playwright  3 （→→pipeline approve→） CI；discovery→pipeline→contact→send （mock LLM/Resend）；CI  client vitest job。SQLITE_BUSY （per-suite DB ）。
**:** CI  job（unit / integration / e2e） 5 。

### PR-F · chore(security-hardening) + （P2/P3 ）

SSRF  `safeFetch`（）、CSV 、session token 、Gmail 、oauth_states TTL、invite-code lookup 、、 token （S-9）、RBAC （S-6，viewer ）、Ads/Translate/Calendar  FormField、toast aria-live、modal 、changelog  markdown 、`/data` 、KOL  EMAIL  "Outreach draft"、~23  api  + ~200  i18n key 。
**:**  2-3  PR ，。

---

## 2b. （2026-08-09 ）

** + Q2 roadmap 。main ：server 656  / client 82  / Playwright 5  / CI  job 。**

：server 377 → 656（+279），client 0 → 82，E2E 0 → 5。CI  2026-05 ，。

|  | PR |  |
| --- | --- | --- |
| PR-0  | [#6](https://github.com/oratis/CreatorX/pull/6) | ✅  |
| PR-A P0 + CI | [#7](https://github.com/oratis/CreatorX/pull/7) | ✅  |
| PR-B / | [#8](https://github.com/oratis/CreatorX/pull/8) | ✅  |
| PR-C  | [#10](https://github.com/oratis/CreatorX/pull/10) | ✅  |
| PR-D  bug | [#9](https://github.com/oratis/CreatorX/pull/9) | ✅  |
| PR-J （§4-6 ） | [#11](https://github.com/oratis/CreatorX/pull/11) | ✅  |
| PR-E  | [#12](https://github.com/oratis/CreatorX/pull/12) | ✅  |
| PR-F2  | [#13](https://github.com/oratis/CreatorX/pull/13) | ✅  |
| PR-F1  | [#14](https://github.com/oratis/CreatorX/pull/14) | ✅  |
| ：/ | [#15](https://github.com/oratis/CreatorX/pull/15) | ✅  |
|  | [#16](https://github.com/oratis/CreatorX/pull/16) | ✅  |
| D5  | [#17](https://github.com/oratis/CreatorX/pull/17) | ✅  |
| B3 Conductor SSE | [#18](https://github.com/oratis/CreatorX/pull/18) | ✅  |
| D2 Creator Marketplace | [#19](https://github.com/oratis/CreatorX/pull/19) | ✅  |
| ：embed  +  | [#20](https://github.com/oratis/CreatorX/pull/20) | ✅  |

### （）

 review ，，：

|  |  |  |  |
| --- | --- | --- | --- |
| **** — auth/discovery/export/sendEmail  IP ，； `consume()`  | P1 | PR-F1  | #15 ， |
| **--** — ， UNIQUE  → exit(1) | P1 | PR-E  | #15 （PG advisory lock + ） |
| **session  schema → ** | P0 |  PR-F1  | #14 （，） |
| **ErrorCard  CSS token → ** | P1 | PR-F2  | #13 （""） |
| **Ads/Translate  `className="input"`** | P2 | PR-F2  | #13 （） |
| **SSE agent-run  HEAD ** — workspace ，401  handler  query-token  | P1 | PR-B  | #8  |
| ** approve  `stage='send'`** — dry-run  pipeline  | P2 | PR-E  | ， |
| **YouTube API  encodeURIComponent** | P2 | PR-F1  | #15  |
| **`client/node_modules` ** — ，check out （ ELOOP） | P2 |  #13  | #15 （.gitignore ） |
| **D3「pgvector wiring」** — `llm.embed({texts:[…]})` ， → `findBestBrandVoice()`  null。""， | P1 |  D5  | #20  |
| **** — `complete()`  `recordUsage()`（）， `usage` →  `agent_runs` ， `getStats()`  | P1 |  D5  | #20 （ 0 、 token 、 `cachedUsdCents` ） |
| **`llm` ，** —  provider  fetch + json()。 B3  token  | P3 |  B3  | #20  |

### （）

- **viewer  5  CSV **（`data.export`  editor+，）
- **editor **（`content.delete`  admin，"=admin"）
-  viewer  →  403 toast。UI  S-6 ，
- ** `RESEND_WEBHOOK_SECRET`/`APIFY_WEBHOOK_SECRET`  webhook **（fail-closed，#8）
- ** `MAILBOX_ENCRYPTION_KEY` **（#14；CLAUDE.md ，）

---

## 3. 

```
PR-0 ──┐
PR-A ──┼── ，（PR-A ， CI ，
PR-B ──┤     PR ）
PR-C ──┤
PR-D ──┘
PR-E ──  PR-A（CI ）+ PR-D（approve  e2e）
PR-F ── ，
```

（ memory.md §7.3）：PR-A/B ****（P0 + ）；C/D ；E/F 。

---

## 4. ：Q2 roadmap 

1. **B3 Conductor SSE** — ✅ （[#18](https://github.com/oratis/CreatorX/pull/18)）。****：`server/llm` ，token  provider ， PR
2. **D5 usage ** — ✅ （[#17](https://github.com/oratis/CreatorX/pull/17)）。，`agent_runs` 。****：`generateOutreachEmail`（， workspaceId）、brand-voice embedding、community ， run  token
3. **D2 Creator Marketplace** — ✅ （[#19](https://github.com/oratis/CreatorX/pull/19)）。****： 100 ； + 6 。： campaign（`kols`  `is_sample` ，）
4. **D1 Ads ** — ⏸ ****： Meta/Google  sandbox ，，
5. **Hunter ** — ⏸ ****：Hunter Email-Finder  API，
6. **MULTITENANCY.md ** — ✅ （[#11](https://github.com/oratis/CreatorX/pull/11)）
7. **ContactModule/PipelinePage UI ** — 
8. **** — 。#14  RBAC ，viewer  403 toast

### （）

1. **`generateOutreachEmail` ** ——  LLM ； workspaceId  5 
2. **** ——  viewer  403 toast 
3. ** approve  `stage='send'`** —— 
4. **SSE token  query string** ——  stream ticket（TTL + ），
5. **provider ** ——  B3  token ， `llm` 
6. **Marketplace /** ——  listing  DELETE
7. **DNS-rebinding SSRF** ——  resolve-then-pin 
8. ** platform token ** —— 

### （，）

- ** approve  `stage='send'`** —  Resend/SMTP 
- **DNS-rebinding SSRF** — `assertSafeUrl` ， IP ； resolve-then-pin 
- ** platform token ** — 、，
- **`content_daily_stats`  `UNIQUE(content_url, stat_date)`** —  URL （fail-closed），
- **design.md ** — §10.3 、§12  `FUNNEL_COLORS`、§8.3  modal 

---

## 5. 

- [x] PR-0～PR-D  main，CI 
- [x] PR-E / PR-F （#12 / #13 / #14）
- [x] E2E_REVIEW  P0/P1 （ §2b）
- [x] §4  roadmap （B3 / D5 / D2，）
- [x] memory.md §6  bug 
- [ ] ****，： / approve  / ROI  /  ← **， `./deploy.sh`**

### （）

1. **`MAILBOX_ENCRYPTION_KEY`  Secret Manager ** ——  fail-fast（#14 ）
2. **`RESEND_WEBHOOK_SECRET` / `APIFY_WEBHOOK_SECRET`  webhook **（#8 fail-closed）；，，
3. ** migration **：`workspace_id NOT NULL` ； `GET /api/admin/orphan-rows` ， migration id  `schema_migrations` 
4. **RBAC ** ——  §2b「」，

**Owner:** Claude Code ，；（ RBAC ）。
