## Documentation

1. **`.specify/memory/constitution.md`** - 5 core non-negotiable principles
2. **`docs/project-context.md`** - Critical implementation rules, patterns, anti-patterns
3. **`docs/architecture.md`** - Tech stack, project structure, architectural decisions
4. **`docs/epics.md`** — Broad initial requirements, organized in epics and stories (may be overidden by per-feature specs)
5. **`docs/specs/{epic}/`** - Per-feature specifications (spec.md + plan.md)


## Documentation Priority

```
Constitution → Project Context → Architecture → Feature Specs → Epics
```

## Local testing via browser
Added hidden email login page at `/email-login` for local development testing (email/password only).
Local test credentials for `/email-login`: user `test@eql.com`, password `test`


## Active Technologies
- TypeScript (tsc), React 19.1, Expo SDK 54 + Expo Router, Tamagui, `@supabase/supabase-js`, TanStack Query v5, Zustand v4 (002-2-auth)
- Supabase Postgres (server); client storage: `expo-secure-store` (native), `window.localStorage` (web), AsyncStorage for React Query persistence (002-2-auth)
