<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# CreatorX · 

**Last reviewed:** 2026-04-22
**Branch:** `main` · **Ahead of origin:** 2 commits ()
**Scope:**  [`ROADMAP.md`](./ROADMAP.md) ，、GitHub 、 v2.0 。

---

## 0. TL;DR

- Phase A (Agent runtime + )  Phase B ( Agents) ，**** SEO / Competitor Monitor / Review Miner / KOL-Outreach / Content-Voice  Agent  Gemini / OpenAI / Anthropic  LLM 。
- Phase C (Publisher)  55%： 8  Intent URL + X/LinkedIn/YouTube OAuth + Medium/Ghost/WordPress  + Translate Agent ； TikTok / Instagram（OAuth ）/ Threads / Facebook Graph / Pinterest / Weibo OAuth、 (Editor→Approver→Publisher) 。
- Phase D / G （Ads、Community  Agent）；Phase E  KOL /， Marketplace / Match / Negotiation / Escrow。
- ****：`npm test`  migration `2026-04-19-sso-billing-blog`  SQLite  `ALTER COLUMN ... DROP NOT NULL`（SQLite ）**** —  CI ，。
- ****： origin/main **2  commit**（Google SSO+Stripe+blog publishers+calendar；real-data grounding+Conductor ）—  `git push`。GitHub  push  2026-04-18。

---

## 1. GitHub 

|  |  |
| --- | --- |
|  | `https://github.com/Praveen-kumar625/CreatorX.git` |
|  | `main` |
| origin HEAD | `ec8a9e3` (2026-04-18) |
|  HEAD | `e84f4c3` |
|  | 0 |
|  | **2 commits ** |
|  | clean |

 commit：

```
e84f4c3 feat: Google SSO + Stripe billing + blog publishers + content calendar
7ae93ef feat: real data grounding (SerpAPI/web-fetch) + Conductor parallel execution
```

> ****：（ §4.1），； CI 。

---

## 2. 

：✅  · 🟡  · ❌  · ➕ 

|  |  |  |  /  |
| --- | --- | --- | --- |
| **A · Agent ** | runtime、Conductor、LLM 、trace 、eval 、 | ✅ | `server/agent-runtime/{index,conductor,eval-harness}.js`；`server/llm/index.js` (381 ，Anthropic+OpenAI+Gemini+Volcengine)； `2026-04-19-agent-runtime-tables`；`agent-runtime.test.js`、`llm.test.js` 。****：OpenTelemetry；BYOK vs  spec。 |
| **A.** | workspaces / workspace_members，30+  scope | ✅ | `server/workspace-middleware.js`、`server/rbac.js`、`workspace-isolation.test.js`、`workspace-scope.test.js`。 `2026-04-18-multitenancy-init` 。 |
| **B ·  Agents** | Strategy / Research / Content-Text / Content-Visual / Content-Video + Content Studio | ✅ | `server/agents-v2/{strategy,research,content-text,content-visual,content-video,content-voice}.js`； `ContentStudio.jsx`； `brand_voices`； provider。 |
| **B ➕  Agents** | — | ➕ | `seo.js`、`competitor-monitor.js`、`review-miner.js`、`kol-outreach.js`、`content-voice.js` — 。 |
| **C ·  Publisher** | YouTube / TikTok / IG / X / LinkedIn / FB / Threads / Pinterest / Reddit  +  +  +  | 🟡 | `publisher.js`  Intent URL（8 ）；`publish/oauth.js`  **X + LinkedIn** OAuth  **Medium / Ghost / WordPress** API-Key ；`CalendarPage.jsx` ；`scheduled-publish.js`  tick（60s） 2026-04-22  direct 。****：YouTube / TikTok / Instagram / Threads / Facebook Graph / Pinterest / Weibo OAuth；（Editor→Approver→Publisher）；Translate Agent；。 |
| **D · ** | Meta / Google / TikTok / LinkedIn Ads + Budget Optimizer +  +  | ❌ | ****。 `ads-agent`，。 |
| **E ·  v2** | Creator Marketplace、Match / Negotiation Agent、DocuSign、Stripe Connect Escrow、Creator Portal | 🟡 |  v1  `agents/discovery-agent.js` + `kol-outreach.js`；`kol_database`、`campaigns`、`contacts` 。****：Marketplace 、Match Agent、Negotiation Agent、DocuSign/Dropbox Sign、Stripe Connect、creators.CreatorXes.com 、。 |
| **F ·  & ** | Analytics Agent、、、A/B  | 🟡 | `AnalyticsPage.jsx`、`RoiDashboard.jsx`、`roi-dashboard.js`、`ga4.js`。****：Analytics Agent（ `data-agent.js` ）、、Kill/Double-down 、A/B 、 ROI 。 |
| **G ·  & ** | 、、Review mining、CRM lite、Intercom/Zendesk | ❌ |  `review-miner.js`  3 。****：unified inbox、DM/comments 、、VIP CRM、。 |
| **H · ** | 、Stripe 、Plugin API、、SSO (Okta/Azure/AD)、SOC 2、 | 🟡 | ；Google SSO ；Stripe Checkout + Portal + Webhook  (`server/billing.js`)；Billing 。****： Token / API-call  usage-based metering（ cost）、Plugin API、、Okta/Azure AD、SOC 2 、onboarding 。 |

