# Request Lifecycle

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.

Request → security headers/CORS → auth (cookie/bearer) → workspace middleware → RBAC `requirePermission` → handler → JSON; `/api` responses `Cache-Control: no-store`; body limit 256kb (deep-audit fix, Verified in production). Errors return JSON `{error}` shape (OpenAPI Error schema).
