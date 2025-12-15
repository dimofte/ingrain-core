## Documentation

1. **`.specify/memory/constitution.md`** - 5 core non-negotiable principles
2. **`docs/project-context.md`** - Critical implementation rules, patterns, anti-patterns
3. **`docs/architecture.md`** - Tech stack, project structure, architectural decisions
4. **`/specs/{epic}/`** - Per-feature specifications (spec.md + plan.md)


## Documentation Priority

```
Constitution → Project Context → Architecture → Feature Specs
```

Legacy BMAD docs (`docs/epics.md`, `docs/PRD.md`) are for reference only, may become partially out of sync.

## Recent Changes
- 002-2-auth: Added TypeScript (tsc), React 19.1, Expo SDK 54 + Expo Router, Tamagui, `@supabase/supabase-js`, TanStack Query v5, Zustand v4

## Active Technologies
- TypeScript (tsc), React 19.1, Expo SDK 54 + Expo Router, Tamagui, `@supabase/supabase-js`, TanStack Query v5, Zustand v4 (002-2-auth)
- Supabase Postgres (server); client storage: `expo-secure-store` (native), `window.localStorage` (web), AsyncStorage for React Query persistence (002-2-auth)
