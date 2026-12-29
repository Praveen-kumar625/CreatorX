<!-- Author: Praveen Kumar Jayswal -->

<div align="center">

# CreatorX

### *The ledger for creator deals.*

**Discover the creator. Record the deal. Follow the money — in rupees.**

<br/>

<a href="https://creatorx-m1zk.onrender.com/"><img src="https://img.shields.io/badge/OPEN%20THE%20LEDGER-Live%20Application-161B0D?style=for-the-badge&labelColor=D8F651&color=161B0D" alt="Open CreatorX live"/></a>
<a href="https://github.com/Praveen-kumar625/CreatorX"><img src="https://img.shields.io/badge/SOURCE-GitHub-F6F1DE?style=for-the-badge&logo=github&logoColor=161B0D&labelColor=161B0D" alt="CreatorX source on GitHub"/></a>

<br/>

<img src="https://img.shields.io/badge/BYOK-9%20AI%20providers-161B0D?style=flat-square&labelColor=EEF7C8" alt="Bring your own key, nine AI providers"/>
<img src="https://img.shields.io/badge/ANALYTICS-%E2%82%B9%20Indian%20Rupees-161B0D?style=flat-square&labelColor=EEF7C8" alt="Analytics in Indian Rupees"/>
<img src="https://img.shields.io/badge/TESTS-766%20server%20%C2%B7%2088%20client-161B0D?style=flat-square&labelColor=EEF7C8" alt="766 server and 88 client tests passing"/>
<img src="https://img.shields.io/badge/RESPONSIVE-320px%20%E2%86%92%201920px-161B0D?style=flat-square&labelColor=EEF7C8" alt="Responsive from 320 to 1920 pixels"/>

<br/><br/>

<sub>CREATOR DISCOVERY &nbsp;·&nbsp; CAMPAIGNS &nbsp;·&nbsp; PIPELINE &nbsp;·&nbsp; OUTREACH &nbsp;·&nbsp; ANALYTICS IN ₹</sub>

<br/><br/>

**A CreatorX ledger by**

## Praveen Kumar Jayswal

<sub>AUTHOR · DESIGNER · BUILDER &nbsp;—&nbsp; PKJ</sub>

<br/>

