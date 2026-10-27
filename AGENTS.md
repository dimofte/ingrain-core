## Communication

Be terse. In Claude Code, keep responses and feedback short and to the point — lead with the answer or result, skip preamble and recap.


## Agent instruction files

Agent instructions live **only** in `AGENTS.md` files (root and per-folder). Claude Code reads `AGENTS.md` natively, so do not add `CLAUDE.md` files or symlinks. A `CLAUDE.md`, `.claude/CLAUDE.md` or `CLAUDE.local.md` in a folder or above it makes Claude Code skip `AGENTS.md` there. When adding agent docs to a new folder, create only an `AGENTS.md` there.


## Documentation

Read constitution.md and project-context.md before each code-related task (development, implementation plans, code review etc)!

1. **`.specify/memory/constitution.md`** - 5 core non-negotiable principles
2. **`docs/core/project-context.md`** - Critical implementation rules, patterns, anti-patterns
3. **`docs/core/architecture.md`** - Tech stack, project structure, architectural decisions
4. **`docs/core/epics.md`** — Broad initial requirements, organized in epics and stories (may be overidden by per-feature specs)
5. **`docs/specs/{epic}/`** - Per-feature specifications (spec.md + plan.md)


### Agent skills

Project-owned agent skills live in `skills/` (symlinked into `.claude/skills/` for discovery).
- `skills/content-seeding/` — regenerates `supabase/seeds/content/` from the sibling
  content repo's published lessons + screens JSON (repo path configurable via
  `CONTENT_REPO_PATH` in `.env.local`). Fully deterministic; the md→JSON conversion
  lives in the content repo (`instructions/publish/`).


### Docs index (keep it current)

**`docs/INDEX.md`** maps the whole `docs/` folder; **`docs/specs/INDEX.md`** indexes the feature specs & plans. Start there to find a document.

**MANDATORY:** whenever you change the structure of `docs/` (add, move, rename, or remove a file or subfolder), update the affected `INDEX.md` in the **same** change. Structural edits under `docs/specs/` must be reflected in `docs/specs/INDEX.md`; anything else in `docs/INDEX.md`.

**Exception for implementation plans:** a plan under `docs/specs/plans/` is added to `docs/specs/INDEX.md` when it is **implemented**, not when the plan file is first written. See [`docs/specs/AGENTS.md`](docs/specs/AGENTS.md) for the full spec & plan conventions.


### Documentation Priority

```
Constitution → Project Context → Architecture → Feature Specs → Epics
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


## Local testing via browser
Hidden email+password login at `/email-login` for local agent testing.
Local test credentials: user `test@eql.com`, password `test`.

The real user-facing path is email OTP at `/`, which needs a code from the local mail catcher
(**Mailpit**, http://127.0.0.1:54324 — the `[inbucket]` key in `config.toml` is legacy naming).
`/email-login` stays faster for agents.

Captcha is enabled project-wide, so every auth call needs a token. Locally, leave
`EXPO_PUBLIC_TURNSTILE_SITE_KEY` unset — `TurnstileWidget` then renders nothing and emits
`'dev-bypass'`, which GoTrue accepts because `SUPABASE_AUTH_CAPTCHA_SECRET` is Turnstile's
always-passing test secret. That secret must be exported **before** `supabase start`.

Gotcha: `supabase stop` can silently no-op, after which `supabase start` reuses the running
containers and config changes appear to have no effect. Check the exit code, or verify with
`docker exec supabase_auth_ui env | grep CAPTCHA`, before concluding a setting is unsupported.

## 🚨 Remove before the first production deploy
`docs/core/project-context.md` opens with a **REMOVE BEFORE THE FIRST PRODUCTION DEPLOY** list of dev-only surfaces that currently ship in the bundle (today: the `/ordering-test` fixture route, which is also exempt from `AuthGuard`). When preparing a production build, deploy, or release checklist, work that list first and report what was removed — do not ship with anything on it still present.


## Active Technologies
- TypeScript (tsc), React 19.1, Expo SDK 54 + Expo Router, Tamagui, `@supabase/supabase-js`, TanStack Query v5, Zustand v4 (002-2-auth)
- Supabase Postgres (server); client storage: `expo-secure-store` (native), `window.localStorage` (web), AsyncStorage for React Query persistence (002-2-auth)
- TypeScript (strict mode) + Expo SDK, React Native Web, Tamagui, Supabase Auth, Expo Router, react-i18nex (001-unified-oauth-auth)
- Supabase (PostgreSQL) + AsyncStorage for session persistence 
  
- TypeScript (strict mode) with React Native Web via Expo SDK + Expo SDK, React Native Web, Tamagui (UI), TanStack Query v5 (data fetching), Zustand v4 (state), Expo Router (navigation), Supabase (backend) (001-dashboard-lesson-list)
- Supabase PostgreSQL for courses/lessons/progress data, AsyncStorage for TanStack Query persistence (001-dashboard-lesson-list)
- SQL (PostgreSQL 15+) + Supabase CLI (004-schema-first-db)
- PostgreSQL via Supabase (004-schema-first-db)

## Recent Changes
- 004-schema-first-db: Added [if applicable, e.g., PostgreSQL, CoreData, files or N/A]
