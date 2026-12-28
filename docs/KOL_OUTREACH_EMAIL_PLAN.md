<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# KOL 

> 。， Contacts / Connections / Pipeline 。Conductor 。

---

## 、：，""""

。，：

|  |  |  |
|---|---|---|
| `client/src/pages/ContactModule.jsx` |  Write/Review/Send/Monitor 、、 | ****、、 KOL 、 CRUD |
| `client/src/pages/ConnectionsPage.jsx` |  OAuth (`server/publish/oauth.js`) | （Resend / SMTP / Gmail OAuth） |
| `client/src/pages/PipelinePage.jsx` |  scrape/write/review/send/monitor  | ""： /  /  |
| `client/src/pages/ConductorPage.jsx` |  | ****，""goal  |

---

## 、（、 `contacts` ）

""""，：

|  |  |  |  |
|---|---|---|---|
| **** | Contacts  `Bulk Send Email` |  KOL，， `contacts.email_body`  | `batch-send` → `email.batch_send` job → N × `email.send` |
| **** | Contacts  `Send Email` →  |  KOL  /  /  / ； |  `PUT /api/contacts/:id`， `POST /api/contacts/:id/send` |

：`contacts` " KOL "，`email_subject` / `email_body`  per-row ，""，。 subject/body，。

：
1.  →  `renderTemplate()` （ contact + campaign ）
2.  /  / 
3.  KOL  draft（`PUT /api/contacts/:id`）
4. """"（`POST /api/contacts/:id/send`）
5.  Tab 1 ，

---

## 、Gap （）

|  |  |  |
|---|---|---|
|  | **** (`server/index.js:1105`) |  `POST /campaigns/:id/contacts/batch-send` |
|  |  `server/index.js:836` |  |
|  +  |  4  (`server/email-templates.js:22`) |  `email_templates` + Contacts  |
| ：draft / sent / replied |  |  |
| ：delivered / opened / bounced / failed | ， tracking |  Resend webhook events +  |
|  |  `email_replies` + `server/index.js:1009` |  |
|  |  env  `RESEND_API_KEY` / `SMTP_*` |  `mailbox_accounts` + Connections UI |
|  | ， |  `job-queue` + Pipeline  |
|  /  |  env `EMAIL_FROM_NAME` |  `mailbox_accounts`  |

---

## 、（`server/migrations.js`）

```sql
-- 1.  contacts 
ALTER TABLE contacts ADD COLUMN delivered_at DATETIME;
ALTER TABLE contacts ADD COLUMN first_opened_at DATETIME;
ALTER TABLE contacts ADD COLUMN last_opened_at DATETIME;
ALTER TABLE contacts ADD COLUMN bounce_reason TEXT;
ALTER TABLE contacts ADD COLUMN send_error TEXT;
ALTER TABLE contacts ADD COLUMN send_attempts INTEGER DEFAULT 0;
ALTER TABLE contacts ADD COLUMN mailbox_account_id INTEGER;
-- contacts.status ：pending / delivered / opened / bounced / failed

-- 2. （ seed）
CREATE TABLE email_templates (
  id INTEGER PRIMARY KEY,
  workspace_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  language TEXT,             -- en / zh
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  variables JSON,            -- 
  created_by INTEGER,
  created_at DATETIME,
  updated_at DATETIME
);

-- 3. 
CREATE TABLE mailbox_accounts (
  id INTEGER PRIMARY KEY,
  workspace_id INTEGER NOT NULL,
  provider TEXT NOT NULL,        -- 'resend' | 'smtp' | 'gmail_oauth'
  from_email TEXT NOT NULL,
  from_name TEXT,
  signature_html TEXT,
  credentials_encrypted TEXT,    -- OAuth token / SMTP pwd
  status TEXT,                   -- active / revoked / error
  is_default INTEGER DEFAULT 0,
  created_by INTEGER,
  created_at DATETIME
);

-- 4. （Resend webhook）
CREATE TABLE email_events (
  id INTEGER PRIMARY KEY,
  contact_id INTEGER,
  resend_email_id TEXT,
  event_type TEXT,               -- delivered / opened / clicked / bounced / complained / failed
  payload JSON,
  occurred_at DATETIME
);
```

`email_replies`  `pipeline_jobs` 。

---

## 、API  / （`server/index.js`）

|  |  |  |
|---|---|---|
| POST | `/api/campaigns/:id/contacts/batch-send` | ， `job_id` |
| POST | `/api/contacts/:id/send` | **** +  `contacts.status=pending` |
| POST | `/api/contacts/:id/retry` |  |
| GET | `/api/contacts/:id/thread` | ，** email_events ** |
| CRUD | `/api/email-templates` |  |
| POST / GET | `/api/mailboxes` |  |
| GET | `/api/mailboxes/oauth/:provider/start` | Gmail OAuth（） |
| POST | `/api/webhooks/resend/events` |  delivered / opened / bounced ， `email_events` +  contacts  |

---

## 、`job-queue` （`server/job-queue.js`）

：

- `email.send` — ， 3 
- `email.batch_send` —  N  `email.send` 
- `email.sync_status` —  24h  delivered （， webhook）

