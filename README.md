<!-- Author: Praveen Kumar Jayswal -->

<div align="center">

`EST. MMXXVI · ISSUE Nº 001 · THE CREATOR LEDGER`

# CreatorX

### *The ledger for creator deals.*

**Discover the creator. Record the deal. Follow the money — in rupees.**

<br/>

<a href="https://creatorx-m1zk.onrender.com/"><img src="https://img.shields.io/badge/OPEN%20THE%20LEDGER-Live%20Application-161B0D?style=for-the-badge&labelColor=D8F651&color=161B0D" alt="Open CreatorX live"/></a>
<a href="https://github.com/Praveen-kumar625/CreatorX"><img src="https://img.shields.io/badge/SOURCE-GitHub-F6F1DE?style=for-the-badge&logo=github&logoColor=161B0D&labelColor=161B0D" alt="CreatorX source"/></a>

<br/><br/>

<sub>CREATOR DISCOVERY &nbsp;·&nbsp; CAMPAIGNS &nbsp;·&nbsp; PIPELINE &nbsp;·&nbsp; OUTREACH &nbsp;·&nbsp; ANALYTICS IN ₹</sub>

<br/><br/>

**A CreatorX ledger by**

## Praveen Kumar Jayswal

<sub>AUTHOR · DESIGNER · BUILDER &nbsp;—&nbsp; PKJ</sub>

</div>

---

![CreatorX landing — cream ledger paper, ink borders, chartreuse highlights](assets/readme/landing.png)

> *Not another purple dashboard. CreatorX is set like a printed ledger — cream paper,
> deep ink, one chartreuse counter-accent — because a deal book should look kept,
> not generated.*

---

## § 01 — Why this book exists

Creator marketing is scattered across spreadsheets, inboxes and memory. CreatorX
keeps it in one bound volume: who the creators are, which campaigns they belong
to, where every negotiation stands, what was spent, and what it returned —
**counted in Indian Rupees, the way the money actually moves.**

It is self-hostable, workspace-based, and honest about its integrations: an
unconfigured service says so. Nothing here pretends.

## § 02 — The contents of the ledger

| Folio | Chapter | What is kept there |
|---|---|---|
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

## § 03 — Your key, your intelligence

CreatorX does not hold your AI account hostage. Like a good ledger, it records
what *you* bring to it.

**Bring your own key (BYOK)** — configured in **Connections → Your AI provider key**:

| Provider | Provider | Provider |
|---|---|---|
| Anthropic Claude | OpenAI | Google Gemini |
| OpenRouter | Groq | DeepSeek |
| Ollama Cloud | Azure OpenAI | Custom OpenAI-compatible |

- The key lives **only in your browser** and travels with each AI request.
- The server **never stores, logs or returns it**; provider errors are scrubbed of key-like tokens.
- Custom and Azure endpoints are guarded: public HTTPS only, private/metadata addresses blocked.
- **Test connection**, **Save in this browser**, **Remove key** — three honest buttons.
- Server environment keys remain a fallback; your own key always wins.

## § 04 — Counted in rupees

Every number a campaign manager reads is Indian:

- **₹1,23,456** — lakh/crore grouping, never western thousands.
- **₹1.23L · ₹1.23Cr** — compact figures for charts and cards.
- Budgets, spend, payments, CPM and ROI are entered and shown in **₹**.
- AI usage, billed by providers in USD cents, is shown as an indicative ₹
  conversion (rate adjustable via `VITE_USD_INR_RATE`) — labelled, never hidden.

![CreatorX campaigns — budgets and pacing in rupees](assets/readme/campaigns.png)

## § 05 — The design system, in ink

A rare combination, kept with discipline — roughly **70% tinted cream paper,
20% deep ink, 10% chartreuse**, apricot only as a whisper.

| Token | Value | Duty |
|---|---|---|
| Paper | `#F6F1DE` | The page itself |
| Ink | `#161B0D` | Text, borders, the spine |
| Chartreuse | `#D8F651` | The single bright counter-accent |
| Pale tint | `#EEF7C8` | Selected states, quiet panels |
| Apricot | `#F6B17A` | A whisper, never a shout |

Serif editorial headlines. Mono ledger labels. Ruled lines. Hard offset shadows.
Lucide icons only — no emoji doing an icon's job. Touch targets of 44px,
visible focus, reduced-motion respected, and no horizontal overflow from
**320px to 1920px** — verified across 28 routes and 12 viewports.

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

</td>
</tr>
</table>

## § 06 — How the book is bound

```mermaid
flowchart LR
    A[React + Vite client<br/>HashRouter · Lucide] -->|session cookie + CSRF| B[Express API]
    B --> C[(SQLite / PostgreSQL)]
    B --> D[Your AI provider<br/>BYOK, per-request]
    B --> E[Optional integrations<br/>YouTube · Hunter · Apify<br/>Gmail · Resend]
    B -.-> F[BullMQ + Redis<br/>optional jobs]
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

## § 07 — Open your own copy

```bash
git clone https://github.com/Praveen-kumar625/CreatorX.git
cd CreatorX
npm ci
cd client && npm ci && npm run build && cd ..
npm start
```

Or with Docker:

```bash
cp .env.example .env   # replace every placeholder; set a unique POSTGRES_PASSWORD
docker compose up --build
```

Configuration is read from environment variables; `.env.example` is the
complete reference. Never commit a real `.env`. Set
`MAILBOX_ENCRYPTION_KEY` in production, keep database ports private, and
mount persistent storage for SQLite — container-local data is lost on recreate.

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

## § 09 — Security notes

- HTTPS, `HttpOnly`/`Secure`/`SameSite` session cookies, CSRF protection.
- OAuth and mailbox credentials encrypted at rest; legacy plaintext is
  migrated to encrypted form at boot.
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

<sub>PKJ · AUTHOR OF THIS LEDGER · MMXXVI</sub>

<br/><br/>

[Live application](https://creatorx-m1zk.onrender.com/) ·
[Source](https://github.com/Praveen-kumar625/CreatorX) ·
[Licence](LICENSE)

<br/>

<sub>SET IN INK, CHARTREUSE & CONVICTION — SIGNED, PRAVEEN KUMAR JAYSWAL</sub>

</div>