---

## 3. （Roadmap §7.1）

|  |  |  |
| --- | --- | --- |
| Anthropic + OpenAI SDK、SSE | A | ✅ （ Gemini / Volcengine） |
| OpenTelemetry | A | ❌  |
| Image  (DALL-E / Replicate / Stability) | B | 🟡  Doubao Seedream； OpenAI / Replicate |
| pgvector | B | ❌ `brand_voices` ； |
| OAuth for 8+ social | C | 🟡  2  + 3  blog |
| BullMQ + Redis | C | ❌  `server/job-queue.js`  |
| Meta/Google/TikTok Ads API | D | ❌ |
| Stripe Connect / DocuSign | E | ❌ ( Stripe ； Connect) |
| ClickHouse / TimescaleDB | F | ❌  SQLite/Postgres |
| WebSocket gateway | G | ❌  SSE |
| Stripe Billing | H | ✅ |
| Auth0 / WorkOS SSO | H | ❌ ( Google) |

---

## 4. 

### 4.1 （）

`npm test` ****。：

```
server/migrations.js:475  Migration 2026-04-19-sso-billing-blog failed:
  near "ALTER": syntax error
```

 [server/migrations.js:159](../server/migrations.js:159)：

```js
'ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL'
```

SQLite  `ALTER COLUMN ... DROP NOT NULL`。 `catch`  `/duplicate|already exists|does not exist|not null constraint/i`，`syntax error` 。

****： `/syntax error|near "ALTER"/i`（SQLite ）， `usePostgres` 。`llm.test.js`、`agent-runtime.test.js`、`rbac.test.js` ，。

### 4.2  Postgres ( auto-memory)

-  Cloud SQL PG15 ； `server/database.js` （SQLite + pg）， `migrations.js`  SQLite （ALTER 、`TIMESTAMP DEFAULT CURRENT_TIMESTAMP` ）， Postgres 。

### 4.3 

- ~~`server/agents`（v1） `server/agents-v2` ~~ —  2026-04-22 ：`mail-agent.js` → `server/email.js`；`discovery-agent.js` → `server/youtube-discovery.js`；`data-agent.js` → `server/content-metrics.js`；`server/agents/` 。
- `publisher` Agent v1  Intent URL； `server/publish/oauth.js`， Agent 「 Agent 」（）。

---

## 5. （）

1. ** migration **， CI （§4.1）。
2. ** 2  commit**  GitHub origin/main。
3. **Publisher Agent v2**： Agent （ intent/direct ）。OAuth ：2026-04-23 TikTok / Threads / Facebook (Pages) / Pinterest / Reddit provider （+ YouTube OAuth + Data API v3 resumable upload）。：2026-04-23 retry-with-backoff （`next_retry_at` + `max_attempts` +  2/10/30/120 min），transient （429 / 5xx / ） `max_attempts`。
4. ~~**Translate Agent**（Phase C ）： localize 12+ 。~~ ✅ 2026-04-23 agent + `/api/translate` + `/translate` UI （`server/agents-v2/translate.js`，`translate.batch` capability， LLM  N ）。
5. ~~**Ads Agent MVP**（Phase D ）： Meta Ads + Google Ads +  UTMs/， dashboard 。~~ ✅ 2026-04-23 Ads Strategist Agent + `/api/ads/plan` + UI （，）。
6. ~~**Analytics Agent**（Phase F）： `data-agent.js`  v2， + Kill/Double-down 。~~ ✅ 2026-04-23 （`server/agents-v2/analytics.js`，`analytics.interpret` capability， `/api/analytics/*` 、 insights + anomalies + ranked recommendations with `suggested_agent` ）； UI + Conductor 。
7. ~~**Community Agent MVP**（Phase G）： X + LinkedIn comment/DM  + ； inbox 。~~ ✅ 2026-04-23 Community Inbox UI + inbox API + Agent fetch/classify/draft 。
8. ****：pgvector （ embedding）、Redis/BullMQ  in-process 、OpenTelemetry trace。
9. **Plugin API spec**（Phase H ）、**Usage metering**  tokens / API calls， usdCents。
10. **Creator Marketplace ** — （ Roadmap §9 ），。

