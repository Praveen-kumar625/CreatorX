# Build Process

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.

Dockerfile is multi-stage (node:22-slim): a server-deps stage (`npm ci --omit=dev`, native build tools), a client-build stage (Vite), and a slim runtime with only production `node_modules`, `client/dist`, `packages/` and `server/`, non-root `node` user, healthcheck `/health`, port 8080. Sub-path hosting is a build-time choice — `docker build --build-arg BASE_PATH=/CreatorX .` bakes the Vite asset base and `VITE_API_BASE=/CreatorX/api`; overriding `BASE_PATH` only at runtime serves a blank page. `docker-compose.yml` passes that build arg and serves http://localhost:8080/CreatorX.
