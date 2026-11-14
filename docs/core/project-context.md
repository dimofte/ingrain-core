---
project_name: 'eql'
user_name: 'BD'
date: '2025-12-22'
architecture_doc: './architecture.md'
---
# Project Context for AI Agents
_This file contains critical rules and patterns that AI agents must follow when implementing code in this project. Focus on unobvious details that agents might otherwise miss._
---
## 🚨 REMOVE BEFORE THE FIRST PRODUCTION DEPLOY

Dev-only surfaces that ship in the bundle today. **Before any production
release, delete them and tell BD what was removed.** If you are preparing a
production build, deploy, or release checklist, treat this list as a blocker —
do not ship with anything on it still present.

| What | Where | Why it must go |
|---|---|---|
| `/test/*` fixture routes | [`src/app/test/sort.tsx`](../../src/app/test/sort.tsx), [`src/app/test/match.tsx`](../../src/app/test/match.tsx) | Hidden manual-QA fixtures for the ordering and matching exercises, with hardcoded content. The whole namespace is also **exempt from `AuthGuard`** ([`src/app/_layout.tsx`](../../src/app/_layout.tsx), the `isPublicFixture` branch) — publicly reachable with no session. Removing it means deleting `src/app/test/`, that branch, and the two specs that drive it: `e2e/tests/lesson-ordering.spec.ts` and `e2e/tests/lesson-matching.spec.ts`. |

**Not on this list, deliberately:** the QA affordances gated on `users.qa_mode`
(today: the skip-lesson control in the lesson player). Unlike the fixture routes,
they are inert for real users — the flag defaults to `false` and is not
client-writable, so only an admin-granted account sees anything. They ship on
purpose. See [`docs/qa/setup.md`](../qa/setup.md) for the admin side and
[`docs/qa/dev_notes.md`](../qa/dev_notes.md) for how to remove the skip-lesson
feature if it outlives its usefulness (the flag itself stays).

---
## Context7 (Required for Technical Work)
For any technical work that involves external libraries/frameworks (planning, implementation, debugging, or technical decisions), use **Context7** to consult up-to-date documentation instead of relying on memory or guesswork.

**Rules**
- Prefer Context7 docs over model memory for API shapes, options, and behavior.
- If docs are unavailable/ambiguous, explicitly state assumptions and choose the safest, most conventional approach.
- If Context7 guidance conflicts with this document, follow this document (and then reconcile/update docs as needed).

**Operational workflow**
1. Resolve the library: `resolve-library-id` (e.g. Expo, React Native, Tamagui, Fastify, Drizzle, TanStack Query, Zustand, Playwright).
2. Read docs: `get-library-docs` with an explicit `topic` (use `mode=code` for APIs/examples, `mode=info` for concepts).
3. Apply decisions/changes with the doc constraints in mind (versions, deprecations, recommended patterns).

## Technology Stack & Versions
| Technology | Version | Notes |
|------------|---------|-------|
| Expo SDK | Latest stable | Use `npx create-expo-stack` for init |
| React Native Web | Latest | Bundled via Metro |
| Tamagui | Latest | Static extraction enabled |
| Fastify | v5 | REST API in `server/` (`/v1/*`) |
| Better Auth | Latest | Email OTP, Google OAuth, bearer sessions (`/api/auth/*`) |
| Drizzle ORM | Latest | Schema + migrations (`server/db/`) |
| PostgreSQL | 17 | Local Docker (port 55432); UpCloud Managed PG in prod |
| TanStack Query | v5 | With AsyncStorage persist |
| Zustand | v4 | Selective Immer middleware |
| TypeScript | Strict mode | No `any` types allowed |
| Playwright | Latest | E2E testing (web) |
---
## Critical Implementation Rules

### 0. Update existing code instead of creating new one, as much as possible
Always try to udpate existing code and add new code only when it really makes sense.

