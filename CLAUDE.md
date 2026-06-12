## Documentation

Read constitution.md and project-context.md before each code-related task (development, implementation plans, code review etc)!

1. **`.specify/memory/constitution.md`** - 5 core non-negotiable principles
2. **`docs/project-context.md`** - Critical implementation rules, patterns, anti-patterns
3. **`docs/architecture.md`** - Tech stack, project structure, architectural decisions
4. **`docs/epics.md`** — Broad initial requirements, organized in epics and stories (may be overidden by per-feature specs)
5. **`docs/specs/{epic}/`** - Per-feature specifications (spec.md + plan.md)


### Documentation Priority

```
Constitution → Project Context → Architecture → Feature Specs → Epics
```

### Specs & plans location

All specs and plans live under `docs/specs/`:
- Speckit feature specs: `docs/specs/{###-feature}/` (spec.md, plan.md, tasks.md, …)
- Superpowers plans: **save to `docs/specs/plans/YYYY-MM-DD-<feature-name>.md`** (overrides the superpowers skill default of `docs/superpowers/plans/`).


## Local testing via browser
Added hidden email login page at `/email-login` for local agent testing (email/password only).
Local test credentials for `/email-login`: user `test@eql.com`, password `test`


## Active Technologies
- TypeScript (strict mode) + Expo SDK, React Native Web, Tamagui, Supabase Auth, Expo Router, react-i18nex (001-unified-oauth-auth)
- Supabase (PostgreSQL) + AsyncStorage for session persistence 
  
- TypeScript (strict mode) with React Native Web via Expo SDK + Expo SDK, React Native Web, Tamagui (UI), TanStack Query v5 (data fetching), Zustand v4 (state), Expo Router (navigation), Supabase (backend) (001-dashboard-lesson-list)
- Supabase PostgreSQL for courses/lessons/progress data, AsyncStorage for TanStack Query persistence (001-dashboard-lesson-list)
- SQL (PostgreSQL 15+) + Supabase CLI (004-schema-first-db)
- PostgreSQL via Supabase (004-schema-first-db)

## Recent Changes
- 004-schema-first-db: Added [if applicable, e.g., PostgreSQL, CoreData, files or N/A]
