# Project Context for AI Agents

Project-specific rules that are not obvious from the code. Generic good practice is left out on purpose. For the stack and versions, read `packages/app/package.json` and `packages/api/package.json`. For library APIs, use Context7. When a rule here conflicts with Context7, this file wins.

## Packages
`packages/app` (`@ingrain/app`) and `packages/api` (`@ingrain/api`) are libraries that a host app uses. `example/app` and `example/server` are the example host. The packages know nothing about it: the host sets the course with `configureApp`.
- A screen lives in `packages/app/src/screens/`. The example has one route file per screen that only re-exports it.
- `@/…` means `packages/app/src/…`, also in the example. A host imports the library as `@ingrain/app/…`; the `exports` map in `package.json` is the public interface.
- Do not add accounts, or a feature that needs personal data, to a package. Add a connection point: [`using-the-library.md`](using-the-library.md).
- `example/app/src/app/test/*` are fixture screens for the browser tests. They stay in the example and are not part of the library.

---
## Critical Implementation Rules

### 1. Query Keys: ALWAYS Use Factory
Every TanStack Query key comes from `queryKeys` in `@/lib/queryKeys`. Never write a key array by hand.
```typescript
useQuery({ queryKey: queryKeys.lessons.list(courseId), queryFn: () => fetchLessons(courseId) }) // ✅
useQuery({ queryKey: ['lessons', 'list', courseId], ... })                                       // ❌
```

### 2. Test IDs on Interactive Elements
Every interactive element and screen container gets a `testID` (E2E tests select by it).
Convention: inputs `{name}-input`, buttons `{action}-button`, options `option-{id}`, feedback `feedback-{type}`, containers `{component}-container`.

### 3. Loading States: Use Standard Components
Use `LoadingSkeleton`, `Spinner`, `EmptyState` from `@/components/ui`. No ad-hoc "Loading…" text.

### 4. Cross-Platform Visual Parity (Web + Mobile)
The web and native apps must look the same unless a spec names a platform difference.
- No web-only CSS (`.css`, CSS Modules, `className` styling) and no DOM elements (`div`, `span`) for app UI.
- Use Tamagui + React Native style props and tokens (`packages/app/tamagui.config.ts`); for effects, Expo packages (e.g. `expo-linear-gradient`).
- No inline hex colors or pixel values where a Tamagui token exists.
- On web, the Tamagui `elevation` prop makes shadows nearly invisible: use explicit `shadow*` props.

### 5. Zustand: Immer Only for Nested State
Use the `immer` middleware only for stores with nested or multi-field updates (e.g. `useSettingsStore`). Flat stores (e.g. `useUserStore`) use plain `set`.

### 6. API Calls and Response Format (Fastify `/v1/*`)
- The app calls the API only through `apiFetch` (`packages/app/src/lib/api/http.ts`), and only from functions in `packages/app/src/lib/api/` used by React Query hooks in `packages/app/src/hooks/`. Never from a component.
- Success: the resource as JSON (no envelope), or `204` with no body.
- Failure: non-2xx with `{ error: { code: string; message: string } }` (e.g. `409 QUEST_CAP_REACHED`). `apiFetch` throws an `ApiError` with `status` and `code`.
- Core sends no credentials. A host app adds request headers and handles `401` through `configureApp({ identity })`.

### 7. Component Placement
| Type | Location | Can Import From |
|------|----------|-----------------|
| Primitive UI | `packages/app/src/components/ui/` | Tamagui only |
| Feature-specific | `packages/app/src/components/domain/` | `packages/app/src/components/ui/`, hooks |
| Data fetching | `packages/app/src/hooks/` | `packages/app/src/lib/`, `packages/app/src/stores/` |
| API functions, utils | `packages/app/src/lib/` | `packages/app/src/types/` |
| State | `packages/app/src/stores/` | Nothing (pure stores) |

### 8. Offline Queue for Every Write
Writes must survive being offline and an app restart. Register the mutation with `queryClient.setMutationDefaults` under a `mutationKey` (so a paused mutation can resume with a real `mutationFn` after reload), apply an optimistic update in `onMutate`, and roll back in `onError`. Persistence and `resumePausedMutations()` are wired once (`packages/app/src/lib/queryPersistence.ts`, `packages/app/src/lib/setupOnlineManager.ts`). Keyed writes share the `offline-sync` scope so they go out in order; quest actions send an `Idempotency-Key`. Reference implementation: `completeLesson` in `packages/app/src/lib/queryClient.tsx`.
```typescript
queryClient.setMutationDefaults(queryKeys.mutations.completeLesson(), {
  mutationFn: (data) => completeLesson(data),
  onMutate: async (data) => { /* optimistic setQueryData, return { previous } */ },
  onError: (_e, _data, ctx) => { /* restore ctx.previous */ },
})
// Components only observe the keyed mutation:
const { mutate } = useMutation({ mutationKey: queryKeys.mutations.completeLesson() })
```

### 9. Lesson Content Is Immutable per Session
Lesson structure and screens use `staleTime: Infinity`.

---
## Testing Requirements
- **E2E (Playwright) is the primary strategy.** Every user-facing flow needs a spec in `example/app/e2e/tests/` (kebab-case, `.spec.ts`). E2E runs against the local stack (see root `AGENTS.md`); build the web app first, since E2E serves `dist`.
- **Unit (Jest):** only for non-trivial business logic and utils, co-located as `*.test.ts`. Do not unit-test React components unless asked.
- **Server:** API tests live in `packages/api/test/`.

---
## Database Schema Management

**⚠️ CRITICAL**: The Drizzle schema in `packages/api/db/schema/` is AUTHORITATIVE. Migration files in `packages/api/db/migrations/` are GENERATED ARTIFACTS. What each table is for: [`docs/core/db.md`](db.md).

**Workflow:**
```bash
1. Edit packages/api/db/schema/*.ts
2. pnpm --filter @ingrain/api db:generate --name <name>
3. Review the generated SQL (checklist below)
4. pnpm api:db && pnpm db:migrate        # local Postgres on port 55433
5. Update app types and server code (packages/app/src/types/database.ts is hand-maintained for now)
```

Tables and columns are `snake_case`. Authorization is in the API handlers (every `/v1/me/*` query filters by `request.user.id`); there are no RLS policies, functions or triggers in the DB.

### Migration Review Checklist
| Check | Why |
|-------|-----|
| No unexpected DROPs / column type changes? | Destructive changes need extra scrutiny |
| Works with the code that is still running? | a host migrates **before** it swaps the server (expand → deploy → contract) |
| Data-bearing changes backfilled? | `NOT NULL` on an existing table needs a default or backfill |
| Indexes included? | Foreign keys and query filters need indexes |
| Custom SQL intact? | drizzle-kit does not generate it; use `drizzle-kit generate --custom --name <name>` |

### DO NOT
- Edit generated migrations by hand (use `--custom` for SQL drizzle-kit cannot generate)
- Apply migrations without reviewing them
- Write a migration that breaks the previous release's code
- Add a user-data endpoint that does not filter by `request.user.id`
- Put business logic, triggers or functions in the DB
