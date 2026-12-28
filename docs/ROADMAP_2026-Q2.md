<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# CreatorX Roadmap · 2026 Q2/Q3

**Last reviewed:** 2026-04-25
**HEAD:** `44324f9` (post-deploy revision `CreatorX-00049-w2x`, prod 100% traffic)
**Scope:** 6 （3  sprint）， v0.9 →  v2.0 ****。

>  [`ROADMAP.md`](./ROADMAP.md) ""。：
>
> - [`STATUS_AND_GAPS.md`](./STATUS_AND_GAPS.md) 
> - [`PLATFORM_AUDIT_2026-04.md`](./PLATFORM_AUDIT_2026-04.md)  DEFERRED 
> - [`KOL_FLOW_TEST_2026-04.md`](./KOL_FLOW_TEST_2026-04.md) （Sprint 1+2）
> - 2026-04-25 

---

## 0. TL;DR

****：234/234 、、KOL →→、Workspace 、LLM 。****。

** 6 **：

1. ** + **（ Cloud Run ）
2. ****（discovery → outreach →  →  →  → ）
3. ****（Phase D Ads 、Phase E Marketplace 、Plugin API spec）

****： / SOC 2 /  / Plugin  —  ROADMAP.md  Phase H ，。

---

## 1. （post-`44324f9`）

。； Sprint 。

###  ✅

- ****：4  discovery  + pipeline_jobs `workspace_id` ；`hakko-q1-all`  fallback  `defaultCampaignForWorkspace()`。
- ****：`POST /api/auth/register`  410；`/api/invitations/*` token ；AcceptInvitePage ；。
- **Pipeline / Contact **：approve  `email.send` jobQueue；worker  `pipeline_jobs.stage`。 UI 。
- **LLM **：`generateOutreachEmail`  `llm.complete()`，。5  await。
- ****：ErrorBoundary + ErrorCard ；3 （RoiDashboard / ContactModule / PipelinePage） + ；（5s → 60s）；429 。
- ****：Secret Manager （36  secret）、`migrate-env-to-secret.sh` 、deploy.sh  env。 revision **00049-w2x**。
- **Sidebar /  a11y **、**i18n EN/ZH 5 **。

###  ⚠️

- `PLATFORM_AUDIT_2026-04.md`  **M6 FormField （WCAG 2.1 Level A）**（2-3 ， Sprint 2 ）。
- `STATUS_AND_GAPS.md` §5  8/9/10 （pgvector wiring、Redis/BullMQ、OpenTelemetry、Plugin API spec、Marketplace ）。
- `KOL_FLOW_TEST_2026-04.md`  Hunter （Bug #10）—— ""， Hunter Email-Finder  API + ，。

---

## 2. 

 4 ，"v2.0 "。 3-5 。

###  A ·  + 

****： `job-queue` / `cache` / `rate-limit` ****。Cloud Run  `--max-instances`  1，、、。Plus， trace / Sentry， Bug 。

| ID |  |  |  |
| --- | --- | --- | --- |
| **A1** | ** Sentry  + **（ ErrorBoundary  console.error） |  Bug  | 0.5  |
| **A2** | **OpenTelemetry trace **（agent run +  +  API endpoint） |  LLM  +  | 1.5  |
| **A3** | **BullMQ + Redis  in-process job queue**（） |  | 2  |
| **A4** | **Redis  rate-limit + cache** |  +  | 1  |
| **A5** | **`/metrics` Prometheus **（、Resend 、agent ） |  Cloud Monitoring  | 0.5  |

****：~5.5 。： `--max-instances=10`。

###  B · 

****：""，。Pipeline → Contact ""。

| ID |  |  |
| --- | --- | --- |
| **B1** | ****：`POST /api/invitations`  Resend ，admin （） | 0.5  |
| **B2** | **A/B winner **： `ab-significance.js` ， UI  + "" | 1  |
| **B3** | **Conductor plan  SSE**：，（"" → " plan A/B"） | 1  |
| **B4** | **Hunter Email-Finder **： KOL " +  + （ `{username}.com`）"， Hunter `email-finder`；， | 1  |
| **B5** | **"" EMAIL_EXISTS **： AcceptInvitePage ，admin "" | 0.25  |

****：~3.75 。：admin ；KOL  +20%；Conductor "loading...10s"" AI "。

###  C ·  / 

****：234 （rebase  email_events migration ）。 0 、0 E2E。。

| ID |  |  |
| --- | --- | --- |
| **C1** | **Playwright **： →  →  campaign →  KOL →  →  →  status 。3  | 2  |
| **C2** | **（Vitest + React Testing Library）**： ErrorBoundary、ErrorCard、AcceptInvitePage、PipelinePage  | 1.5  |
| **C3** | **"discovery → pipeline → contact → send"**（mock LLM + mock Resend） | 1  |
| **C4** | **CI  Playwright + lighthouse-ci**（performance budget + a11y ） | 0.5  |
| **C5** | **M6  a11y **（PLATFORM_AUDIT_2026-04 deferred）： `<FormField>` ，Campaign / Studio / Settings  | 2  |