Pipeline  `category in ('email.send','email.batch_send','email.sync_status')`， `StageProgress`。

---

## 、

### ContactModule（）

-  `Bulk Send Email` （ N  KOL ）
-  `Send Email`  → ****（ `ContactThreadDrawer.jsx`）
  - Tab 1：（ `getContactThread` +  events ）
  - Tab 2：（ +  +  + /）
- ：`Email Status`（9  badge）/ `Last Opened` / `Last Reply`
- ： `Manage Templates` ，

### ConnectionsPage

-  "Mailbox"，：Resend / SMTP / Gmail (OAuth)
-  `initOAuth()` popup 

### PipelinePage

-  tab / stat  chip：`Email Send` / `Email Tracking` / `Email Retry`
-  `POST /contacts/:id/retry`

---

## 、i18n

（ batch 1-5  zh / en ）：

- `contacts.*` — 、、（ `client/src/i18n.jsx:624`）
- `connections.*` — （`client/src/i18n.jsx:392`）
- `pipeline.*` — （`client/src/i18n.jsx:792`）

---

## 、 / 

### （）

1.  + （contacts 、email_templates、mailbox_accounts、email_events）
2. `job-queue`  `email.send`， API
3. Resend events webhook + 
4. Contacts  UI + 
5.  CRUD
6. Connections （Resend / SMTP ）
7. Pipeline  + 

### 

- Gmail / Outlook OAuth （`mailbox_accounts.provider=gmail_oauth`）
- Conductor goal ："send first-round outreach to approved KOLs in current campaign"
-  / A/B / ROI 

---

## 、

1. **Resend  vs ** —  `server/email.js:19`  env ； `mailbox_accounts`  `contacts.mailbox_account_id` ，（ env）。
2. ** → ** — `server/index.js:836` ，。 / SSE ，""。
3. **Open tracking  Resend pixel** —  SMTP  opens，UI ""。
4. **Webhook ** —  `server/index.js:940`  Resend inbound webhook ； events webhook 。

---

## 、

 ** + `job-queue` ** ， UI 。

---

## 、（2A ）

### （Phase 2A）

|  |  |
|---|---|
|  UI +  | `ContactThreadDrawer`  `datetime-local` + Schedule / Cancel  |
|  | `server/scheduler.js`  `email.send`，// |
| Scheduled tab | `ContactModule`  tab +  🕒  |
| Conductor  | `ConductorPage` ， campaign  |

###  B 

|  |  |
|---|---|
| **ROI ** | `server/roi-dashboard.js`  sent → delivered → opened → replied → signed → content → paid；`delivery_rate` / `open_rate` / `bounce_rate` ；`RoiDashboard`  + 6  |
| **A/B ** |  `2026-04-23-ab-template-variants`  `email_templates.variant_of/variant_label`、`contacts.template_id/variant_id`；`/api/email-templates/:id/variants` CRUD + `/pick-variant`  + `/stats`  sent/opened/reply ；`TemplateManagerDrawer`  + ；`ContactThreadDrawer`  `pick-variant`  |
| **Gmail OAuth ** |  `server/mailbox-oauth-gmail.js`（authorization code + refresh flow）； `/api/mailboxes/oauth/gmail/init` + `/callback` + `/status`；`server/email.js`  `provider='gmail_oauth'`  Gmail API (`users.messages.send` with RFC822 base64url)；`email-jobs.js`  token ；`ConnectionsPage`  Connect Gmail  |

### Gmail OAuth （）

， Gmail，：

1. **Google Cloud Console** — （）
2. ** Gmail API**：Console → APIs & Services → Library →  "Gmail API" → Enable
3. **OAuth **（Consent Screen）
   - User Type: External（ Google ）
   - App name / support email / developer email 
   - Scopes： `.../auth/gmail.send`、`openid`、`email`、`profile`
   - Test users： Google ； Production  Google （2–5 ， `gmail.send`  restricted scope  security assessment）
4. **OAuth Client ID**
   - Type: Web application
   - Authorized redirect URI: `{OAUTH_CALLBACK_BASE}/api/mailboxes/oauth/gmail/callback`
     - ：`http://localhost:8080/api/mailboxes/oauth/gmail/callback`
     - ： `OAUTH_CALLBACK_BASE` env 
5. ** env **：
   ```
   GMAIL_OAUTH_CLIENT_ID=...
   GMAIL_OAUTH_CLIENT_SECRET=...
   OAUTH_CALLBACK_BASE=https://your-domain  (， http://localhost:8080)
   ```
6. ****：Connections  → Mailboxes  `✉️ Connect Gmail` （ `Gmail (setup required)`）→  Google  →  `mailbox_accounts.provider='gmail_oauth'`

###  C （）

