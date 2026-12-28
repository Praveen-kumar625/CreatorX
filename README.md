 <!-- Author: Praveen Kumar Jayswal -->

<div align="center">

# CREATORX

### THE CREATOR MARKETING WORKSPACE.

**Discover creators. Build campaigns. Manage relationships. Understand performance.**

A self-hostable workspace for creator discovery, campaign operations and outreach management.

<br/>

<a href="https://creatorx-m1zk.onrender.com/">
  <img src="https://img.shields.io/badge/EXPLORE%20CREATORX-Live%20Application-111111?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Explore CreatorX"/>
</a>

<br/><br/>

<img src="https://img.shields.io/badge/React-Frontend-202020?style=flat-square&logo=react&logoColor=61DAFB"/>
<img src="https://img.shields.io/badge/Vite-Build%20Tool-202020?style=flat-square&logo=vite&logoColor=646CFF"/>
<img src="https://img.shields.io/badge/Node.js-Backend-202020?style=flat-square&logo=nodedotjs&logoColor=5FA04E"/>
<img src="https://img.shields.io/badge/Express-API-202020?style=flat-square&logo=express&logoColor=white"/>
<img src="https://img.shields.io/badge/SQLite%20%7C%20PostgreSQL-Database-202020?style=flat-square&logo=postgresql&logoColor=4169E1"/>
<img src="https://img.shields.io/badge/Docker-Deployment-202020?style=flat-square&logo=docker&logoColor=2496ED"/>

<br/><br/>

<sub>CREATOR DISCOVERY &nbsp; / &nbsp; CAMPAIGN OPERATIONS &nbsp; / &nbsp; OUTREACH &nbsp; / &nbsp; ANALYTICS</sub>

</div>

---

## 01 — The idea

Creator marketing involves managing creators, campaigns, communication and performance across multiple workflows.

CreatorX brings these activities into a single workspace.

It provides a central place to organise creator information, coordinate campaigns, manage outreach and review available performance data. Its configurable integrations allow the application to connect with external services when the required credentials are available.

Built as a self-hostable application, CreatorX supports SQLite for local development and PostgreSQL for shared deployments.

## 02 — What you can do

<table>
<tr>
<td width="50%" valign="top">

### Creator management

Organise creator information and maintain records in one workspace.

</td>
<td width="50%" valign="top">

### Campaign operations

Create, organise and manage creator-marketing campaigns.

</td>
</tr>
<tr>
<td width="50%" valign="top">

### Outreach management

Support communication workflows and reusable email templates.

</td>
<td width="50%" valign="top">

### Workspace access

Manage application access through workspace-based permissions.

</td>
</tr>
<tr>
<td width="50%" valign="top">

### Campaign analytics

Review available campaign and platform performance information.

</td>
<td width="50%" valign="top">

### External integrations

Connect supported creator-data, email and AI providers.

</td>
</tr>
</table>

## 03 — Built with

A JavaScript application stack with a dedicated frontend, backend and configurable supporting services.

| Component | Technology |
|:---|:---|
| User interface | React |
| Frontend tooling | Vite |
| Application server | Node.js |
| API framework | Express |
| Local database | SQLite |
| Shared database | PostgreSQL |
| Background jobs | BullMQ (optional) |
| Queue and caching | Redis (optional) |
| Backend testing | Node.js test runner |
| Frontend testing | Vitest |
| Browser testing | Playwright |
| Containerisation | Docker |

## 04 — Get started

CreatorX supports two development workflows. Choose Docker for a container-based environment or Node.js for direct local development.

### Requirements

| Requirement | When needed |
|:---|:---|
| Node.js | Local development |
| npm | Dependency installation |
| Docker | Container-based setup |
| Docker Compose | Container orchestration |
| PostgreSQL | PostgreSQL deployments |
| Redis | Background queue and caching services |

### Option A — Docker

**Step 01. Clone the repository and enter the project directory.**

```bash
git clone <your-repository-url>
cd CreatorX
```

**Step 02. Create the environment file.**

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

**Step 03. Configure your environment.**

Open `.env` and replace all placeholder values.

Set a unique `POSTGRES_PASSWORD`. Never use a committed default password.

**Step 04. Build and start the application.**

```bash
docker compose up --build
```

**Step 05. Open the application.**

Use the local application address exposed by the Docker Compose configuration.

> **Deployment note:** Keep PostgreSQL private. During development, bind its host port to `127.0.0.1` or remove the host port mapping when it is not required. Never expose the database directly to the public internet.

### Option B — Node.js

**Step 01. Install root dependencies.**

```bash
npm ci
```

**Step 02. Install frontend dependencies.**

```bash
cd client
npm ci
```

**Step 03. Build the frontend.**

```bash
npm run build
cd ..
```

**Step 04. Run backend tests.**

```bash
npm test
```

**Step 05. Run frontend tests.**

```bash
cd client
npm test
cd ..
```

**Step 06. Start CreatorX.**

```bash
npm start
```

---

## 05 — Configuration

CreatorX reads its configuration from environment variables.

The `.env.example` file contains the complete configuration reference.

