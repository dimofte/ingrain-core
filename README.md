# Ingrain core

An offline-first learning app: short lessons, exercises that bring your past mistakes back, and
small real-life practices ("quests"). One Expo code base for web, iOS and Android, with a Fastify
and PostgreSQL API.

**It has no accounts and stores no personal data.** Everything runs on one built-in local profile,
which is only a fixed id. There is no name, email or IP address in the database, the API or the
logs, and the web app sends no request to a third party.

The repository ships with a small sample course, "Houseplant Basics".

## Run it

You need Node 22 or later, pnpm 11 and Docker.

```bash
pnpm install
cp apps/demo-api/.env.example apps/demo-api/.env
pnpm api:db                    # PostgreSQL on port 55433
pnpm db:migrate
pnpm db:seed --content         # the sample course
```

Then start the API and the app, each in its own terminal:

```bash
pnpm api:dev                   # http://localhost:3000
pnpm start                     # http://localhost:8081
```

The API listens on this computer only and refuses to start in production mode, because all
visitors would share the one local profile.

## What is inside

| Path | What it is |
|------|------------|
| [`packages/app`](packages/app/) | `@ingrain/app`: screens, components, offline data layer |
| [`packages/api`](packages/api/) | `@ingrain/api`: `createApi`, database schema, migrations, seeds |
| [`apps/demo`](apps/demo/) | Expo app that uses `@ingrain/app`, and the browser tests |
| [`apps/demo-api`](apps/demo-api/) | Server that uses `@ingrain/api` |
| [`content`](content/) | Source of the sample course |
| [`skills/content-seeding`](skills/content-seeding/) | Turns course files into seed SQL |
| [`docs`](docs/INDEX.md) | Architecture, rules and specs |

The two packages are a kit. Another repository can add sign-in, its own course and its own
deployment without a change in this code: see [docs/core/app-kit.md](docs/core/app-kit.md).

## Tests

| Command | What it does |
|---------|--------------|
| `pnpm lint`, `pnpm typecheck` | Lint and type-check all packages |
| `pnpm test:unit` | App unit tests (Jest) |
| `pnpm test:api` | API tests against a separate test database (Vitest) |
| `pnpm test:seeding` | Tests of the content scripts |
| `pnpm build:web`, then `pnpm test:e2e` | Browser tests in Chromium. They need the API, and `pnpm db:seed --content --e2e` |

## History

Until December 2026 this code had email and Google sign-in. That code is gone, but you can see it
in older commits. Private course content was removed from the history.

## Licence

[MIT](LICENSE). The licence covers the code and the sample course. It does not give a right to use
the name "Ingrain" or its logo. The Inter and Newsreader fonts have their own licence, the
[SIL Open Font License 1.1](https://openfontlicense.org).
