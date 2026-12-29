# CI/CD

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.

GitHub Actions CI on push to `main` and on pull requests (feature branches run once, via their PR): server tests, client tests, client build, docs check, npm audit high+ for server and client (advisory, continue-on-error), Playwright e2e (report artifact uploaded on failure), and build-only Docker image builds for root and sub-path (`BASE_PATH=/CreatorX`) hosting. Permissions `contents: read` (least privilege; nothing pushes or publishes). Deploy is host-triggered (Render), not in workflow.
