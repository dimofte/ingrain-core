# eql

[![CI](https://github.com/dimofte/eql-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/dimofte/eql-ui/actions/workflows/ci.yml)
[![E2E (Chromium)](https://github.com/dimofte/eql-ui/actions/workflows/e2e-chromium.yml/badge.svg)](https://github.com/dimofte/eql-ui/actions/workflows/e2e-chromium.yml)
[![Deploy API](https://github.com/dimofte/eql-ui/actions/workflows/deploy-api.yml/badge.svg)](https://github.com/dimofte/eql-ui/actions/workflows/deploy-api.yml)

eql is a microlearning app for communication skills. Short daily lessons teach a concept,
in-app drills practise it, and daily real-world quests turn it into a habit.

**Stack:** Expo SDK 54 + Expo Router (web PWA + native), Tamagui, TanStack Query, Zustand ·
API in [`server/`](server/): Fastify + Better Auth + Drizzle · PostgreSQL 18 ·
Docker Compose + Caddy on a Hostinger VPS (prod + staging).

> CI and E2E workflows run on a manual trigger (E2E Chromium also on a PR label), so their
> badges show the last such run.

## Quick start

**Prerequisites:** Node ≥ 22, pnpm 11 (`corepack enable`), Docker.

```bash
pnpm install
cp client/.env.example client/.env.local  # app env (EXPO_PUBLIC_API_URL=http://localhost:3000)
cp server/.env.example server/.env      # API env
cp .env.ops.example .env.ops.local      # owner/agents only: prod ops secrets (docs/ops/production-owner-setup.md)
```

Run the full stack:

```bash
pnpm api:db                                          # Postgres :55432 + Mailpit :54324
pnpm --filter eql-server db:migrate
pnpm --filter eql-server db:seed -- --content --e2e  # content + test user
pnpm api:dev                                         # API on http://localhost:3000
pnpm start                                           # Expo web
```

**Log in:**

- Fast path: `/email-login` with `test@eql.com` / `test`.
- Real path: email OTP at `/`. Read the code in Mailpit at http://127.0.0.1:54324.

Leave `EXPO_PUBLIC_TURNSTILE_SITE_KEY` empty locally. The captcha widget then sends a
dev-bypass token, which the local API accepts.

## Scripts and tests

Run these from the repo root. The root scripts delegate to the `client/` package.

| Command | What it does |
|---------|--------------|
| `pnpm start` | Expo web dev server (`pnpm ios` / `pnpm android` for native) |
| `pnpm lint` / `pnpm format` | ESLint + Prettier check / fix |
| `pnpm tsc` | Type-check the app |
| `pnpm test:unit` | Jest unit tests |
| `pnpm build:web` | Export the web build to `client/dist/` (E2E serves this) |
| `pnpm test` | Playwright E2E, Chromium only. Run `build:web` first |
| `pnpm test:e2e:full` | Playwright E2E, all browsers |
| `pnpm test:seeding` | Tests for the content-seeding scripts |
| `pnpm --filter eql-server test` | API tests (Vitest, against the `eql_test` DB) |
| `pnpm --filter eql-server typecheck` | Type-check the API |

## Content

Lesson content lives in the sibling **eql/content** repo. The
[`content-seeding`](skills/content-seeding/) skill turns its published JSON into
`server/db/seeds/content/`. Set the repo path with `CONTENT_REPO_PATH` in `client/.env.local`.

## Repo map

| Path | What it holds |
|------|---------------|
| [`client/`](client/) | Expo app (`eql-client`): routes in `client/src/app/`, plus components, hooks, stores, lib, and the app configs |
| [`server/`](server/) | Fastify API, DB schema, migrations, seeds, deploy |
| [`client/e2e/`](client/e2e/) | Playwright tests and helpers |
| [`docs/`](docs/) | Product, architecture, specs, ops docs |
| [`skills/`](skills/) | Project agent skills |
| [`.specify/`](.specify/) | Spec-kit templates and the project constitution |

## Docs

- [docs/INDEX.md](docs/INDEX.md) — map of all docs. Start here.
- [docs/core/architecture.md](docs/core/architecture.md) — stack and design decisions.
- [docs/core/project-context.md](docs/core/project-context.md) — coding rules and patterns.
- [server/README.md](server/README.md) — API internals: request flow, auth, local run.
- [server/deploy/README.md](server/deploy/README.md) — deploy and backup runbook.
- [AGENTS.md](AGENTS.md) — instructions for AI coding agents.
