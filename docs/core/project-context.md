# Project Context for AI Agents

Project-specific rules that are not obvious from the code. Generic good practice is left out on purpose. For the stack and versions, read `client/package.json` and `server/package.json`. For library APIs, use Context7. When a rule here conflicts with Context7, this file wins.

---
## 🚨 REMOVE BEFORE THE FIRST PRODUCTION DEPLOY

Dev-only surfaces that ship in the bundle today. **Before any production
release, delete them and tell BD what was removed.** If you are preparing a
production build, deploy, or release checklist, treat this list as a blocker —
do not ship with anything on it still present.

| What | Where | Why it must go |
|---|---|---|
| `/test/*` fixture routes | [`client/src/app/test/sort.tsx`](../../client/src/app/test/sort.tsx), [`client/src/app/test/match.tsx`](../../client/src/app/test/match.tsx) | Hidden manual-QA fixtures for the ordering and matching exercises, with hardcoded content. The whole namespace is also **exempt from `AuthGuard`** ([`client/src/app/_layout.tsx`](../../client/src/app/_layout.tsx), the `isPublicFixture` branch) — publicly reachable with no session. Removing it means deleting `client/src/app/test/`, that branch, and the two specs that drive it: `client/e2e/tests/lesson-ordering.spec.ts` and `client/e2e/tests/lesson-matching.spec.ts`. |

**Not on this list, deliberately:** the QA affordances gated on `users.qa_mode`
(today: the skip-lesson control in the lesson player). They are inert for real
users — the flag defaults to `false` and is not client-writable. They ship on
purpose. See [`docs/ops/qa-setup.md`](../ops/qa-setup.md) and
[`docs/ops/qa-dev-notes.md`](../ops/qa-dev-notes.md).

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
- Use Tamagui + React Native style props and tokens (`client/tamagui.config.ts`); for effects, Expo packages (e.g. `expo-linear-gradient`).
- No inline hex colors or pixel values where a Tamagui token exists.
- On web, the Tamagui `elevation` prop makes shadows nearly invisible: use explicit `shadow*` props.

### 5. Zustand: Immer Only for Nested State
Use the `immer` middleware only for stores with nested or multi-field updates (e.g. `useSettingsStore`). Flat stores (e.g. `useAuthStore`) use plain `set`.

### 6. API Calls and Response Format (Fastify `/v1/*`)
- The app calls the API only through `apiFetch` (`client/src/lib/api/http.ts`), and only from functions in `client/src/lib/api/` used by React Query hooks in `client/src/hooks/`. Never from a component.
- Success: the resource as JSON (no envelope), or `204` with no body.
- Failure: non-2xx with `{ error: { code: string; message: string } }` (e.g. `409 QUEST_CAP_REACHED`). `apiFetch` throws an `ApiError` with `status` and `code`.
- Auth is a bearer token; a `401` signs the user out.

**Google OAuth on native needs a development build, not Expo Go.** The API redirects only to trusted origins (`TRUSTED_ORIGINS`: web origins + `eql://`). Expo Go's callback is `exp://…`, so `/v1/auth/oauth/start` answers `400 INVALID_REDIRECT`. Test native OAuth in a dev build (`npx expo run:ios` / `run:android`, or an EAS development build). Email OTP works in Expo Go.

### 7. Component Placement
| Type | Location | Can Import From |
|------|----------|-----------------|
| Primitive UI | `client/src/components/ui/` | Tamagui only |
| Feature-specific | `client/src/components/domain/` | `client/src/components/ui/`, hooks |
| Data fetching | `client/src/hooks/` | `client/src/lib/`, `client/src/stores/` |
| API functions, utils | `client/src/lib/` | `client/src/types/` |
| State | `client/src/stores/` | Nothing (pure stores) |

### 8. Offline Queue for Every Write
Writes must survive being offline and an app restart. Register the mutation with `queryClient.setMutationDefaults` under a `mutationKey` (so a paused mutation can resume with a real `mutationFn` after reload), apply an optimistic update in `onMutate`, and roll back in `onError`. Persistence and `resumePausedMutations()` are wired once (`client/src/lib/queryPersistence.ts`, `client/src/lib/setupOnlineManager.ts`). Keyed writes share the `offline-sync` scope so they go out in order; quest actions send an `Idempotency-Key`. Reference implementation: `completeLesson` in `client/src/lib/queryClient.tsx`.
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
- **E2E (Playwright) is the primary strategy.** Every user-facing flow needs a spec in `client/e2e/tests/` (kebab-case, `.spec.ts`). E2E runs against the local stack (see root `AGENTS.md`); build the web app first, since E2E serves `dist`.
- **Unit (Jest):** only for non-trivial business logic and utils, co-located as `*.test.ts`. Do not unit-test React components unless asked.
- **Server:** API tests live in `server/test/`.

---
## Database Schema Management

**⚠️ CRITICAL**: The Drizzle schema in `server/db/schema/` is AUTHORITATIVE. Migration files in `server/db/migrations/` are GENERATED ARTIFACTS. What each table is for: [`docs/core/db.md`](db.md).

**Workflow:**
```bash
1. Edit server/db/schema/*.ts
2. pnpm --filter eql-server exec drizzle-kit generate --name <name>
3. Review the generated SQL (checklist below)
4. pnpm api:db && pnpm --filter eql-server db:migrate        # local Postgres on port 55432
5. Update app types and server code (client/src/types/database.ts is hand-maintained for now)
```

Tables and columns are `snake_case`. Authorization is in the API handlers (every `/v1/me/*` query filters by the session user); there are no RLS policies, functions or triggers in the DB.

### Migration Review Checklist
| Check | Why |
|-------|-----|
| No unexpected DROPs / column type changes? | Destructive changes need extra scrutiny |
| Works with the code that is still running? | `deploy.sh` migrates **before** swapping the container (expand → deploy → contract) |
| Data-bearing changes backfilled? | `NOT NULL` on an existing table needs a default or backfill |
| Indexes included? | Foreign keys and query filters need indexes |
| Custom SQL intact? | drizzle-kit does not generate it; use `drizzle-kit generate --custom --name <name>` |

### DO NOT
- Edit generated migrations by hand (use `--custom` for SQL drizzle-kit cannot generate)
- Apply migrations without reviewing them
- Write a migration that breaks the previous release's code
- Add a user-data endpoint that does not filter by the session user
- Put business logic, triggers or functions in the DB