### 1. Query Keys: ALWAYS Use Factory
```typescript
// ✅ CORRECT - Use the factory
import { queryKeys } from '@/lib/queryKeys'
const { data } = useQuery({
  queryKey: queryKeys.lessons.list(courseId),
  queryFn: () => fetchLessons(courseId),
})
// ❌ WRONG - Never hand-write keys
const { data } = useQuery({
  queryKey: ['lessons', 'list', courseId], // BAD!
  ...
})
```
### 2. Test IDs: ALL Interactive Elements Need Them
```tsx
// ✅ CORRECT
<Input data-testid="email-input" />
<Button data-testid="login-button" />
<Card data-testid="option-opt_a" />
// ❌ WRONG - Missing test IDs
<Input placeholder="Email" />
<Button>Login</Button>
```
**Convention:**
- Inputs: `{name}-input`
- Buttons: `{action}-button`
- Options: `option-{id}`
- Feedback: `feedback-{type}`
- Containers: `{component}-container`
### 3. Loading States: Use Standard Components
```tsx
// ✅ CORRECT
import { LoadingSkeleton, Spinner, EmptyState } from '@/components/ui'
if (isPending) return <LoadingSkeleton />
if (!data?.length) return <EmptyState message="No lessons found" />
// ❌ WRONG - Inconsistent loading UI
if (loading) return <Text>Loading...</Text>
```
### 4. Cross-Platform Visual Parity (Web + Mobile)
All visual elements MUST look the same in the web and mobile apps unless a spec explicitly calls out a platform difference.

**Rules**
- Do NOT introduce web-only CSS (`.css`, CSS Modules, `className`-driven styling) for UI.
- Do NOT use DOM-only elements (`div`, `span`, etc) for app UI.
- Use Expo-compatible universal UI: Tamagui + React Native style props/tokens.
- For visual effects, prefer Expo-compatible packages (e.g. `expo-linear-gradient` for gradients).

```tsx
// ❌ WRONG - Web-only CSS / DOM elements
import './hero.css'
export function Hero() {
  return <div className="hero">Hello</div>
}

// ✅ CORRECT - Universal primitives + Expo-compatible packages
import { LinearGradient } from 'expo-linear-gradient'
import { Stack, Text } from 'tamagui'
export function Hero() {
  return (
    <LinearGradient colors={['#111', '#333']}>
      <Stack padding="$4">
        <Text>Hello</Text>
      </Stack>
    </LinearGradient>
  )
}
```

If a design requires a platform-specific implementation, call it out explicitly and get approval before shipping.

### 5. Zustand: Selective Immer Usage
```typescript
// ✅ useSettingsStore - HAS Immer (nested/multi-field state)
import { immer } from 'zustand/middleware/immer'
export const useSettingsStore = create<SettingsState>()(
  immer((set) => ({
    theme: 'system',
    setTheme: (theme) => set((state) => { state.theme = theme }),
  }))
)
// ✅ useAuthStore - NO Immer (flat state)
export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  setSession: (session) => set({ session }),
}))
```
### 6. API Response Format (Fastify `/v1/*`)
```typescript
// ✅ CORRECT - success: the resource itself as JSON (no envelope), or 204 with no body
GET /v1/sections?courseId=…   → 200 [{ id, name, … }]
PUT /v1/me/course-progress/current-topic → 204

// ✅ CORRECT - failure: non-2xx with this body (machine-readable `code`, human `message`)
type ApiErrorBody = { error: { code: string; message: string } }
// e.g. 409 { "error": { "code": "QUEST_CAP_REACHED", "message": "active quest cap reached" } }
```
The app calls the API only through `apiFetch` (`src/lib/api/http.ts`); it turns a failure into an `ApiError` with `status` and `code`. Auth is a bearer token; a `401` signs the user out.

