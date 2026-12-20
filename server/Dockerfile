# syntax=docker/dockerfile:1
# API image for prod and staging. Build from the repo root:
#   docker build -f server/Dockerfile .
# The root holds the pnpm workspace + lockfile; Dockerfile.dockerignore keeps the
# context to those files, client/package.json and server/ (a server/.dockerignore would be ignored,
# because the context is the repo root).

FROM node:24-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY client/package.json client/
COPY server/package.json server/

FROM base AS build
RUN pnpm install --frozen-lockfile --filter eql-server...
COPY server/ server/
RUN pnpm --filter eql-server build

# `pnpm deploy` gives a self-contained node_modules with only the server's prod
# deps, pinned by a lockfile pruned from the workspace one. A filtered
# `pnpm install --prod` would still put the Expo app's (client/) deps in the image
# (~750 MB). pnpm >= 10 deploys only with injected workspace packages.
FROM base AS prod-deps
COPY server/ server/
RUN pnpm --config.inject-workspace-packages=true --filter eql-server \
      deploy --prod --frozen-lockfile /prod

FROM node:24-slim AS runtime
ENV NODE_ENV=production TZ=UTC PORT=3000
WORKDIR /app/server
COPY --from=prod-deps --chown=node:node /prod/node_modules node_modules
# db/paths.ts finds db/migrations and db/seeds by walking up to package.json.
COPY --chown=node:node server/package.json ./
COPY --from=build --chown=node:node /app/server/dist dist
COPY --chown=node:node server/db/migrations db/migrations
COPY --chown=node:node server/db/seeds/content db/seeds/content
USER node
EXPOSE 3000
# /live does not touch the database: a DB outage must not restart or unroute the API
# (/health, with SELECT 1, is for uptime monitors and the post-deploy gate).
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/live').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "dist/src/server.js"]
