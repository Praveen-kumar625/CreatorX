<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# CreatorX 

> ****： commit `4619956`（Sprint 2 — A/B winner UX + Hunter Email Finder + pgvector wiring）
> ****：2026-04-27
> ****：QA、、、 Claude Code
> ****：（Sprint 2  C2  Vitest），。

---

## 0. 

### 0.1 

|  |  |  |  |
| --- | --- | --- | --- |
| （SQLite fallback） | 、 prod | better-sqlite3 | `http://localhost:5173/`（Vite）+ `http://localhost:8080/`（Express） |
| （ prod Postgres） |  prod  | Cloud SQL via proxy 5434 |  |
|  | 、 | Cloud SQL Postgres 15 | <https://CreatorXes.com/> |

**（ SQLite ）**：

```bash
#  prod env， Cloud SQL
mv .env .env.prod-backup

#  LLM key  .env（ .env.example）
# ANTHROPIC_API_KEY=sk-ant-...
# RESEND_API_KEY=re_...
# MAILBOX_ENCRYPTION_KEY=<base64 32-byte>

preview_start CreatorX          # server :8080
preview_start CreatorX-client   # vite :5173 (HMR)

# 
rm .env && mv .env.prod-backup .env
```

### 0.2 

- **Admin**：`wangharp@gmail.com`（prod  admin）
- ** admin**： server  seed  admin ； server  `users` 
- ****：，admin  `/users`  →  token →  `/#/accept-invite?token=...`

### 0.3 

，：

- [ ] UI  [`design.md`](./design.md)（、 light-gray、icon  aria-label）
- [ ] EN + ZH （`<LanguageSwitcher />`  GlobalHeader）
- [ ] Workspace （ workspace  KOL/contact）
- [ ] （ spinner）—— `<ErrorCard>`  toast
- [ ] （>500ms）
- [ ] DevTools Network  4xx/5xx 

---

## 1. （）

### 1.1 Landing Page `/`

|  |  |  |
| --- | --- | --- |
|  |  `https://CreatorXes.com/` | 、CTA「Sign in」 |
|  |  URL | `CreatorXes.com`（**** `CreatorX.com`） |
| EN/ZH  |  | ； |
| Sign in  |  CTA |  `/#/login` |

### 1.2 Login `/login`、`/auth`

|  |  |  |
| --- | --- | --- |
| （） |  |  `/#/conductor`（） |
| （） |  |  toast， |
| Google SSO | 「Sign in with Google」 | OAuth  →  →  app |
|  |  `POST /api/auth/register` |  410 `REGISTRATION_DISABLED` |
|  |  ZH | （key ） |

### 1.3 Accept Invite `/accept-invite?token=...`

|  |  |  |
| --- | --- | --- |
|  |  admin  token |  + ； name input |
| / token |  token  | ， |
|  |  user  | 409 `EMAIL_EXISTS` + 「log in instead」 |
|  |  |  +  workspace +  `/conductor` |

---

## 2.  & Workspace 

|  |  |  |
| --- | --- | --- |
|  | sidebar  → Logout |  cookie +  `/login` |
|  workspace  | GlobalHeader  workspace | sidebar ； storage  |
| Workspace  |  workspace A  campaign， B | B  A  campaign |
|  workspace |  currentWorkspaceId |  workspace |
| Header `X-Workspace-Id` |  API  |  `/api/*`  header |

---

## 3. （17 ）

，：、、/、ZH/EN 。

| Nav  |  |  admin only |
| --- | --- | --- |
| Conductor | `/conductor` | ❌ |
| Content Studio | `/studio` | ❌ |
| Calendar | `/calendar` | ❌ |
| Connections | `/connections` | ❌ |
| Analytics | `/analytics` | ❌ |
| Community | `/inbox` | ❌ |
| Ads | `/ads` | ❌ |
| Translate | `/translate` | ❌ |
| Agents | `/agents` | ❌ |
| Pipeline | `/pipeline` | ❌ |
| Campaigns | `/campaigns` | ❌ |
| ROI | `/roi` | ❌ |
| Contacts | `/contacts` | ❌ |
| Data | `/data` | ❌ |
| KOL Database | `/kol-database` | ❌ |
| Users | `/users` | ✅ admin/editor |
| Workspace Settings | `/workspace/settings` | ✅ admin |

a11y ： nav  hover  tooltip +  label（DevTools → Accessibility tab）。

---

## 4. Conductor（AI ）

### 4.1  `/conductor`

|  |  |  |
| --- | --- | --- |
| Preset goal  |  |  goal （ "Find 50 KOLs"、"Launch outreach"） |
|  preset |  preset → Plan |  SSE stream， plan steps |
|  goal |  " 10  KOL" | LLM  plan |
|  plan | plan  cancel | ， |
|  plans |  |  plan， steps +  |
| LLM  |  ANTHROPIC_API_KEY | UI  toast  |

