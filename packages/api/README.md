# @ingrain/api

The server half of the [library](../../README.md): a Fastify API with its PostgreSQL schema and
migrations.

## What you can import

| Import | What it is |
|--------|------------|
| `createApi` | Builds the server. Pass your `identity` and your own route `plugins` |
| `localProfile` | An identity without sign-in, for one user on one computer |
| `ensureProfile` | Creates the profile of a new user id |
| `loadConfig` | Reads and checks the environment variables |
| `createDb`, `runMigrations` | Database connection and migrations, also those of the host |
| `seedContent` | Loads your courses into the database |
| `AppError` | An error with a status and a code for the client |
| `@ingrain/api/schema` | The tables, for foreign keys and queries in the host |

Everything else is internal. [`src/index.ts`](src/index.ts) is the full list.

## Routes

`/v1/sections`, `/topics`, `/lessons` and `/screens` give the content. `/v1/me/*` gives
and changes the progress of the current user.

Setup and examples: [Using the library](../../docs/core/using-the-library.md). A working host:
[`example/server`](../../example/server/).