****：~7 。：" build  + "。

###  D · （ ROADMAP.md Phase D/E/H）

****： + KOL ， ROADMAP §3  D/E  Agent ""。

| ID |  |  |
| --- | --- | --- |
| **D1** | **Ads Agent  API**（ plan）： Meta Ads `POST /act_<id>/campaigns` + Google Ads SearchAds 360；""（ publish） | 5  |
| **D2** | **Creator Marketplace **： `creators_public`  +  100  KOL  seed ； `/marketplace` "" campaign | 2  |
| **D3** | **pgvector wiring**：`brand_voices.embedding` ； agent ""，content-text agent  | 1.5  |
| **D4** | **Plugin API spec v0**： markdown spec（）， hook 。， agents-v2 → agents-v3  | 1  |
| **D5** | **Token-based usage metering**： stats  `usdCents`， workspace  agent  + token ； token  | 1  |

****：~10.5 。

---

## 3. Sprint 

### Sprint 1 — Stabilize & Observe（2 ）

****： Sentry + OTEL + BullMQ；； a11y。

|  |  |
| --- | --- |
| 1 | A1 Sentry · A5 metrics · B1  · B5 EMAIL_EXISTS  · C1 Playwright 3  |
| 2 | A3 BullMQ · A4 Redis cache/rate-limit · A2 OpenTelemetry · C5 FormField （） |

**Sprint 1 **：

- Sentry  1  errors， Top-5  doc 
- Playwright  GitHub Actions  5 
- BullMQ + Redis  prod " 1000  + Cloud Run scale  3 "

### Sprint 2 — Close the Loop（2 ）

****：A/B winner  + Hunter Email-Finder + Conductor SSE；C5 ；Marketplace 。

|  |  |
| --- | --- |
| 3 | B2 A/B winner UI · B3 Conductor SSE · B4 Hunter Email-Finder · D3 pgvector wiring |
| 4 | C2  · C3  · D2 Creator Marketplace  |

****：→KOL→→A/B → 4  SSE ；Marketplace  100 。

### Sprint 3 — Ads & Metering（2 ）

****：Ads Agent （）+ Plugin API spec + token metering。

|  |  |
| --- | --- |
| 5 | D1 Meta Ads （Sandbox） · D5 token metering  · C4 CI  |
| 6 | D1 Google Ads · D4 Plugin API spec v0 ·  |

****： prod  1  Meta （ publish）、1  Google Ads ；usage metering  workspace ；Plugin spec 。

---

## 4. （）

，：

|  |  |
| --- | --- |
| ** /  domain** |  |
| **SOC 2 Type 2** | 9-12 ； demand 。 SOC 2 Type 1 self-attestation |
| **Creator  (creators.CreatorXes.com)** | ，， |
| **Stripe Connect / Escrow** | ， KOL  |
| **Plugin ** | Plugin spec ， Sprint 3  |
| ** LLM  benchmark UI** | `llm/index.js`  3 provider ， UI  |
| **CRM lite (HubSpot )** |  CRM；contacts  outreach loop |

---

## 5. 

|  |  |  |
| --- | --- | --- |
| BullMQ  | Redis  /  jobQueue API  | A3  1  dual-write （ + ） |
| Sentry/OTEL  cold start | Cloud Run  > 5s | ，Sentry init  lazy |
| Hunter Email-Finder  | 50  < 5 |  admin ； |
| Ads Agent  |  unexpected charge | D1  Sandbox + Test Account；prod  review 1  |
| Marketplace  |  KOL  |  (channel name + followers + URL)， email； |

---

## 6. v2.0 （DoD）

 v2.0 ：

1. ****：Cloud Run `--max-instances=10`  1  P0 
2. ****：Sentry / OTEL / Prometheus  + dashboard 
3. ****：234  +  5  Playwright + 20 ，CI 
4. ****： 100  +  A/B ，
5. ****：Ads Agent  Meta Sandbox ；Marketplace  500 
6. ****： roadmap、ROADMAP.md、STATUS_AND_GAPS.md ；admin 

 v2.0，。

---

## 7. ：

|  |  |
| --- | --- |
| [ROADMAP.md](./ROADMAP.md) | **** — 8 （A-H）、agent 、。 doc ""+ Q2  |
| [STATUS_AND_GAPS.md](./STATUS_AND_GAPS.md) | ****（2026-04-22）—  doc  §5 ；STATUS_AND_GAPS ， review  doc |
| [PLATFORM_AUDIT_2026-04.md](./PLATFORM_AUDIT_2026-04.md) | **UX/** —  doc  DEFERRED （M6/L5/X1/X2/X3） Sprint  |
| [KOL_FLOW_TEST_2026-04.md](./KOL_FLOW_TEST_2026-04.md) | **E2E ** —  commit `7c825d7` + `44324f9` ； Hunter  B4 |
| [MULTITENANCY.md](./MULTITENANCY.md) | **** —  doc ， agent  |
| [USER_GUIDE.md](./USER_GUIDE.md) | **** — Sprint 3  |

---

** review **：Sprint 1 （2 ）。 doc  +  Sprint 2/3 。
