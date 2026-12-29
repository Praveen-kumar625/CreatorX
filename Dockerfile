# Author: Praveen Kumar Jayswal
FROM node:22-slim

WORKDIR /app

# Install build tools for better-sqlite3
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*

# Install server dependencies from the lockfile.
COPY package*.json ./
RUN npm ci --omit=dev

# Install client dependencies and build
COPY client/package*.json client/
RUN cd client && npm ci
COPY client/ client/
RUN cd client && npx vite build

# Copy the credential-free capability layer BEFORE server code:
# server/publish/oauth.js requires ../../packages/social-ops, so an image
# without this directory fails the first X / IG / YouTube / TikTok / Reddit
# publish with MODULE_NOT_FOUND.
COPY packages/ packages/

# Copy server code
COPY server/ server/

# Changelog lives in server/CHANGELOG.md (copied with server/ above).

# Expose port
ENV NODE_ENV=production
ENV PORT=8080
ENV BASE_PATH=""
EXPOSE 8080

RUN chown -R node:node /app
USER node
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+(process.env.BASE_PATH||'')+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server/index.js"]