### 4.2 SSE 

- DevTools → Network →  `/api/conductor/plan`  EventSource， chunk
-  5 ， hang

---

## 5. Campaign 

### 5.1  `/campaigns`

|  |  |
| --- | --- |
|  campaign |  |
|  |  name ， |
|  campaign |  → ； KOL/contact  |
|  campaign |  workspace  campaign（**** `hakko-q1-all`， `defaultCampaignForWorkspace()` ） |
| `hakko-q1-all`  |  workspace  ID |

### 5.2  `/campaigns/:id`

|  |  |
| --- | --- |
|  name/desc |  |
| KOL tab |  campaign  KOL  |
| Contact tab |  contacts |
| ROI tab |  campaign  |
| Export KOL CSV |  CSV，， UI  |
| Export Contact CSV |  |

---

## 6. KOL Discovery & Database

### 6.1 KOL Database `/kol-database`

|  |  |  |
| --- | --- | --- |
|  |  YouTube / TikTok / Instagram |  |
|  |  "fitness" |  |
|  KOL  |  channel URL → Import |  campaign |
|  |  URL |  |
|  |  KOL  |  followers /  /  |

### 6.2 Discovery Job

|  |  |  |
| --- | --- | --- |
|  discovery | `POST /api/discovery/start`（ UI ） | job  pending → running → done |
|  worker  |  workspace A  job  B | B  A  job |
|  |  API key  |  failed +  |

---

## 7. Pipeline（）

`/pipeline`  Sprint 1 ，6  stage：`scrape → write → review → send → monitor → done`。

### 7.1 

|  |  |  stage |
| --- | --- | --- |
|  |  KOL →  Start outreach | `scrape` |
|  |  | `write`（ LLM  draft） |
|  draft |  subject/body  |  `write`/`review`， |
|  |  Approve | `send`（job  `email.send`） |
|  |  worker  | `monitor`；contact.status = `sent` |
| Resend webhook  |  delivered | `monitor`；contact.status  delivered/opened |
|  |  inbound | `done`（ monitor +  reply） |

### 7.2 

- ****：`POST /api/pipeline/jobs/:id/reject` →  review/draft 
- ** workspaceId**： `runPipeline()`  6  →  fail-fast，**** workspace
- ** KOL **：（ job_id），
- **LLM **： ANTHROPIC_API_KEY → fallback （ stage ）
- **Mailbox **：approve 

### 7.3 Pipeline ↔ Contact 

- Approve pipeline job → `contacts.status` = pending → sent
-  Contact  send → `pipeline_jobs.stage`  monitor
- （ `pipeline_jobs.contact_id`）

---

## 8. Contact （`/contacts`）

|  |  |  |
| --- | --- | --- |
|  +  |  status / campaign |  |
|  contact |  email |  |
| Hunter.io  | KOL  | Hunter API  email |
| Hunter Email-Finder（Sprint 2 ） | KOL  domain |  Hunter Email-Finder  |
| Hunter  |  KOL | 「」 |
|  |  Send |  `email.send` ；UI  sent |
|  |  → Batch send |  `email.batch_send` ； |
|  |  ContactThreadDrawer | （ inbound） |
| Reply |  thread drawer  | 、 thread |
| 5s  |  tab  |  429（） |

---

## 9. Email  & A/B （Sprint 2 ）

### 9.1 （TemplateManagerDrawer）

|  |  |
| --- | --- |
|  | name + subject + body  |
|  | `{{kol.name}}`  |
|  |  |

### 9.2 A/B 

|  |  |  |
| --- | --- | --- |
|  |  variant B、C |  |
|  |  send  split |  variant |
|  |  stats  |  variant open/click/reply rate |
| Promote winner | 「Promote winner」 |  variant  |
| Winner UX  |  | UI  winner  |

---

## 10. Mailbox  & （`/connections`）

### 10.1 Gmail OAuth

|  |  |  |
| --- | --- | --- |
|  |  Connect Gmail → OAuth | ， `mailbox_accounts` |
|  |  DB | `credentials_encrypted`  |
| Token  |  access_token  | `onCredsRefreshed`  DB |
|  |  mailbox  | ，From  Gmail  |

### 10.2  SMTP / DNS

|  |  |
| --- | --- |
| SMTP  |  |
| DNS  | DKIM/SPF/DMARC  |
|  |  |
| Resend  |  mailbox  fallback  Resend `contact@market.hakko.ai` |

### 10.3  OAuth