---

## 6.  vs 

 (migrations.js ):
`workspaces`、`workspace_members`、`subscriptions`、`agents`、`agent_runs`、`agent_traces`、`content_pieces`、`brand_voices`、`scheduled_posts`、`platform_connections` / `prompts` 。

:

- `content_variants` (A/B )
- `channel_connections`  `platform_connections` /（）
- `attribution_events` / `optimization_suggestions`（Phase F）
- ~~`inbox_messages`~~ ✅ (2026-04-22-inbox-messages migration) / `vip_contacts`（Phase G）
- `plugins` / `plugin_installations`（Phase H）

---

## 7.  vs Roadmap §Appendix B

 vs  (`client/src/pages/`)：

|  |  |  |
| --- | --- | --- |
| Strategy | — | ❌ （ Conductor / Agents ） |
| ContentStudio | `ContentStudio.jsx` | ✅ |
| Calendar | `CalendarPage.jsx` | ✅ |
| Creators ( KolDatabase) | `KolDatabase.jsx` | 🟡  |
| Publisher | — | ❌  Connections / Calendar |
| Ads | `AdsPage.jsx` | ✅（2026-04-23，Ads Strategist UI + `POST /api/ads/plan`） |
| Community | `CommunityInboxPage.jsx` | ✅（2026-04-23，Community Inbox UI + inbox-messages API） |
| Analytics | `AnalyticsPage.jsx` | ✅ |
| Agents | `AgentsPage.jsx` | ✅ |
| Conductor | `ConductorPage.jsx` | ✅ |
| Billing | `BillingPage.jsx` | ✅ |
| Connections | `ConnectionsPage.jsx` | ✅ |
| Workspace Settings | `WorkspaceSettingsPage.jsx` | ✅ |
| Landing | `LandingPage.jsx` | ✅ |
| RoiDashboard | `RoiDashboard.jsx` | ✅（） |
| Users | `UsersPage.jsx` | ✅ |
| Pipeline / Contacts / Data | `PipelinePage.jsx` / `ContactModule.jsx` / `DataModule.jsx` | ✅ (v1 ) |

---

## 8. （ 2-week sprint）

- [x] **D0**： `2026-04-19-sso-billing-blog` （SQLite  `ALTER COLUMN ... DROP NOT NULL`），`npm test` 133/133 。
- [x] **D0**：`git push`  commit  origin（2026-04-23  `053dca1..1737eb0`， D2/D3/D5/D7/D10  feature commit）。
- [x] **D1**：`server/agents/`  v1 helper （`email.js` / `youtube-discovery.js` / `content-metrics.js`），`agents/` 。
- [x] **D2**：`scheduled-publish.js` （60s tick  index.js ）， `mode='direct'`  ——  `platform_connections`  token  `publishOauth.publishDirect`  X/LinkedIn/Medium/Ghost/WordPress； 5  direct / intent /  /  / 。
- [x] **D3**：Instagram (Business) OAuth  — Meta Graph v18 （`/media`  container → `/media_publish` ），`exchangeCodeForToken`  Meta  token + Page→IG Business ； `server/__tests__/publish-instagram.test.js` 5 （ /  /  ig_user_id / Meta  / listProviders ）。
- [x] **D5**： `2026-04-22-brand-voice-embeddings` — Postgres  `CREATE EXTENSION vector` + `brand_voices.embedding vector(1536)` + IVFFlat cosine ；SQLite fallback  TEXT  JSON。`llm.embed()`  OpenAI text-embedding-3-small（1536 ）， stats。 3  embed  +  143  pass。
- [x] **D7**：`server/agents-v2/ads.js`  —  Meta / Google Search / Google Display / TikTok / YouTube  offline （creatives、audience targeting、budget split、bidding、KPI、UTMs）， `agents-v2/index.js`。 D1  bug：`youtube-discovery.js`  `content-metrics.js`  `server/agents/`  `require('../proxy-fetch')` （ `./`）— 4  + 150/150 。
- [x] **D10**：`server/agents-v2/community.js`  —  action（`fetch`  X v2 /2/tweets/search/recent  mentions、`classify`  Haiku  sentiment + priority、`draft`  on-brand ）， `2026-04-22-inbox-messages`  `inbox_messages`（workspace_id / platform / external_id ， status  + occurred_at ）。LinkedIn / IG / TikTok fetcher 。6 ， 156/156 。

---

*This is a point-in-time snapshot. ； `ROADMAP.md`。*