| Configuration | Environment variables |
|:---|:---|
| Database | `DATABASE_URL`, `SQLITE_DB_PATH` |
| Administrator | `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` |
| Registration | `ALLOW_PUBLIC_REGISTRATION` |
| Email | Resend and Gmail OAuth settings |
| Creator services | YouTube, Hunter and Apify settings |
| AI providers | Anthropic, OpenAI and Google settings |
| Security | `MAILBOX_ENCRYPTION_KEY`, CORS origins |
| Monitoring | Sentry and OpenTelemetry |
| Background services | Redis and scheduler settings |

<details>
<summary><strong>Environment and credential guidelines</strong></summary>

- Never commit `.env` files or real credentials.
- Replace every placeholder before deployment.
- Use unique secrets for every environment.
- Generate high-entropy passwords and encryption keys.
- Never use `change_me_on_first_run` outside disposable local development.
- Set `MAILBOX_ENCRYPTION_KEY` in production.

</details>

## 06 — Authentication and first launch

CreatorX uses a first-run administrator registration flow.

On a fresh deployment with zero registered users, the sign-in page displays **Create admin account**.

The first registered account becomes the platform administrator.

After the initial account is created:

- Registration is invite-only by default.
- Public registration can be enabled using `ALLOW_PUBLIC_REGISTRATION=true`, primarily for open demonstration deployments.
- Unauthenticated visitors are redirected to sign-in.

### Application routes

CreatorX uses hash-based routing.

| Page | Route |
|:---|:---|
| Campaigns | `/#/campaigns` |
| Login | `/#/login` |

Plain paths such as `/campaigns` and `/login` are rewritten to their matching hash routes when the application loads.

## 07 — Integrations

CreatorX supports optional external services.

| Category | Providers |
|:---|:---|
| Creator discovery | YouTube, Hunter, Apify |
| Email and communication | Gmail, Resend |
| AI services | Anthropic, OpenAI, Google |

Integrations require their corresponding credentials and configuration.

**No simulated integration results:** An unavailable or unconfigured integration reports `NOT_CONFIGURED` rather than pretending that an external service returned data.

Before enabling scraping or third-party creator-data collection, review provider terms, privacy requirements and applicable data-protection obligations.

## 08 — Storage and persistence

CreatorX supports SQLite and PostgreSQL.

| Database | Recommended usage |
|:---|:---|
| SQLite | Local development and individually hosted environments with persistent storage |
| PostgreSQL | Shared deployments and multi-user environments |

### SQLite

Set `SQLITE_DB_PATH` to your intended database location.

When using Docker, mount a persistent volume. Container-local SQLite data will otherwise be lost when the container is recreated.

### PostgreSQL

Configure `DATABASE_URL` with your PostgreSQL connection string.

For deployments, keep database ports private, use dedicated credentials and configure persistent storage and backups.

## 09 — Security

Security configuration is part of deployment, not an optional finishing step.

Before exposing CreatorX to production traffic, review the following:

- [ ] HTTPS enabled.
- [ ] Session cookies configured with `HttpOnly`, `Secure` and `SameSite`.
- [ ] OAuth access and refresh tokens encrypted at rest.
- [ ] Production `MAILBOX_ENCRYPTION_KEY` configured.
- [ ] Previously exposed credentials rotated.
- [ ] CORS restricted to trusted origins.
- [ ] Database and Redis ports kept private.
- [ ] Unique, high-entropy secrets configured.
- [ ] Persistent database storage enabled.
- [ ] Third-party integration permissions reviewed.

Refer to `SECURITY.md` and `docs/AUTH_AND_SECRETS.md` once their contents have been updated and verified against the implementation.

## 10 — Testing and quality checks

A successful application build alone does not establish production readiness.

The release process should cover the backend, frontend, browser workflows and application security.

| Verification | Required check |
|:---|:---|
| Backend | Unit and integration tests |
| Frontend | Client test suite |
| Build | Production frontend build |
| Browser | Playwright end-to-end tests |
| Dependencies | Vulnerability scanning |
| Credentials | Secret scanning |
| Authentication | Session and access-control review |
| OAuth | Token encryption and storage review |
| CORS | Trusted-origin verification |
| Workspaces | Workspace-isolation review |

### Run the test suites

```bash
# Backend
npm test

# Frontend
cd client
npm test

# Production build
npm run build
```

Run the configured Playwright suite and security scans before release.

> **Release policy:** Do not describe a release as production-ready until the required checks have passed against the exact commit being released.

## 11 — Current project status

CreatorX is an adapted and locally repaired derivative learning and development codebase.

The project is derived from **InfluenceX**. It is not an original EnCode submission in its current form.

The repository documentation retains this attribution to accurately represent the project's development history.

## 12 — Live application

<div align="center">

### CREATORX IS LIVE

Explore the deployed application.

<br/>

<a href="https://creatorx-m1zk.onrender.com/">
  <img src="https://img.shields.io/badge/OPEN%20CREATORX-%E2%86%97-111111?style=for-the-badge" alt="Open CreatorX"/>
</a>

<br/><br/>

[creatorx-m1zk.onrender.com](https://creatorx-m1zk.onrender.com/)

</div>

---

<div align="center">

### CREATORX

**A workspace for creator marketing.**

<br/>

Designed and developed by

**Praveen Kumar Jayswal**

<br/>

<sub>BUILT WITH JAVASCRIPT · REACT · NODE.JS</sub>

</div>

