<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# KOL  →  （2026-04-25）

 SQLite  ** →  →  → ** ，**，、、**。

---

## ✅ 

|  |  |  |
| --- | --- | --- |
| YouTube  | ✅ | `POST /api/discovery/start` → `searchYouTubeChannels` → YouTube Data API v3。 "AI gaming"，min_subscribers=10000， "A.I.Games" （1.34M ）。relevance_score=70。 |
| Pipeline scrape → write → review | ✅ | `POST /api/discovery/jobs/:id/process` ， pipeline_job， scrape/write/review ，~20s  `stage=review`。Email subject/body （）。 |
| Contact  | ✅ | `POST /api/campaigns/:id/contacts/batch-generate`  workspace  KOL  + 。 |
|  | ✅ | `POST /api/contacts/:id/send` → `jobQueue.push('email.send')` → worker  Resend →  `contacts.send_error` → `status: pending → failed` 。 |

---

## 🔴  Bug（ tenant ）

### Bug #1 `/api/discovery/start`  workspace 

- ****： `discovery_jobs.workspace_id = NULL`， `workspaceContext` 。
- ****：[server/index.js:4742-4785](server/index.js#L4742) —— `INSERT INTO discovery_jobs (...)`  `workspace_id` 。
- ****：； workspace。

### Bug #2 `GET /api/discovery/jobs`  tenant 

- ****：[server/index.js:4788-4797](server/index.js#L4788) —— `SELECT * FROM discovery_jobs ORDER BY created_at DESC`，** WHERE **。
- ****：A  B workspace （、）。****。

### Bug #3 `GET /api/discovery/jobs/:id` 

- ****： ID  job （ discovered channel ）。
- ****：，。

### Bug #4 `POST /api/discovery/jobs/:id/process` 

- ****：[server/index.js:4814-4855](server/index.js#L4814) ——  job  workspace 。
- ****：**A  B workspace  + **。

### Bug #5 Pipeline jobs  workspace_id

- ****：`discovery → process`  pipeline_jobs  `workspace_id=NULL`，`campaign_id='hakko-q1-all'`（ campaign）。
- ****：[server/index.js:4831](server/index.js#L4831) INSERT  workspace_id；campaign_id 。
- ****：`POST /api/pipeline/jobs/:id/approve`（[4457](server/index.js#L4457)） `WHERE id=? AND workspace_id=?` ， 404。** pipeline job  —— "" pitch **。

****： `/api/discovery/*`  `workspaceContext`  +  SQL  `workspace_id`  + INSERT  `req.workspace.id`。 2 。

---

## 🟠 （）

### Bug #6 Discovery 

- ****：[server/index.js:4761](server/index.js#L4761) —— `result.success=false`  `UPDATE ... status='error'`， log、。
- ****： `error`，（ `status=error, completed_at=<>`）。 `YOUTUBE_API_KEY not configured`，。
- ****：
  1. `discovery_jobs`  `error_message TEXT` 。
  2.  `UPDATE ... error_message=?`， `logger.warn('[discovery]', ...)`.
  3.  DiscoveryPage  error_message。

### Bug #7 Pipeline approve  sendEmail 

- ****：[server/index.js:4481-4486](server/index.js#L4481) ——  `mailAgent.sendEmail({ workspaceId: req.workspace.id })`。
- ****： rebase  `sendEmail`  `mailboxAccount` row（[server/email.js ](server/email.js)）， `workspaceId` ****。
- ****：** env  Resend **， workspace  mailbox_accounts。 " workspace  Resend" ，。
- ****： approve  jobQueue（ `/contacts/:id/send`）， `email.send` worker  mailbox 。 approve 。

### Bug #8 Pipeline approve  sendEmail

- ****：[server/index.js:4481](server/index.js#L4481) ——  HTTP handler  `await sendEmail(...)`，。
- ****：Resend / HTTP ；； `review`  ad-hoc。
- ****： Bug #7 ， `jobQueue.push('email.send', ...)`，pipeline_job  `review → queued → sent/failed`。

### Bug #9 batchGenerateEmails ， LLM

- ****：[server/index.js:~830](server/index.js) ——  `Hi ${name}\n\nI hope this message finds you well! I've been following your content on ${platform}...` ， Anthropic/OpenAI。
- ****： "AI "， AI。 LLM ， 100  KOL  boilerplate。**，**。
- ****：
  - (a) ，（"" "AI "）
  - (b)  Anthropic，（ ~$0.01，）
-  (b)， [templates + A/B ](server/ab-significance.js) 。

### Bug #10 Scrape 

- ****：Pipeline scrape  YouTube channel description  email。 KOL  `email_to=""`，approve  400  `No email address available`。
- ****：`HUNTER_API_KEY` 、[server/email-finder.js](server/email-finder.js)（） Hunter API ， scrape 。
- ****：scrape  email ， Hunter `domain-search`  `email-finder` API。

---

## 🟡  / 

### Issue #11 

****， "outreach"：

| Flow |  |  |  | UI  |
| --- | --- | --- | --- | --- |
| **A. Pipeline** | Discovery  /  URL | `pipeline_jobs` | approve  sendEmail | PipelinePage |
| **B. Contacts** | KOL  campaign → batch-generate | `contacts` | `/contacts/:id/send` → jobQueue | ContactModule |

****：

- Pipeline  scrape  KOL  `contacts`。 A， B， email  A  B。
- `email_replies`、`email_events`、 B ，A ****。
-  UI（PipelinePage  "Email Tasks" tab  ContactModule  "Contacts" tab），。

****：

- ：discovery-process  pipeline_job  write ， INSERT INTO contacts（ pipeline_job_id）。
- ： pipeline_jobs  send ， contacts + jobQueue。Pipeline ""。

### Issue #12 `hakko-q1-all`  campaign 

- `/api/discovery/start`、`/api/discovery/jobs/:id/process`、 `seedDemoData()` ——  `'hakko-q1-all'`  fallback campaign ID。
- ****： workspace  campaign，discovery  `campaign_id`  demo campaign 。
- ****：fallback " workspace  active campaign"。

---

## 📋 

### Sprint 1（ & ，）—  1 

1. ** `/api/discovery/*`  workspace **（Bug #1-5）——  `workspaceContext`  + SQL WHERE + INSERT workspace_id。 `hakko-q1-all` （Issue #12）。
2. **Pipeline approve **（Bug #7+#8）——  `/contacts/:id/send`  `email.send` job handler。
3. **Discovery **（Bug #6）——  `error_message`  + UI 。

### Sprint 2（ & ）—  2-3 

1. **Discovery-to-contact **（Issue #11）—— write  INSERT INTO contacts。
2. ** LLM **（Bug #9）——  Anthropic， fallback。
3. **Scrape  Hunter **（Bug #10）。

---

## ：

 SQLite （ prod）：

```
mv .env .env.prod-backup
#  YOUTUBE_API_KEY / ANTHROPIC_API_KEY / RESEND_API_KEY / HUNTER_API_KEY  .env
preview_start CreatorX   #  server（SQLite fallback）
preview_start CreatorX-client
```

 + ：

```
POST /api/auth/login { email, password }
POST /api/discovery/start { keywords, min_subscribers, max_results }
GET  /api/discovery/jobs/:id           #  complete
POST /api/discovery/jobs/:id/process   #  pipeline_jobs
```

 + ：

```
POST /api/campaigns/:cid/contacts/batch-generate { cooperation_type }
POST /api/contacts/:cid/send           # 
#  contacts.status / send_error 
```

：

```
rm .env && mv .env.prod-backup .env
```

****：2026-04-25
****：HEAD `2728811`
****：~15 min 
