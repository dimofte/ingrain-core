# Example

A small learning app that uses the [library](../README.md). It shows the least code that a host
needs, and the browser tests run on it. It is not a product.

| Folder | What it is |
|--------|------------|
| [`app/`](app/) | Expo app. [`_layout.tsx`](app/src/app/_layout.tsx) sets the course; each other route file shows one screen of `@ingrain/app` |
| [`server/`](server/) | Server on `@ingrain/api`, and the scripts for migrations and the course |
| [`content/`](content/) | The sample course, "Houseplant Basics": lesson files in `draft/`, generated SQL in `seeds/` |

There is no sign-in. Everything runs on one built-in local profile, which is only a fixed id.

## Run it

You need Node 22 or later, pnpm 11 and Docker. Run all commands from the root of the repository.

```bash
pnpm install
cp example/server/.env.example example/server/.env
pnpm api:db                    # PostgreSQL on port 55433
pnpm db:migrate
pnpm db:seed --content         # the sample course
```

Then start the server and the app, each in its own terminal:

```bash
pnpm api:dev                   # http://localhost:3000
pnpm start                     # http://localhost:8081
```

The server listens on this computer only and refuses to start in production mode, because all
visitors would share the one local profile.

## Change the course

Edit the files in `content/draft/`, then follow
[`skills/content-seeding`](../skills/content-seeding/SKILL.md) to generate `content/seeds/`. The
file format is in the
[content source contract](../docs/specs/content-seeding/content-source-contract.md).

## Browser tests

With the database and the server running:

```bash
pnpm db:seed --content --e2e   # also adds the state that the tests expect
pnpm build:web
pnpm test:e2e                  # Chromium; `pnpm test:e2e:full` adds WebKit
```

The files in `app/src/app/test/` are screens for these tests only.

## Start your own app from it

Copy `app/` and `server/` to your repository and follow
[Using the library](../docs/core/using-the-library.md).
