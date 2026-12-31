# End-to-End Testing

> Author: Praveen Kumar Jayswal. Evidence: `e2e/` and
> `.github/workflows/ci.yml` in this change, inspected 31 Dec 2026. Claims
> marked Verified / Inferred / Unknown.

Playwright in `e2e/` (auth-shell, invite-code-signup, pipeline-approve
specs). Prerequisites: build the client first (`npm run build`) and download
Chromium (`npm run test:e2e:install`), then `npm run test:e2e`. The suite
boots the server against a throwaway SQLite file with every provider key
blanked (see `e2e/env.js`), seeds demo data, and reuses one admin session.

In CI it runs as the separate **e2e** job in `.github/workflows/ci.yml`
(client build → cached Chromium install → `npm run test:e2e`), with the
HTML report and test results uploaded as the `playwright-report` artifact
on failure. Note the workflow file itself must be pushed by Praveen — see
"Pushing workflow changes" in
`docs/06-deployment-and-operations/CI_CD.md`; until then the job is
prepared, not live.
