## Communication

Be terse. In Claude Code, keep responses and feedback short and to the point — lead with the answer or result, skip preamble and recap.


## Agent instruction files

Agent instructions live **only** in `AGENTS.md` files (root and per-folder). Claude Code reads `AGENTS.md` natively, so do not add `CLAUDE.md` files or symlinks. A `CLAUDE.md`, `.claude/CLAUDE.md` or `CLAUDE.local.md` in a folder or above it makes Claude Code skip `AGENTS.md` there. When adding agent docs to a new folder, create only an `AGENTS.md` there.


## Documentation

Read constitution.md and project-context.md before each code-related task (development, implementation plans, code review etc)!

1. **`.specify/memory/constitution.md`** - core non-negotiable principles
2. **`docs/core/project-context.md`** - Critical implementation rules, patterns, anti-patterns
3. **`docs/core/architecture.md`** - Tech stack, project structure, architectural decisions
4. **`docs/specs/`** - Per-feature specifications and plans (index: `docs/specs/INDEX.md`)


### Agent skills

Project-owned agent skills live in `skills/` (symlinked into `.claude/skills/` for discovery).
- `skills/content-seeding/` — regenerates `example/content/seeds/` from a course folder
  (default `example/content/`, configurable with `CONTENT_REPO_PATH` in `example/app/.env.local`).


### Docs index (keep it current)

**`docs/INDEX.md`** maps the whole `docs/` folder; **`docs/specs/INDEX.md`** indexes the feature specs & plans. Start there to find a document.

**MANDATORY:** whenever you change the structure of `docs/` (add, move, rename, or remove a file or subfolder), update the affected `INDEX.md` in the **same** change. Structural edits under `docs/specs/` must be reflected in `docs/specs/INDEX.md`; anything else in `docs/INDEX.md`.

**Exception for implementation plans:** a plan under `docs/specs/plans/` is added to `docs/specs/INDEX.md` when it is **implemented**, not when the plan file is first written. See [`docs/specs/AGENTS.md`](docs/specs/AGENTS.md) for the full spec & plan conventions.


### Documentation Priority

```
Constitution → Project Context → Architecture → Feature Specs
```

### Specs & plans location

All specs and plans live under `docs/specs/`:
- Speckit feature specs: `docs/specs/{###-feature}/` (spec.md, plan.md, tasks.md, …)
- Superpowers plans: **save to `docs/specs/plans/YYYY-MM-DD-<feature-name>.md`** (overrides the superpowers skill default of `docs/superpowers/plans/`).


## Nomenclature (in transition)

We are renaming a few concepts. **For now this is only an internal shorthand** — a faster way to refer to one concept vs. the other. The codebase (DB enum `lesson_type`, tables/columns like `user_practice`/`practice_id`, components like `PracticeCard`, routes, analytics events) still uses the old names (`theory`, `practice`); nothing has been renamed. We will gradually adopt the new names going forward.

| New name | Concept | Current name in code |
|----------|---------|----------------------|
| **primer** | the theory lessons (info-screen lessons that teach a concept) — `lesson_type = 'theory'` | `theory` |
| **drill** | the in-app practice lessons (anchor / review / recap) — `lesson_type = 'practice'` | `practice` |
| **quest** | the "Daily practice" items (daily IRL / out-of-app practice) | `practice` (daily-practice feature) |

When a user says "primer", "drill", or "quest", map it to the corresponding concept above. Do **not** mass-rename existing identifiers, files, or strings on the basis of this note.


## Repo layout

pnpm workspace. Read [`docs/core/using-the-library.md`](docs/core/using-the-library.md) before you change a package interface.
- `packages/app/` — `@ingrain/app`: screens, components, hooks, stores, data layer.
- `packages/api/` — `@ingrain/api`: `createApi`, Drizzle schema, migrations, seeds. See its [`AGENTS.md`](packages/api/AGENTS.md).
- `example/app/` — example Expo host: route files, `app.json`, `public/`, browser tests in `e2e/`.
- `example/server/` — example host server.
- `example/content/` — the sample course: source in `draft/`, generated SQL in `seeds/`.

**This repository is a library.** `packages/` is the product and knows nothing about the example: no course id, no sample text, no test state. The example shows how to use it.

Run all scripts from the root (see `package.json`).

## No accounts, no personal data

This repository is public. Core never stores, logs or sends personal data, and has no sign-in. Such features belong in a host app. If `docs/private/` exists, this checkout belongs to a private host: read its `INDEX.md` too, and never copy its content into core.

## Local testing via browser

Start the stack: `pnpm api:db`, `pnpm db:migrate`, `pnpm db:seed --content --e2e`, `pnpm api:dev`, `pnpm start` (http://localhost:8081). There is no sign-in: the app opens on the dashboard of the local profile.

For the browser tests, run `pnpm build:web` first, because they serve `dist`.

## Active Technologies
- TypeScript (strict), React 19.1, Expo SDK 54 + Expo Router, Tamagui, TanStack Query v5, Zustand v4, `apiFetch` for all server calls
- Fastify 5 + Drizzle ORM, PostgreSQL 18; client storage: AsyncStorage (`localStorage` on web)
