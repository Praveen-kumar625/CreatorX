# API Reference

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.

Hand-curated OpenAPI 3.1 in `server/openapi.js`, served at `/api/openapi.json` with Swagger UI. Groups: auth, campaigns, kols, contacts, pipeline, discovery, marketplace, data, exports, users, system. Auth endpoints include `/auth/login`, `/auth/register`, `/auth/me`, `/auth/permissions`, `/auth/roles`. LLM: `GET /api/llm/status`, `POST /api/llm/test` (RBAC-gated). Always check openapi.js + route code before integrating; spec may lag new routes (Unknown completeness).
