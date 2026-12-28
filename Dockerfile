# Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md.
FROM node:20-slim

WORKDIR /app

# Install build tools for better-sqlite3
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

# Install server dependencies from the lockfile.
COPY package*.json ./
RUN npm ci --only=production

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

# Copy docs/ — server/changelog.js reads docs/CHANGELOG.md at runtime to
# expose release notes via /api/changelog. Without this the parsed entries
# come back empty in prod.
COPY docs/ docs/

# Expose port
ENV NODE_ENV=production
ENV PORT=8080
ENV BASE_PATH=""
EXPOSE 8080

CMD ["node", "server/index.js"]
