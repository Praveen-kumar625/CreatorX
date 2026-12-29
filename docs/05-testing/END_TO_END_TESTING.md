# End-to-End Testing

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.

Playwright in `e2e/` (5 tests: auth-shell, invite-code-signup, pipeline-approve). Prerequisites: build the client first (`npm run build`) and download Chromium (`npm run test:e2e:install`), then `npm run test:e2e`. Runs in CI as its own job with the HTML report uploaded as an artifact on failure. The suite boots the server against a throwaway SQLite file with every provider key blanked (see `e2e/env.js`).
