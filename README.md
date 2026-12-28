<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# CreatorX

CreatorX is a self-hostable creator-marketing workspace for discovering
creators, organising campaigns and outreach, and reviewing campaign results.

> CreatorX is derived from the MIT-licensed
> [InfluenceX](https://github.com/oratis/influencex) project. See `LICENSE`
> and `NOTICE.md` for attribution and licence terms.

## Features

- Creator and campaign management
- Outreach workflow and email-template support
- Workspace-based access control
- Campaign and platform analytics
- Optional integrations for YouTube, Gmail, Resend, Hunter, and Apify
- SQLite for local development or PostgreSQL for shared deployments
- Docker-based local setup

## Technology

| Area | Technology |
| --- | --- |
| Frontend | React and Vite |
| Backend | Node.js and Express |
| Database | SQLite or PostgreSQL |
| Queue/cache | Redis and BullMQ when configured |
| Testing | Node test runner, Vitest, and Playwright |
| Deployment | Docker |

## Quick start

### Requirements

- Node.js supported by the lockfile
- npm
- Docker and Docker Compose for the container setup
- PostgreSQL and Redis only when using those optional services

### Docker development setup

1. Copy `.env.example` to `.env`.
2. Replace every placeholder secret with a local value.
3. Set a unique `POSTGRES_PASSWORD`; never use a committed default.
4. Start the services with Docker Compose.
5. Open the local application URL shown by the Compose configuration.

PostgreSQL must not be published on a public interface in production. Bind
development database ports to `127.0.0.1` or remove the host port mapping.

### Local Node setup

1. Copy `.env.example` to `.env` and replace placeholders.
2. Install root dependencies.
3. Install client dependencies.
4. Build the client.
5. Start the server.
6. Run the server, client, and end-to-end test suites before release.

```bash
npm ci
cd client && npm ci && npm run build && cd ..
npm test
cd client && npm test && cd ..
npm start
```


## Configuration

Configuration is supplied through environment variables. Never commit `.env`
or real credentials.

Important groups include:

- Database: `DATABASE_URL`
- Admin bootstrap: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`
- Registration: on a fresh deployment with zero users, the sign-in page
  offers first-run setup and the first account becomes platform admin.
  After that, signup is invite-only unless `ALLOW_PUBLIC_REGISTRATION=true`
  is set for an open demo deployment.
- Email: Resend and Gmail OAuth settings
- Creator data: YouTube, Hunter, and Apify settings
- AI providers: Anthropic, OpenAI, or Google settings
- Security: mailbox/OAuth encryption key and CORS origins
- Operations: Sentry, OpenTelemetry, Redis, and scheduler settings

See `.env.example` for the complete list. Placeholder values such as
`change_me_on_first_run` must never be used outside a disposable local setup.

## Pages and first run

- The app uses hash routing (`/#/campaigns`). Plain paths such as
  `/campaigns` or `/login` are rewritten to the matching hash route on
  load, so typed/bookmarked links open the right page.
- On a fresh deployment the landing page shows **Create admin account**;
  that first account becomes platform admin. Until it is created, app
  pages redirect to sign-in by design.
- Optional integrations (YouTube, Apify, LLM, email, publish platforms)
  stay disabled until their keys are set; the UI/API report
  `NOT_CONFIGURED` instead of faking results. See `.env.example`.
- `MAILBOX_ENCRYPTION_KEY` is required in production. For durable data
  set `DATABASE_URL` (PostgreSQL) or mount a volume and set
  `SQLITE_DB_PATH`; container-local SQLite is lost on recreate.

## Security

- Use HTTPS in production.
- Store session credentials in `HttpOnly`, `Secure`, `SameSite` cookies.
- Encrypt OAuth access and refresh tokens at rest.
- Rotate any credential that was previously stored or shared in plaintext.
- Restrict CORS to trusted origins.
- Keep database and Redis ports private.
- Use unique, high-entropy secrets for every environment.
- Review platform terms and privacy obligations before enabling scraping or
  third-party creator-data collection.

See `SECURITY.md` and `docs/AUTH_AND_SECRETS.md` after those documents are
updated and verified.

## Testing

Before release, run and record:

1. Server unit/integration tests.
2. Client tests.
3. Production client build.
4. Playwright end-to-end tests.
5. Dependency and secret scans.
6. A second security review of authentication, OAuth storage, CORS, and
   workspace isolation.

A release must not be described as production-ready until these checks pass
on the exact commit being released.

## Project status

CreatorX is a derivative learning and development codebase, adapted and
repaired locally. It must be described honestly as derived from InfluenceX;
it is not an original EnCode submission in its present form.

## Licence and attribution

CreatorX is derived from InfluenceX by oratis and is distributed under the
MIT License. The complete upstream copyright and permission notices are in
`LICENSE`. Additional attribution is recorded in `NOTICE.md`.
