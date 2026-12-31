<!-- Author: Praveen Kumar Jayswal -->

<div align="center">

# CreatorX

### *The ledger for creator deals.*

**Discover the creator. Record the deal. Follow the money — in rupees.**

<a href="https://creatorx-m1zk.onrender.com/"><img src="https://img.shields.io/badge/OPEN%20THE%20LEDGER-Live%20Application-161B0D?style=for-the-badge&labelColor=D8F651&color=161B0D" alt="Open CreatorX live"/></a> <a href="https://youtu.be/sm-drCAv01U"><img src="https://img.shields.io/badge/WATCH%20THE%20DEMO-YouTube-161B0D?style=for-the-badge&labelColor=D8F651&color=161B0D" alt="Watch the CreatorX demo video"/></a>
<a href="https://github.com/Praveen-kumar625/CreatorX"><img src="https://img.shields.io/badge/SOURCE-GitHub-F6F1DE?style=for-the-badge&logo=github&logoColor=161B0D&labelColor=161B0D" alt="CreatorX source on GitHub"/></a>

<img src="https://img.shields.io/badge/BYOK-10%20AI%20providers-161B0D?style=flat-square&labelColor=EEF7C8" alt="Bring your own key, ten AI providers"/>
<img src="https://img.shields.io/badge/ANALYTICS-%E2%82%B9%20Indian%20Rupees-161B0D?style=flat-square&labelColor=EEF7C8" alt="Analytics in Indian Rupees"/>
<img src="https://img.shields.io/badge/TESTS-827%20server%20%C2%B7%20156%20client-161B0D?style=flat-square&labelColor=EEF7C8" alt="827 server and 156 client tests passing"/>
<img src="https://img.shields.io/badge/RESPONSIVE-320px%20%E2%86%92%201920px-161B0D?style=flat-square&labelColor=EEF7C8" alt="Responsive from 320 to 1920 pixels"/>

<sub>INFLUENCER INTEL &nbsp;·&nbsp; CREATOR DISCOVERY &nbsp;·&nbsp; CAMPAIGNS &nbsp;·&nbsp; PIPELINE &nbsp;·&nbsp; OUTREACH &nbsp;·&nbsp; ANALYTICS IN ₹</sub>

**A CreatorX ledger by**

## Praveen Kumar Jayswal

<sub>AUTHOR · DESIGNER · BUILDER &nbsp;—&nbsp; PKJ</sub>