|  |  |
|---|---|
| **** | `/batch-send`  `template_id` ： KOL  + ，。UI  Contacts  BulkSendModal |
| **** |  `scheduler.js`  `mailAgent.sendEmail`， `email.send` with `kind='followup'`。//。`email-jobs.js`  `email.send`  `subjectOverride`/`bodyOverride`/`kind` |
| **** | `FOLLOW_UP_INTERVALS_DAYS="4,10"` env （legacy `MAX_FOLLOW_UPS` + `FOLLOW_UP_AFTER_DAYS` ）。scheduler  `follow_up_count`  step |
| **** | `/contacts/:id/thread`  `contact.variant_info`； Thread  `🧪 Sent using template "X" · variant "Y"` |
| **Pipeline Email Tasks  Scheduled** | "Scheduled sends" + Scheduled stat  |
| **per-contact ** |  Compose Tab  `Send from` ；SMTP "" |
| **A/B ** |  `email_templates.winner_variant_id`；`/stats`  two-proportion z-test（min sample 30, p < 0.05）， `suggested_winner`；`/promote-winner`  `pick-variant` 100%  |
| **Email events ** | `getCampaignRoi`  `email_timeline`（ 30 ）；ROI  Recharts LineChart  sent/delivered/opened/replied/failed |
| ** sync_status** | `POST /email-queue/sync-status`；Pipeline › Email Tasks "🧹 Sweep stuck sends" |
| **** |  `server/secrets.js` (AES-256-GCM)；env `MAILBOX_ENCRYPTION_KEY` 32  base64； `aead:v1:...` ，；dev  env  hostname （） |
| **Gmail ** | `mailAgent.verifyConnection()`  `gmail_oauth`  refresh + profile ping， `refreshedCreds`  |
| **Gmail DNS ** | `GET /api/mailboxes/:id/dns-check`  SPF/DKIM/DMARC ；Connections  DNS check  + Modal |
| ** bug** | `/contacts/:id/workflow` PATCH  push；Resend inbound webhook  `email_replies` insert  `workspace_id` |

### （）

```
# 
RESEND_API_KEY=re_xxx                    #  SMTP_HOST/SMTP_USER/SMTP_PASS
RESEND_FROM_EMAIL=contact@yourdomain
RESEND_REPLY_TO=reply@yourdomain
RESEND_WEBHOOK_SECRET=whsec_...

#  A
SCHEDULER_TICK_MS=300000
FOLLOW_UP_AFTER_DAYS=4       # legacy (deprecated — use intervals)
MAX_FOLLOW_UPS=1             # legacy (deprecated — use intervals)
FOLLOW_UP_INTERVALS_DAYS=4,10,18   # multi-step

#  B/C
GMAIL_OAUTH_CLIENT_ID=...
GMAIL_OAUTH_CLIENT_SECRET=...
OAUTH_CALLBACK_BASE=http://localhost:8080
MAILBOX_ENCRYPTION_KEY=<base64 32 bytes>   # openssl rand -base64 32
```

###  D （/）

|  |  |
|---|---|
| ** 36 ** | `server/__tests__/secrets.test.js` (9) / `scheduler.test.js` (5) / `email-jobs.test.js` (8) / `roi-dashboard.test.js` (6) / `ab-significance.test.js` (8)。 E2E  |
| **Workspace  RPM ** | `EMAIL_SEND_WORKSPACE_RPM=120` ；//。 > RPM  429  |
| **Hard-bounce ** |  `kols.email_blocked_at`；Resend events webhook  `bounce`  `HARD_BOUNCE_BLOCK_THRESHOLD=2`  `complained` ；send handler  `status='failed'` ；UI  🚫 badge + Unblock ；`POST /api/kols/:id/unblock-email`  |
| ** CLI** | `server/scripts/rotate-mailbox-key.js`（`npm run rotate-mailbox-key`）： →  key  →  key ， `--dry-run`，legacy ； |
| **A/B ** | `server/ab-significance.js` — two-proportion z-test +  normalCdf (A-S 26.2.17)。、、 |

### （）

```
# 
RESEND_API_KEY=re_xxx
RESEND_FROM_EMAIL / RESEND_REPLY_TO / RESEND_WEBHOOK_SECRET
SMTP_HOST / SMTP_USER / SMTP_PASS                  # 

#  A —  / 
SCHEDULER_TICK_MS=300000
FOLLOW_UP_INTERVALS_DAYS=4,10,18                   # （）
FOLLOW_UP_AFTER_DAYS / MAX_FOLLOW_UPS              # legacy 

#  B — Gmail OAuth
GMAIL_OAUTH_CLIENT_ID / GMAIL_OAUTH_CLIENT_SECRET
OAUTH_CALLBACK_BASE=http://localhost:8080

#  C —  / 
MAILBOX_ENCRYPTION_KEY=<base64 32 bytes>           # openssl rand -base64 32
EMAIL_SEND_WORKSPACE_RPM=120
HARD_BOUNCE_BLOCK_THRESHOLD=2
SENDER_NAME / PRODUCT_NAME                         # 
```

### （）
- **Gmail/Resend ** — ，
- ** E2E** — Playwright/Cypress  Contacts → drawer → 
- **`/scheduler/tick` RBAC ** —  `system.manage`， workspace admin
- ** CLI ** — ；
- **UI ** — →CSS class； docs (README / STATUS_AND_GAPS / USER_GUIDE) 

