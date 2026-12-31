# CI/CD

> Author: Praveen Kumar Jayswal. Evidence: `.github/workflows/ci.yml` in this
> change, inspected 31 Dec 2026. Claims marked Verified / Inferred / Unknown.

GitHub Actions CI (`.github/workflows/ci.yml`) runs on every push and on pull
requests, with `contents: read` permissions (least privilege; nothing pushes
or publishes). Two jobs:

- **test** — server tests (`npm test`), client tests, client production
  build, and `npm audit --audit-level=high` for the server (advisory,
  `continue-on-error`).
- **e2e** — Playwright suite in `e2e/`: installs server + client
  dependencies, builds the client (the suite drives the built SPA and
  refuses to run without `client/dist`), installs headless Chromium
  (`npx playwright install --with-deps chromium`, browsers cached on the
  lockfile hash), runs `npm run test:e2e` against a throwaway SQLite file
  with every provider key blanked (see `e2e/env.js`), and uploads
  `e2e/playwright-report/` + `e2e/test-results/` as the `playwright-report`
  artifact (7-day retention) when the suite fails.

Not in CI (do not claim otherwise): the docs check (`npm run docs:check`),
client `npm audit`, and Docker image builds are run manually.

Deploy is host-triggered (Render), not in the workflow.

## Pushing workflow changes

GitHub Apps / integrations without the `workflows` permission cannot push
changes under `.github/workflows/` — the push is rejected even when the rest
of the commit is fine. So a workflow change prepared by an assistant or a
bot must be landed by Praveen himself: either commit the file from his own
clone (`git add .github/workflows/ci.yml && git commit && git push`), or
paste it in the GitHub web editor (repo → `.github/workflows/ci.yml` →
Edit). Until that push happens, the e2e job above is prepared but not live;
the rest of a patch can be pushed normally without it.