|  |  |
| --- | --- |
| Instagram | OAuth 、token  |
| TikTok |  |
| YouTube |  |
|  |  disconnect  token |

---

## 11. Content Studio（`/studio`）

|  |  |  |
| --- | --- | --- |
| Text | prompt → Generate | LLM （ SSE）/ ；、 |
| Visual | prompt → Generate image |  URL， |
| Voice | prompt → TTS | ， |
| Video | prompt → Generate |  ID |
| Brand voice  |  Brand Voice  |  |
| pgvector  | （Sprint 2 D3） brand voice |  embedding  voice  |

---

## 12. Calendar / Publisher（`/calendar`）

|  |  |
| --- | --- |
|  |  |
|  |  scheduled_at |
|  |  publisher agent， → published |
|  |  failed +  |
|  |  |

---

## 13. Community Inbox（`/inbox`）

|  |  |
| --- | --- |
|  inbound  | Resend webhook （） |
|  |  |
|  |  API  |
|  /  |  |

---

## 14. Ads（`/ads`）

|  |  |
| --- | --- |
|  ad campaign |  LLM  |
| （Meta/Google） | OAuth + （， UI ，） |
|  /  |  |

---

## 15. Translate（`/translate`）

|  |  |
| --- | --- |
|  | →、→， |
|  | ， |
| Brand voice  |  |

---

## 16. Agents（`/agents`）— 18  LLM Agents

| Agent |  |
| --- | --- |
| `discovery` | KOL  +  |
| `discovery.evals` |  KOL  |
| `kol-outreach` |  draft （ Pipeline ） |
| `content-text` / `visual` / `voice` / `video` | Studio  |
| `research` |  research  |
| `competitor-monitor` |  |
| `strategy` |  |
| `publisher` | Calendar  |
| `community` | Inbox  |
| `review-miner` |  |
| `analytics` |  |
| `seo` | SEO  |
| `ads` | Ads  |
| `translate` | Translate  |

|  |  |
| --- | --- |
| Agent  | 18  |
|  |  →  LLM →  |
|  `/api/agents/cost` |  token +  |
| Agent runs  |  |
|  |  error，UI  |
| Provider fallback |  provider （Anthropic → OpenAI → Gemini → ） |

---

## 17. Analytics & ROI

### 17.1 Analytics（`/analytics`）

|  |  |
| --- | --- |
| GA4  |  |
|  traffic |  |
|  |  |
| GA4 token  | ， |

### 17.2 ROI Dashboard（`/roi`）

|  |  |
| --- | --- |
|  | scrape → contact → sent → opened → replied → signed |
| 0  |  `-`  0 |
| Campaign  |  |
|  | 7d / 30d / custom |

---

## 18. Data Module（`/data`）

|  |  |
| --- | --- |
|  |  |
|  |  URL →  |
| GA4  |  |
| Feishu  | `POST /api/data/feishu/sync`  |

---

## 19. Users （`/users`，admin/editor）

|  |  |
| --- | --- |
|  |  workspace  |
|  |  →  workspace； →  token +  |
| ****（Sprint 2 ） |  Resend ， |
|  |  500，UI 「， workspace」 |
|  role | admin/editor/viewer  |
|  |  |
|  |  |
|  admin  | 403 /  |

---

## 20. Workspace Settings（`/workspace/settings`）

|  |  |
| --- | --- |
| Workspace  | ，sidebar  |
| Brand voice CRUD | 、、 |
| pgvector embedding | brand voice  `embeddings` （admin  DB ） |
|  workspace |  + （ owner） |

---

## 21. RBAC 

 API：

| API | admin | editor | viewer |
| --- | --- | --- | --- |
| `POST /api/campaigns` | ✅ | ✅ | ❌ |
| `POST /api/pipeline/start` | ✅ | ✅ | ❌ |
| `POST /api/contacts/:id/send` | ✅ | ✅ | ❌ |
| `GET /api/contacts` | ✅ | ✅ | ✅ |
| `POST /api/workspaces/:id/members` | ✅ | ❌ | ❌ |
| `DELETE /api/users/:id` | ✅ | ❌ | ❌ |
| `POST /api/scheduler/tick` | ✅ | ❌ | ❌ |

： role  + curl  UI ， 200  403。

---

## 22. Job Queue / 

| Job  |  |  |
| --- | --- | --- |
| `email.send` | Approve pipeline / Send contact | worker  →  mailAgent →  contact.status |
| `email.batch_send` | Batch send |  email.send  |
| `email.sync_status` | Resend webhook /  | // |
| `scheduled_publish.tick` | scheduler |  |
| `discovery.*` | KOL discovery  |  KOL |
| `content.*` | Content Studio  | / |

：