[Why](#why) · [Contents](#contents) · [Your key](#your-key) · [Trained model](#intel) · [Rupees](#rupees) ·
[Design](#design) · [Architecture](#architecture) · [Run it](#run-it) · [Documentation](docs/README.md) ·
[Verification](#verification) · [Security](#security)

</div>


<p align="center"><img src="assets/readme/landing.png" width="860" alt="CreatorX landing"/><br/><sub><i>Plate I — Cream ruled paper, deep ink, one chartreuse counter-accent.</i></sub></p>

> *Not another purple dashboard. CreatorX is set like a printed ledger — cream
> paper, deep ink, one chartreuse counter-accent — because a deal book should
> look kept, not generated.*

<p align="center"><b>14</b> chapters &nbsp;·&nbsp; <b>9</b> AI providers, your key &nbsp;·&nbsp; <b>₹</b> every figure &nbsp;·&nbsp; <b>0</b> overflow, 320→1920px</p>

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

| Chapter | Kept there | Chapter | Kept there |
|---|---|---|---|
| **Discovery** | Find creators, bring them into the book | **KOL Database** | Platform, niche, followers, rates |
| **Campaigns** | Budgets in ₹, deliverables, pacing | **Pipeline** | Discovered → live → completed |
| **Marketplace** | Creator listings ready to book | **Conductor & Agents** | AI ops on *your* provider key |
| **Content Studio** | Drafts and creative work | **Calendar** | Dates and deliverable schedule |
| **Community Inbox** | Creator communication | **Connections** | Integrations + your AI key |
| **Ads & Translate** | Ad planning in ₹, multilingual outreach | **Analytics & ROI** | Spend, CPM, return — **all ₹** |
| **Reviews & Users** | Approvals, members, roles | **Influencer Intel** | Trained engagement prediction + ₹ budget plan |

<p align="center"><img src="assets/readme/pipeline.png" width="760" alt="CreatorX pipeline"/><br/><sub><i>Plate II — Every deal entered under its stage.</i></sub></p>

<a id="your-key"></a>

## § 03 — Your key, your intelligence

CreatorX does not hold your AI account hostage. Like a good ledger, it records
what *you* bring to it.

**Bring your own key (BYOK)** — configured in **Connections → Your AI provider
key**. Ten providers, one honest form:

<div align="center">

**Anthropic Claude** &nbsp;·&nbsp; **OpenAI** &nbsp;·&nbsp; **Google Gemini**<br/>
**OpenRouter** &nbsp;·&nbsp; **Groq** &nbsp;·&nbsp; **DeepSeek**<br/>
**Ollama Cloud** &nbsp;·&nbsp; **Nebius Token Factory** &nbsp;·&nbsp; **Azure OpenAI**<br/>
**Custom OpenAI-compatible**

</div>

- **Only in your browser** — travels per request; server **never stores, logs or returns** it, errors scrubbed.
- **Guarded endpoints** — public HTTPS only; private/metadata addresses blocked. **Test · Save · Remove** — you stay in control.
- Server env keys are fallback only; **your key always wins**.

> Seeing *“LLM provider not configured”*? That is the book being honest.
> Open **Connections**, add your own provider key, test it, and the agents
> run on your account — billed by your provider, never by this server.

<a id="intel"></a>

## § 04 — Trained, not prompted

The newest chapter is a model we trained ourselves — no LLM guessing the
numbers. **Influencer Intel** (`/#/intel`) predicts a creator's next-post
engagement and turns a rupee budget into an exact creator plan.

- **Trained on real posts** — 13,514 clean public Instagram posts from
  10,860 creators; gradient boosting on pre-publication features only,
  leakage-free creator history, split-conformal uncertainty ranges.
- **Tested on later posts** — strict temporal split (train 8,108 /
  calibration 2,703 / test 2,703): **Spearman 0.71**, beating the
  creator-average baseline (0.42) and a prompt-only proxy (0.38).
- **Honest ranges** — 90.6% of held-out posts land inside the stated 90%
  range. Median error is still 52%, and the page says so.
- **Budget as mathematics** — exact knapsack allocation in ₹; in the
  ₹1,00,000 plan test it finished at near parity (−1.9%) with simply
  buying the most-followed creators. Entered plainly, not dressed up.

Method, metrics and limits: [`ml/influencer_intel/`](ml/influencer_intel/README.md).

<a id="rupees"></a>

## § 05 — Counted in rupees

Every number a campaign manager reads is Indian:

- **₹1,23,456** lakh/crore grouping · **₹1.23L / ₹1.23Cr** compact · budgets, spend, CPM, ROI in **₹**.
- AI usage (billed in USD cents) shown as labelled indicative ₹ (`VITE_USD_INR_RATE`) — never hidden.

<p align="center"><img src="assets/readme/campaigns.png" width="760" alt="CreatorX campaigns in rupees"/><br/><sub><i>Plate III — Budgets and pacing, in rupees.</i></sub></p>

<a id="design"></a>

## § 06 — The design system, in ink

A rare combination, kept with discipline — roughly **70% tinted cream paper,
20% deep ink, 10% chartreuse**, apricot only as a whisper. The palette was
chosen against the generic: no purple gradients, no glass, no glow.

`Paper #F6F1DE` · `Ink #161B0D` · `Chartreuse #D8F651` · `Pale tint #EEF7C8` · `Apricot #F6B17A` — paper, spine, counter-accent, quiet panels, a whisper.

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

<p align="center"><img src="assets/readme/login-mobile.png" width="240" alt="CreatorX mobile sign-in"/><br/><sub><i>Plate IV — Sign-in, kept small.</i></sub></p>

</td>
</tr>
</table>

<a id="architecture"></a>

## § 07 — How the book is bound

```mermaid
flowchart LR
    A[React + Vite client<br/>HashRouter · Lucide] -->|session cookie + CSRF| B[Express API]
    B --> C[(SQLite / PostgreSQL)]
    B --> D[Your AI provider<br/>BYOK, per-request]
    B --> G[Influencer Intel<br/>trained model, pure-JS inference]
    B --> E[Optional integrations<br/>YouTube · Hunter · Apify<br/>Gmail · Resend]
    B -.-> F[BullMQ + Redis<br/>optional jobs]
    classDef ledger fill:#F6F1DE,stroke:#161B0D,color:#161B0D,stroke-width:2px
    classDef accent fill:#D8F651,stroke:#161B0D,color:#161B0D,stroke-width:2px
    class A,C,E,F,G ledger
    class B,D accent
```

| Interface | Server | Data | Sessions | Jobs · Tests · Shipping |
|---|---|---|---|---|
| React · Vite · code-split | Node · Express | SQLite / PostgreSQL | HttpOnly cookie + CSRF | BullMQ optional · Vitest/Playwright · Docker/Render |

<a id="run-it"></a>

## § 08 — Open your own copy

**You will need:** Node.js 22 (the Docker image's version) and npm. Nothing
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
cp .env.example .env   # set a unique POSTGRES_PASSWORD (required, no default)
docker compose up --build
# then open http://localhost:8080/CreatorX
```

Configuration is read from environment variables; `.env.example` is the
complete reference. The entries that matter most:

`DATABASE_URL` PostgreSQL (omit = SQLite) · `MAILBOX_ENCRYPTION_KEY` required in production · `ALLOW_PUBLIC_REGISTRATION` · `ANTHROPIC_API_KEY`/`OPENAI_API_KEY` fallback · `SCRAPING_ENABLED` opt-in · `REDIS_URL` jobs.

Never commit a real `.env`. Keep database ports private, and mount persistent
storage for SQLite — container-local data is lost on recreate, and with it
the admin account.

<a id="verification"></a>

## § 09 — Verification, entered plainly

**Server 827/827 · Client 156/156 · Build passing · 28 routes × 12 viewports, zero overflow · Focus visible, reduced-motion honoured.**

A build that merely starts proves nothing. These figures are from the test
suites and browser sweeps run against this codebase — re-run them before any
release you call production-ready:

```bash
npm test                 # server
cd client && npm test    # client
npm run build            # production build
```

<a id="security"></a>

## § 10 — Security notes

- HTTPS, `HttpOnly`/`Secure`/`SameSite` session cookies, CSRF protection.
- OAuth and mailbox credentials encrypted at rest; legacy plaintext is
  migrated to encrypted form at boot.
- BYOK keys are browser-held and per-request only — never stored or logged.
- Scraping is opt-in (`SCRAPING_ENABLED=true`) — review provider terms and
  privacy obligations before enabling any creator-data collection.
- See [`SECURITY.md`](SECURITY.md) for the reporting policy.


<div align="center">

`§ · § · §`

### CreatorX

*The ledger for creator deals.*

**Written, designed and built by**

# Praveen Kumar Jayswal

<sub>PKJ · AUTHOR OF THIS LEDGER</sub>

[Live application](https://creatorx-m1zk.onrender.com/) ·
[Demo video](https://youtu.be/sm-drCAv01U) ·
[Source](https://github.com/Praveen-kumar625/CreatorX) ·
[Licence](LICENSE) · [Attribution](NOTICE.md)

<sub>Derived in part from the MIT-licensed InfluenceX — see NOTICE.md for the ownership split.</sub>

<sub>SET IN INK, CHARTREUSE & CONVICTION — SIGNED, PRAVEEN KUMAR JAYSWAL</sub>

</div>
