# API package: Drizzle Schema-First Workflow

**⚠️ `db/schema/` is AUTHORITATIVE. `db/migrations/` is GENERATED.**

## Workflow

1. **Edit the schema** in `db/schema/`
2. **Generate a migration**: `pnpm --filter @ingrain/api db:generate --name <descriptive_name>`
3. **Review the SQL** against the checklist below
4. **Apply locally**: `pnpm api:db` (Postgres on port 55433), then `pnpm db:migrate`
5. **Update the code** that uses the change (routes in `src/`, app types in `packages/app/src/types/database.ts`) and run `pnpm test:api`

## Folders

| Path | Contents |
|------|----------|
| `src/index.ts` | The public interface of the package |
| `src/identity.ts` | The `Identity` type and the built-in local profile |
| `db/schema/users.ts` | `users` profile, streaks, progress, mistakes, quests, activities |
| `db/schema/content.ts` | courses, sections, topics, lessons, screens, quests |
| `db/seed.ts` | loads the courses of a host. The library has no course; tests use `example/content/seeds/` |
| `db/scripts/` | QA SQL |

## Migration Review Checklist

- [ ] No unexpected DROP statements or column type changes
- [ ] Safe while the previous release still runs: a host migrates before it swaps the server
- [ ] New `NOT NULL` columns on existing tables have a default or backfill
- [ ] Indexes for new foreign keys and query filters
- [ ] Custom SQL is in a `drizzle-kit generate --custom` migration; no business logic, triggers or functions in the DB

## NEVER

- Edit generated files in `db/migrations/` by hand
- Add an endpoint that reads or writes user data without a filter on `request.user.id`; there is no Row Level Security
- Add personal data (name, email, IP address, free text) to a core table, a response or a log
- Add sign-in to core. It belongs in a host app, through `Identity`
