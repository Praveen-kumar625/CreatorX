# Build Process

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.

Dockerfile: node:22-slim, `npm ci --omit=dev`, client `npm ci` + Vite build, copy packages+server, non-root `node` user, healthcheck `/health`, port 8080.