[Why](#why) · [Contents](#contents) · [Your key](#your-key) · [Rupees](#rupees) ·
[Design](#design) · [Architecture](#architecture) · [Run it](#run-it) ·
[Verification](#verification) · [Security](#security)

</div>

---

![CreatorX landing — cream ledger paper, ink borders, chartreuse highlights](assets/readme/landing.png)

<p align="center"><sub><i>Plate I — The landing page. Cream ruled paper, deep ink, one chartreuse counter-accent.</i></sub></p>

> *Not another purple dashboard. CreatorX is set like a printed ledger — cream
> paper, deep ink, one chartreuse counter-accent — because a deal book should
> look kept, not generated.*

<table>
<tr>
<td width="25%" align="center"><b>13</b><br/><sub>chapters in the book</sub></td>
<td width="25%" align="center"><b>9</b><br/><sub>AI providers, your key</sub></td>
<td width="25%" align="center"><b>₹</b><br/><sub>every figure, Indian</sub></td>
<td width="25%" align="center"><b>0</b><br/><sub>horizontal overflow, 320→1920px</sub></td>
</tr>
</table>

<a id="why"></a>

## § 01 — Why this book exists

Creator marketing is scattered across spreadsheets, inboxes and memory. CreatorX
keeps it in one bound volume: who the creators are, which campaigns they belong
to, where every negotiation stands, what was spent, and what it returned —
**counted in Indian Rupees, the way the money actually moves.**

It is self-hostable, workspace-based, and honest about its integrations: an
unconfigured service says so. Nothing here pretends.

<a id="contents"></a>

## § 02 — The contents of the ledger

| Folio | Chapter | What is kept there |
|:---:|---|---|
| 01 | **Discovery** | Find creators across platforms and bring them into the book |
| 02 | **KOL Database** | Creator records — platform, niche, followers, engagement, rates |
| 03 | **Campaigns** | Budgets in ₹, deliverables, pacing, campaign detail |
| 04 | **Pipeline** | Every deal by stage — discovered → contacted → negotiating → confirmed → live → completed |
| 05 | **Marketplace** | Creator listings ready to be booked into campaigns |
| 06 | **Conductor & Agents** | AI-assisted campaign operations, run on *your* provider key |
| 07 | **Content Studio** | Drafts and creative work for campaigns |
| 08 | **Calendar** | Campaign dates and deliverable schedule |
| 09 | **Community Inbox** | Creator communication in one place |
| 10 | **Connections** | Integrations and your own AI provider key |
| 11 | **Ads & Translate** | Ad planning in ₹ and multilingual outreach |
| 12 | **Analytics & ROI** | Spend, cost per result and effective CPM — **all in ₹** |
| 13 | **Reviews & Users** | Approvals, workspace members and roles |

![CreatorX pipeline — deals kept by stage](assets/readme/pipeline.png)

<p align="center"><sub><i>Plate II — The pipeline. Every deal entered under its stage, nothing left to memory.</i></sub></p>

<a id="your-key"></a>

## § 03 — Your key, your intelligence

CreatorX does not hold your AI account hostage. Like a good ledger, it records
what *you* bring to it.

**Bring your own key (BYOK)** — configured in **Connections → Your AI provider
key**. Nine providers, one honest form:

<div align="center">

**Anthropic Claude** &nbsp;·&nbsp; **OpenAI** &nbsp;·&nbsp; **Google Gemini**<br/>
**OpenRouter** &nbsp;·&nbsp; **Groq** &nbsp;·&nbsp; **DeepSeek**<br/>
**Ollama Cloud** &nbsp;·&nbsp; **Azure OpenAI** &nbsp;·&nbsp; **Custom OpenAI-compatible**

</div>

| The promise | How it is kept |
|---|---|
| Your key stays yours | It lives **only in your browser** and travels with each AI request |
| The server keeps nothing | It **never stores, logs or returns** the key; provider errors are scrubbed of key-like tokens |
| Endpoints are guarded | Custom and Azure URLs: public HTTPS only, private and metadata addresses blocked |
| You stay in control | **Test connection**, **Save in this browser**, **Remove key** — three honest buttons |
| Fallback exists | Server environment keys remain a fallback; your own key always wins |

> Seeing *“LLM provider not configured”*? That is the book being honest.
> Open **Connections**, add your own provider key, test it, and the agents
> run on your account — billed by your provider, never by this server.

<a id="rupees"></a>

## § 04 — Counted in rupees

Every number a campaign manager reads is Indian:

| Figure | How CreatorX writes it |
|---|---|
| A budget | **₹1,23,456** — lakh/crore grouping, never western thousands |
| A compact total | **₹1.23L · ₹1.23Cr** — for charts and cards |
| Spend, payments, CPM, ROI | Entered and shown in **₹** |
| AI usage | Providers bill in USD cents; shown as a labelled, indicative ₹ conversion (rate adjustable via `VITE_USD_INR_RATE`) — never hidden |

![CreatorX campaigns — budgets and pacing in rupees](assets/readme/campaigns.png)

<p align="center"><sub><i>Plate III — Campaigns. Budgets and pacing entered the way the money moves.</i></sub></p>

<a id="design"></a>

## § 05 — The design system, in ink

A rare combination, kept with discipline — roughly **70% tinted cream paper,
20% deep ink, 10% chartreuse**, apricot only as a whisper. The palette was
chosen against the generic: no purple gradients, no glass, no glow.

| Swatch | Token | Value | Duty |
|:---:|---|---|---|
| ![Paper](https://placehold.co/28x18/F6F1DE/F6F1DE.png) | Paper | `#F6F1DE` | The page itself |
| ![Ink](https://placehold.co/28x18/161B0D/161B0D.png) | Ink | `#161B0D` | Text, borders, the spine |
| ![Chartreuse](https://placehold.co/28x18/D8F651/D8F651.png) | Chartreuse | `#D8F651` | The single bright counter-accent |
| ![Pale tint](https://placehold.co/28x18/EEF7C8/EEF7C8.png) | Pale tint | `#EEF7C8` | Selected states, quiet panels |
| ![Apricot](https://placehold.co/28x18/F6B17A/F6B17A.png) | Apricot | `#F6B17A` | A whisper, never a shout |

Serif editorial headlines. Mono ledger labels. Ruled lines. Hard offset
shadows. Lucide icons only — no emoji doing an icon's job. Touch targets of
44px, visible focus, reduced-motion respected, and no horizontal overflow
from **320px to 1920px**, verified across 28 routes and 12 viewports.

The author's name is part of the binding: a rotating PKJ seal, a numbered
author plate, a double marquee, a side-rail signature, and a colophon —
*set in ink, chartreuse & conviction.*

<table>
<tr>
<td width="62%" valign="top">

### First launch

On a fresh deployment the sign-in page offers
**Create the first admin account**. That account becomes
the platform administrator; registration is then
invite-only unless `ALLOW_PUBLIC_REGISTRATION=true`.

Hash routes throughout — `/#/campaigns`, `/#/pipeline`,
`/#/analytics`, `/#/connections` — and plain paths are
rewritten to match.

</td>
<td width="38%" valign="top">

![CreatorX sign-in on mobile](assets/readme/login-mobile.png)

<p align="center"><sub><i>Plate IV — Sign-in, kept small.</i></sub></p>

</td>
</tr>
</table>

<a id="architecture"></a>

## § 06 — How the book is bound

```mermaid
flowchart LR
    A[React + Vite client<br/>HashRouter · Lucide] -->|session cookie + CSRF| B[Express API]
    B --> C[(SQLite / PostgreSQL)]
    B --> D[Your AI provider<br/>BYOK, per-request]
    B --> E[Optional integrations<br/>YouTube · Hunter · Apify<br/>Gmail · Resend]
    B -.-> F[BullMQ + Redis<br/>optional jobs]
    classDef ledger fill:#F6F1DE,stroke:#161B0D,color:#161B0D,stroke-width:2px
    classDef accent fill:#D8F651,stroke:#161B0D,color:#161B0D,stroke-width:2px
    class A,C,E,F ledger
    class B,D accent
```

| Layer | Kept with |
|---|---|
| Interface | React · Vite · route-level code splitting |
| Server | Node.js · Express |
| Data | SQLite for local keeping · PostgreSQL for shared deployments |
| Sessions | HttpOnly cookie + CSRF double-submit; bearer for API clients |
| Jobs | BullMQ + Redis, optional |
| Tests | Node test runner · Vitest · Playwright |
| Shipping | Docker · Render |

<a id="run-it"></a>

## § 07 — Open your own copy

**You will need:** Node.js 20 (the Docker image's version) and npm. Nothing
else is compulsory — every integration is optional and says so when absent.

```bash
git clone https://github.com/Praveen-kumar625/CreatorX.git
cd CreatorX
npm ci
cd client && npm ci && npm run build && cd ..
npm start
```

Then open the printed local address and create the first admin account.
Optional demo data: `npm run seed`.

Or with Docker:

```bash
cp .env.example .env   # replace every placeholder; set a unique POSTGRES_PASSWORD
docker compose up --build
```

Configuration is read from environment variables; `.env.example` is the
complete reference. The entries that matter most:

| Variable | Why it matters |
|---|---|
| `DATABASE_URL` | PostgreSQL for shared deployments; omit for local SQLite |
| `MAILBOX_ENCRYPTION_KEY` | Required in production; encrypts mailbox credentials |
| `ALLOW_PUBLIC_REGISTRATION` | `true` opens sign-up; otherwise invite-only after first admin |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` | Optional server fallback — users' own BYOK keys win |
| `SCRAPING_ENABLED` | Opt-in only; review provider terms before enabling |
| `REDIS_URL` | Enables BullMQ background jobs |

Never commit a real `.env`. Keep database ports private, and mount persistent
storage for SQLite — container-local data is lost on recreate, and with it
the admin account.

<a id="verification"></a>

## § 08 — Verification, entered plainly

| Check | Standing |
|---|---|
| Server tests | **766 / 766** passing |
| Client tests | **88 / 88** passing |
| Production build | Passing |
| Responsive sweep | 28 routes × 12 viewports, **zero horizontal overflow** |
| Accessibility basics | Named controls, focus visible, reduced-motion honoured |

A build that merely starts proves nothing. These figures are from the test
suites and browser sweeps run against this codebase — re-run them before any
release you call production-ready:

```bash
npm test                 # server
cd client && npm test    # client
npm run build            # production build
```

<a id="security"></a>

## § 09 — Security notes

- HTTPS, `HttpOnly`/`Secure`/`SameSite` session cookies, CSRF protection.
- OAuth and mailbox credentials encrypted at rest; legacy plaintext is
  migrated to encrypted form at boot.
- BYOK keys are browser-held and per-request only — never stored or logged.
- Scraping is opt-in (`SCRAPING_ENABLED=true`) — review provider terms and
  privacy obligations before enabling any creator-data collection.
- See [`SECURITY.md`](SECURITY.md) for the reporting policy.

---

<div align="center">

`§ · § · §`

### CreatorX

*The ledger for creator deals.*

<br/>

**Written, designed and built by**

# Praveen Kumar Jayswal

<sub>PKJ · AUTHOR OF THIS LEDGER</sub>

<br/><br/>

[Live application](https://creatorx-m1zk.onrender.com/) ·
[Source](https://github.com/Praveen-kumar625/CreatorX) ·
[Licence](LICENSE)

<br/>

<sub>SET IN INK, CHARTREUSE & CONVICTION — SIGNED, PRAVEEN KUMAR JAYSWAL</sub>

</div>
