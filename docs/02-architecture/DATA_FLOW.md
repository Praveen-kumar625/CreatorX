# Data Flow

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.

UI → `client/src/api/client.js` (API_BASE, workspace header, BYOK header when set) → Express routes → workspace-scoped queries → SQLite/Postgres. AI calls: browser key header → AsyncLocalStorage per-request (`server/llm/index.js`) → provider; key never stored/logged/returned; BYOK bypasses prompt cache.