**Google OAuth on native needs a development build, not Expo Go.** The API only redirects back to trusted origins (`TRUSTED_ORIGINS`: web origins + `eql://`). Expo Go's callback is `exp://…`, so `/v1/auth/oauth/start` answers `400 INVALID_REDIRECT`. Test native OAuth in a dev build (`npx expo run:ios` / `run:android`, or an EAS development build), which uses the `eql://` scheme. Email OTP works in Expo Go.
### 7. Component Placement
| Type | Location | Can Import From |
|------|----------|-----------------|
| Primitive UI | `src/components/ui/` | Tamagui only |
| Feature-specific | `src/components/domain/` | `src/components/ui/`, hooks |
| Complex features | `src/features/{name}/` | Everything |
| Data fetching | `src/hooks/` | `src/lib/`, `src/stores/` |
| State | `src/stores/` | Nothing (pure stores) |
### 8. Database Naming
```sql
-- ✅ CORRECT
CREATE TABLE user_progress (
  user_id UUID REFERENCES users(id),
  lesson_id UUID REFERENCES lessons(id),
  completed_at TIMESTAMPTZ
);
-- ❌ WRONG
CREATE TABLE UserProgress (...)      -- PascalCase tables
  UserId UUID ...                    -- PascalCase columns
  completedAt TIMESTAMP              -- camelCase columns
```
---
## Anti-Patterns to Avoid
### ❌ Direct `apiFetch` Calls in Components
```tsx
// ❌ WRONG - API calls in components
function LessonScreen() {
  const [data, setData] = useState()
  useEffect(() => {
    apiFetch('/v1/lessons', { query: { topicId } }).then(setData)
  }, [])
}
// ✅ CORRECT - Use React Query hooks (which call functions in src/lib/api/)
function LessonScreen() {
  const { data } = useLessons(sectionId)
}
```
### ❌ Inline Styles Instead of Tamagui
```tsx
// ❌ WRONG
<View style={{ padding: 16, backgroundColor: '#FF6B6B' }}>
// ✅ CORRECT - Use Tamagui tokens
<View padding="$4" backgroundColor="$sunsetCoral">
```
### ❌ Missing Error Boundaries
```tsx
// ✅ CORRECT - Wrap feature routes
<ErrorBoundary fallback={<ErrorState />}>
  <LessonFlow />
</ErrorBoundary>
```
### ❌ Forgetting Offline Queue
Writes must survive being offline. Register the mutation via `queryClient.setMutationDefaults`
with a `mutationKey` (so a mutation paused while offline can resume with a real `mutationFn`
after an app reload), apply an optimistic cache update in `onMutate`, and let the existing
`PersistQueryClientProvider` persist paused mutations + `resumePausedMutations()` re-send them
on reconnect. See `src/lib/queryClient.tsx` (`completeLesson`) for the reference implementation.
```typescript
// ✅ CORRECT - keyed mutation defaults + optimistic update; persistence/resume is wired
// once in src/lib/queryClient.tsx (PersistQueryClientProvider + onlineManager).
queryClient.setMutationDefaults(queryKeys.mutations.completeLesson(), {
  mutationFn: (data) => completeLesson(data),
  onMutate: async (data) => {
    // Optimistic update of the cached query that drives the UI
    queryClient.setQueryData(key, (old) => advance(old, data))
  },
  onError: (_e, _data, ctx) => {
    // Roll back the optimistic update
    queryClient.setQueryData(key, ctx.previous)
  },
  retry: 3,
})
// Component just observes the keyed mutation:
const { mutate } = useMutation({ mutationKey: queryKeys.mutations.completeLesson() })
```
---
## File Naming Conventions
| Type | Convention | Example |
|------|------------|---------|
| Components | PascalCase | `LessonCard.tsx` |
| Hooks | camelCase with `use` | `useLessons.ts` |
| Stores | camelCase with `use` | `useAuthStore.ts` |
| Utils | camelCase | `helpers.ts` |
| Types | camelCase | `lesson.ts` |
| Tests | Same as source + `.test` | `LessonCard.test.tsx` |
| E2E Tests | kebab-case + `.spec` | `lesson-flow.spec.ts` |
---
## Testing Requirements
### Unit Tests (Jest)
- **Scope**: complicated business logic or utility functions ONLY.
- **Restrictions**: Do NOT unit test React components unless explicitly requested.
- **Location**: Co-located `Filename.test.ts`
### Integration Tests
- Location: `/__tests__/integration/`
- Required for: Multi-component flows (Lesson Engine, Auth)
### E2E Tests (Playwright)
- **Primary Testing Strategy**: E2E tests via Playwright.
- **Location**: `/e2e/tests/`
- **Required for**: All user-facing flows and interactive features.
- **Must run in CI**: Must run in CI before merge (non-blocking).
---
## Performance Rules
1. **Lesson Content**: Always fetch via `get-section-bundle` Edge Function (batches lessons + screens)
2. **Cache**: Set `staleTime: Infinity` for lesson content queries
3. **Images**: Use Expo Image with proper sizing
4. **Bundle**: Check bundle size on PRs (web build)
---
## Accessibility Rules
1. All interactive elements need `accessibilityLabel`
2. All images need `alt` text (via `accessibilityLabel`)
3. Touch targets: minimum 44x44 points
4. Color contrast: WCAG AA (4.5:1 for text)
5. Keyboard navigation must work on web
---
## Quick Reference: Imports
```typescript
// UI Components
import { Button, Card, LoadingSkeleton } from '@/components/ui'
// Domain Components
import { LessonCard, StreakBadge } from '@/components/domain'
// Hooks
import { useLessons, useAuth } from '@/hooks'
// Stores
import { useAuthStore, useSettingsStore } from '@/stores'
// Query Keys
import { queryKeys } from '@/lib/queryKeys'
// API client (only in hooks/lib)
import { apiFetch } from '@/lib/api/http'
// Types
import type { Lesson, Screen } from '@/types/lesson'
```
---
## Database Schema Management