-  pending job （ in-process ）
-  worker  instance （ max-instances=1 ）
-  job  retry / dead-letter，

---

## 23. （）

|  |  |
| --- | --- |
| **Resend** | `/api/webhooks/resend/events`  delivered/bounced/opened  → DB `email_events` ；webhook  |
| **Hunter.io** | API  UI ； |
| **Hunter Email-Finder** |  domain ， |
| **Gmail OAuth** | token  refresh |
| **GA4** |  →  →  |
| **Apify** |  job  /  |
| **Anthropic** |  LLM provider，429 / 5xx  OpenAI |
| **Cloud SQL** | （ 500  API） |

---

## 24.  / 

 API ，。

### 24.1 

```bash
#  A  campaign X  workspace_a
#  B  workspace_b
# B  GET /api/campaigns/<Xid>  404  403， 200
curl -H "Authorization: Bearer <B's token>" \
     -H "X-Workspace-Id: <workspace_b id>" \
     "$BASE/api/campaigns/<Xid>"
```

### 24.2 

-  SQL  `workspace_id = ?`（ `scoped()` helper）
-  join  join  workspace 
- INSERT  workspace_id
-  `'hakko-q1-all'`  fallback campaign

 [`docs/MULTITENANCY.md`](./MULTITENANCY.md) 。

### 24.3 

 workspace（ `WORKSPACE_SKIP_PREFIXES`）：

- `/api/auth/*`
- `/api/invitations/*`（）
- `/api/webhooks/*`
- OAuth callback

 workspace 。

---

## 25.  / 

|  |  |  |
| --- | --- | --- |
| API 5xx |  | `<ErrorCard>`  +  |
|  | DevTools  offline | toast  |
| LLM  provider  |  LLM key | UI ， |
|  |  | ，UI  |
| ErrorBoundary  |  throw |  fallback UI + Reload + Retry |

---

## 26.  (i18n)

|  |  |
| --- | --- |
|  EN/ZH | ； |
|  key |  `nav.conductor`  |
|  | `{{count}}`  |
|  | `EMAIL_EXISTS`、`REGISTRATION_DISABLED`  |
| RTL（） | ， |

---

## 27.  (a11y) 

DevTools → Lighthouse → Accessibility， ≥ 90。：

- [ ]  icon  hover  tooltip
- [ ]  form input  label（ aria-label）
- [ ] Tab 
- [ ] Modal 
- [ ] Modal ESC 
- [ ]  `role="alert"` 
- [ ]  WCAG AA（ + ）

---

## 28. 

-  < 3s（ + 4G）
-  < 500ms（lazy chunks ）
- API p95 < 1s（ LLM / discovery ）
- DevTools → Network →  < 50

---

## 29. （ deploy ）

```text
1.  wangharp@gmail.com
2.  /conductor， 1  preset goal， plan 
3.  /campaigns， campaign
4.  /pipeline， jobs，stage 
5.  /contacts，（ 429 ）
6.  /agents， content-text agent， LLM 
7.  /roi，、
8.  ZH  EN，
9.  workspace（），
10.  →  →  workspace
```

=；= hotfix。

---

## 30. （ sprint ）

### Sprint 1 

- [ ] **Discovery workspace **（commit `7c825d7`）—  discovery  workspace，
- [ ] **Outreach  LLM**（`44324f9`）— 5  LLM，
- [ ] **Pipeline approve  email.send **（`44324f9`）—  worker
- [ ] **Resend webhook  email_events**（`98a0d2d`）— prod webhook  DB 

### Sprint 2 

- [ ] **A/B winner UX**（`4619956`）— winner  + promote 
- [ ] **Hunter Email-Finder**（`4619956`）—  KOL 
- [ ] **pgvector **（`4619956`）— brand voice embedding 、
- [ ] ****（`98a0d2d`）— 
- [ ] **/metrics Prometheus**（`98a0d2d`）— `curl https://CreatorXes.com/metrics` 
- [ ] ** UX**（`98a0d2d`）—  500

---

## 31. （）

 [`docs/memory.md`](./memory.md) §6。/：

- Frontend （Sprint 2 C2  Vitest + Playwright）
- Sentry （Sprint 1 A1 ）
- OpenTelemetry （Sprint 1 A2 ）
- BullMQ  in-process queue（Sprint 1 A3 ）
- Redis （Sprint 1 A4 ）
- （，）
- Stripe （，）

---

## 32. 

-  sprint ****，
-  bug **** §30
- ** §29 **
-  →  [`docs/memory.md`](./memory.md) §6

---

**Last reviewed**: 2026-04-27（commit `4619956`，prod revision  `gcloud run services describe`）
**Next review**: Sprint 3 
