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
1. Resolve the library: `resolve-library-id` (e.g. Expo, React Native, Tamagui, Supabase, TanStack Query, Zustand, Playwright).
2. Read docs: `get-library-docs` with an explicit `topic` (use `mode=code` for APIs/examples, `mode=info` for concepts).
3. Apply decisions/changes with the doc constraints in mind (versions, deprecations, recommended patterns).

## Technology Stack & Versions
| Technology | Version | Notes |
|------------|---------|-------|
| Expo SDK | Latest stable | Use `npx create-expo-stack` for init |
| React Native Web | Latest | Bundled via Metro |
| Tamagui | Latest | Static extraction enabled |
| Supabase | Latest | Auth + DB + Edge Functions |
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
### 6. API Response Format (Edge Functions)
```typescript
// ✅ CORRECT - All Edge Functions return this shape
type ApiResponse<T> = {
  data: T | null
  error: { code: string; message: string } | null
}
// In Edge Function:
return new Response(JSON.stringify({ data: result, error: null }))
// On error:
return new Response(JSON.stringify({ data: null, error: { code: 'NOT_FOUND', message: '...' } }))
```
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
### ❌ Direct Supabase Calls in Components
```tsx
// ❌ WRONG - API calls in components
function LessonScreen() {
  const [data, setData] = useState()
  useEffect(() => {
    supabase.from('lessons').select().then(setData)
  }, [])
}
// ✅ CORRECT - Use React Query hooks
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
// Supabase (only in hooks/lib)
import { supabase } from '@/lib/supabase'
// Types
import type { Lesson, Screen } from '@/types/lesson'
```
---
## Database Schema Management

### Schema-First Workflow

**⚠️ CRITICAL**: Schema files in `supabase/schemas/` are AUTHORITATIVE. Migration files are GENERATED ARTIFACTS. 

**Workflow to modify the database:**
```bash
1. Edit supabase/schemas/*.sql            # Change the authoritative source
2. If types changed, update src/types/database.ts (`pnpm db:types`)  # Keep the types up to date
3. supabase stop                          # Stop local DB
4. supabase db diff -f <name>             # Generate migration
5. Review migration (see checklist)       # Verify before applying
6. supabase db reset                      # Apply changes
```

**Schema File Organization:**
```
supabase/schemas/
├── extensions.sql       # Extensions (uuid-ossp)
├── tables.sql           # Tables (edit this for new columns/tables)
├── indexes.sql          # Indexes
├── functions.sql        # Functions and RPCs
├── rls-policies.sql     # RLS policies
└── auth-triggers.sql    # Auth triggers (MANUAL - see below)
```

Load order is controlled by `schema_paths` in `supabase/config.toml`.

### Migration Review Checklist

**ALWAYS check generated migrations for these known CLI issues:**

| Check | Why |
|-------|-----|
| Auth triggers present? | CLI misses triggers on `auth.users` |
| RLS policy changes correct? | CLI misses `ALTER POLICY` |
| No unexpected DROPs? | Destructive changes need extra scrutiny |
| Functions complete? | Verify function bodies weren't truncated |
| Indexes included? | Sometimes partial indexes are missed |

### Supabase CLI Caveats

The CLI's `db diff` command has known limitations. These entities are NOT captured:

1. **Auth Triggers**: Triggers on `auth.users` are invisible to diff
2. **Realtime Publications**: Must be managed via manual migrations
3. **ALTER POLICY**: Policy modifications (vs CREATE/DROP) aren't captured
4. **Custom Domains**: Not handled by diff tools
5. **Schema Privileges**: May be incomplete across schemas
6. **View Ownership**: Grants, security invoker not tracked
7. **Column Privileges**: Not captured
8. **Comments**: `COMMENT ON` statements not captured
9. **Partitions**: Not captured
10. **Security Labels**: `SECURITY LABEL` statements not captured
11. **Max Call Stack**: Complex schemas may error (use `--use-pg-schema` flag)

**Workarounds:**
- For auth triggers: Include in schema files with `-- MANUAL` comment; write migrations manually
- For realtime/privileges: Create explicit migration files when needed
- For complex diffs: Try `supabase db diff --use-pg-schema`

### Non-Diffable Entities

These MUST be managed via hand-written migrations (cannot use schema files):
- Triggers on `auth.users` (auth schema)
- Realtime publications
- `ALTER POLICY` statements (policy renames/modifications)
- Custom domains
- Schema privileges
- Security labels
- Comments on objects

### DO NOT

- Edit files in `supabase/migrations/` directly, except for non-diffable entities to fix bugs in the generated migration code
- Run `supabase db diff` without stopping local DB first
- Apply migrations without reviewing them
- Forget RLS policies when adding tables
- Forget to update the DB types in TS when necessary (src/types/database.ts)

---
## When in Doubt
1. **Use Context7** to verify APIs/patterns against current docs
2. **Check `architecture.md`** for detailed decisions and rationale
3. **Follow existing patterns** in the codebase
4. **Ask** rather than assume
