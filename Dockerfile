# Author: Praveen Kumar Jayswal
# Multi-stage build: build tools and client devDependencies stay in the
# builder stages; the runtime image carries only production node_modules,
# the built client, packages/ and server/.
#
# Sub-path hosting: BASE_PATH is a BUILD-time choice, because Vite bakes the
# asset base and VITE_API_BASE into the bundle. Build and run must agree:
#   docker build --build-arg BASE_PATH=/CreatorX -t creatorx .
# Overriding BASE_PATH at runtime to a different value than the build arg
# serves index.html whose /assets and /api calls 404 (the compose bug this
# fixes). Default (no arg) is root hosting, as on Render.

# ---- Server production dependencies (native better-sqlite3 build) ----
FROM node:26-slim AS server-deps
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# ---- Client build ----
FROM node:26-slim AS client-build
WORKDIR /app/client
ARG BASE_PATH=""
ARG VITE_API_BASE=""
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
# Asset base must be "<BASE_PATH>/" ("/" at root); API base defaults to
# "<BASE_PATH>/api" unless explicitly overridden.
RUN VITE_API_BASE="${VITE_API_BASE:-${BASE_PATH}/api}" npx vite build --base="${BASE_PATH}/"

# ---- Runtime ----
FROM node:26-slim AS runtime
WORKDIR /app
ARG BASE_PATH=""
ENV NODE_ENV=production
ENV PORT=8080
ENV BASE_PATH=${BASE_PATH}
COPY --from=server-deps /app/node_modules ./node_modules
COPY package*.json ./
COPY --from=client-build /app/client/dist ./client/dist
# server/publish/oauth.js requires ../../packages/social-ops, so an image
# without this directory fails the first publish with MODULE_NOT_FOUND.
COPY packages/ packages/
# Changelog lives in server/CHANGELOG.md (copied with server/ below).
COPY server/ server/
EXPOSE 8080
# /app must stay writable by node for the default SQLite file when no
# DATABASE_URL / SQLITE_DB_PATH volume is provided.
RUN chown -R node:node /app
USER node
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+(process.env.BASE_PATH||'')+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server/index.js"]
