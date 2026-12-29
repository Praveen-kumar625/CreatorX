# System Architecture

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.


```mermaid
flowchart LR
 A[React+Vite client] -->|cookie+CSRF / bearer| B[Express API server/index.js]
 B --> C[(SQLite or PostgreSQL)]
 B --> D[BYOK AI provider per-request]
 B --> E[Optional: YouTube Hunter Apify Gmail Resend]
 B -.-> F[BullMQ+Redis optional]
```
Monolith API + SPA, code-split routes (`client/src/App.jsx`), `packages/social-ops` capability layer required by `server/publish/oauth.js` (Dockerfile copies it explicitly).