### Schema-First Workflow (Drizzle)

**⚠️ CRITICAL**: The Drizzle schema in `server/db/schema/` is AUTHORITATIVE. Migration files in `server/db/migrations/` are GENERATED ARTIFACTS.

**Workflow to modify the database:**
```bash
1. Edit server/db/schema/*.ts                                  # Change the authoritative source
2. pnpm --filter eql-server exec drizzle-kit generate --name <name>   # Generate the migration
3. Review the generated SQL (see checklist)                    # Verify before applying
4. pnpm api:db && pnpm --filter eql-server db:migrate          # Apply to the local Postgres (port 55432)
5. Update the app types and server code that use the change    # src/types/database.ts is hand-maintained for now (follow-up: infer from Drizzle)
```

**Schema File Organization:**
```
server/db/
├── schema/
│   ├── auth.ts          # Better Auth tables (auth_user, auth_session, …)
│   ├── users.ts         # public.users profile, streaks, per-user progress, mistakes, quests, activities, feedback
│   ├── content.ts       # courses, sections, topics, lessons, screens, quests
│   └── index.ts
├── migrations/          # GENERATED by drizzle-kit (+ meta/)
├── seeds/               # content/ (from the content repo) and e2e/
├── scripts/             # QA SQL scripts (qa-complete-course.sql, qa-reset-progress.sql)
├── migrate.ts           # `db:migrate`
└── seed.ts              # `db:seed -- --content [--e2e]`
```

Authorization is in the API handlers (every `/v1/me/*` query filters by the session user); there are no RLS policies.

### Migration Review Checklist

**ALWAYS check generated migrations for these:**

| Check | Why |
|-------|-----|
| No unexpected DROPs / column type changes? | Destructive changes need extra scrutiny |
| Works with the code that is still running? | `deploy.sh` migrates **before** swapping the container (expand → deploy → contract) |
| Data-bearing changes backfilled? | `NOT NULL` on an existing table needs a default or backfill |
| Indexes included? | Foreign keys and query filters need indexes |
| Custom SQL (indexes, constraints) intact? | drizzle-kit does not generate it; use `drizzle-kit generate --custom`. No business logic, triggers or functions in the DB |

Custom SQL drizzle-kit cannot express (indexes, constraints, e.g. partial-index edge cases) goes in a hand-written custom migration created with `drizzle-kit generate --custom --name <name>`. No business logic, triggers or functions in the DB.

### DO NOT

- Edit generated files in `server/db/migrations/` by hand (use `--custom` for SQL drizzle-kit cannot generate)
- Apply migrations without reviewing them
- Write a migration that breaks the previous release's code (the old container still runs during migration)
- Add a user-data endpoint that does not filter by the session user
- Forget to update the TS types when a table changes (`src/types/database.ts`)

---
## When in Doubt
1. **Use Context7** to verify APIs/patterns against current docs
2. **Check `architecture.md`** for detailed decisions and rationale
3. **Follow existing patterns** in the codebase
4. **Ask** rather than assume
