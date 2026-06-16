# EQL Architecture

This document captures architectural decisions and rationale.

Implementation rules, patterns, conventions, and anti-patterns live in `project-context.md` (same folder) and are intentionally not duplicated here.

## Core Architectural Decisions
### Decision Priority Analysis
**Critical Decisions (Block Implementation):**
*   **Offline Sync Strategy**: TanStack Query + AsyncStorage (with Persist)
*   **Global State Management**: Zustand
*   **Lesson Content Schema**: Hybrid (DB-first with aggressive caching)
**Important Decisions (Shape Architecture):**
*   **Testing Strategy**: Playwright E2E (Primary) + Jest + React Native Testing Library (unit testing only business logic and utility functions)
*   **Analytics**: PostHog (Privacy-friendly, works with Expo)
**Deferred Decisions (Post-MVP):**
*   **Advanced Gamification Engine**: Simple streaks for MVP, complex rules engine later.
*   **Social Features**: Deferred entirely.
### Data Architecture
**Offline Data Strategy**
*   **Decision**: TanStack Query + AsyncStorage (with Persist)
*   **Rationale**: The app is read-heavy (lesson content) with simple write requirements (progress tracking). WatermelonDB is overkill and adds significant complexity (JSI, schema management). React Query's `persist-query-client` allows us to cache lesson content indefinitely for offline access.
*   **Implementation**:
    *   `QueryClient` configured with `staleTime: Infinity` for lesson content.
    *   `AsyncStoragePersister` to save the cache to disk.
    *   **Offline Mutations**: Custom queue using Zustand to store failed progress updates (e.g., "Lesson Completed") and retry them when connection is restored.
**Lesson Content Schema**
*   **Decision**: Database-First (Supabase JSONB) with Aggressive Caching
*   **Rationale**: Storing questions in the DB allows us to assign stable IDs to every question and answer option. This is critical for:
    1.  **Analytics**: "Which specific question do users fail most?"
    2.  **Adaptive Learning**: "User failed Question ID 123, queue it for review."
    3.  **Content Updates**: Fix typos or adjust difficulty without app store updates.
*   **Performance Mitigation**:
    *   Use **Supabase Edge Functions** to fetch and bundle a whole course/section in one request.
    *   Cache this "bundle" on the client using React Query.
    *   Use `Cache-Control` headers on Edge Functions to leverage CDN caching.
### Authentication & Security
**Authentication Method**
*   **Decision**: Supabase Auth (Native + Web)
*   **Rationale**: Built-in, secure, handles JWT refresh automatically.
*   **Implementation**:
    *   Use `supabase-js` client.
    *   Persist session to `expo-secure-store` (Native) and `localStorage` (Web).
    *   Protect routes using a layout wrapper that checks Auth Store state.
### API & Communication Patterns
**API Design**
*   **Decision**: Supabase Client (PostgREST) + Edge Functions
*   **Rationale**: Direct DB access (secured by RLS) is fastest for standard CRUD (User Profile, Progress). Edge Functions are used for complex logic (Lesson Bundling, Streak Calculation) to keep the client light and secure.
### Frontend Architecture
**State Management**
*   **Decision**: Zustand
*   **Rationale**: Simple, unopinionated, and works outside React components (great for auth tokens and async logic).
*   **Stores**:
    *   `useAuthStore`: Session, User Profile.
    *   `useSettingsStore`: Theme, Notifications.
*   **Note**: Lesson progress is *not* held in Zustand. Reads go through TanStack Query, and offline-first completion writes use TanStack Query persisted mutations (`queryClient.setMutationDefaults` + `resumePausedMutations()` in `src/lib/queryClient.tsx`).
**Component Architecture**
*   **Decision**: Atomic Design (Loose)
*   **Library**: Tamagui
*   **Pattern**:
    *   `src/components/ui`: Primitive Tamagui components (Button, Card).
    *   `src/components/domain`: Feature-specific (LessonCard, StreakBadge).
    *   `src/features/`: Grouping complex logic (e.g., `src/features/lesson-engine`).
### Infrastructure & Deployment
**Hosting**
*   **Web**: Vercel (Zero-config for Expo Web).
*   **Native**: EAS Build (Standard for Expo).
**CI/CD**
*   **Decision**: GitHub Actions
*   **Pipeline**:
    *   Lint/Type Check on PR.
    *   Run Tests (Jest) on PR.
    *   Auto-deploy to Vercel Preview on PR.
### Decision Impact Analysis
**Implementation Sequence:**
1.  **Project Baseline**: Expo Router + Tamagui + Supabase.
2.  **Auth & State**: Set up Zustand + Supabase Auth + Secure Store.
3.  **Data Layer**: Configure React Query + Async Storage persistence.
4.  **Lesson Engine**: Build the renderer for DB-driven content.
5.  **Offline Queue**: Implement the mutation queue for progress.
**Cross-Component Dependencies:**
*   **Lesson Engine** depends on **Data Layer** for cached content.
*   **Offline Queue** depends on **State Management** (Zustand) to persist pending actions.
*   **Analytics** depends on **Auth** to identify users.

## Implementation Rules (Source of Truth)

For day-to-day implementation rules (naming, query keys, loading states, testing conventions, file placement, anti-patterns), follow `project-context.md` (same folder). This architecture document intentionally avoids repeating that content.

Concrete configs live in the repo:
- `e2e/playwright.config.ts`
- `.github/workflows/ci.yml`
- `.github/workflows/e2e.yml`
- `jest.config.js`
- `eslint.config.js`

## Project Structure & Boundaries

The repository is the canonical directory structure. For file placement and naming conventions, follow `project-context.md` (same folder).

### Architectural Boundaries
**API Boundaries:**
| Boundary | Access Method | Auth |
|----------|---------------|------|
| User Profile | Supabase Client (PostgREST) | RLS on `user_id` |
| Lesson Content | Edge Function `get-section-bundle` | Public (read-only) |
| Progress Updates | Supabase Client (PostgREST) | RLS on `user_id` |
| Streak Calculation | Edge Function `calculate-streak` | JWT verified |
**Component Boundaries:**
*   `src/components/ui/` → Knows **nothing** about business logic. Pure UI.
*   `src/components/domain/` → Receives data via props. No direct API calls.
*   `src/features/*/` → Orchestrates hooks + domain components. May call React Query.
**Data Boundaries:**
*   **Supabase DB**: Source of truth for users, courses, lessons, progress.
*   **React Query Cache**: Client-side cache for lesson content (stale for 24h).
*   **Zustand Stores**: In-memory session + offline mutation queue.
*   **AsyncStorage**: Persisted query cache + pending mutations.
### Requirements to Structure Mapping
| Epic | Primary Directories |
|------|---------------------|
| **Epic 1: Foundation** | `src/lib/*`, `src/stores/*`, `supabase/migrations/`, `.github/workflows/` |
| **Epic 2: Auth & Onboarding** | `src/app/(auth)/*`, `src/stores/useAuthStore.ts`, `src/hooks/useAuth.ts` |
| **Epic 3: Lesson Engine** | `src/features/lesson-engine/*`, `src/app/(tabs)/lesson/*`, `src/components/domain/ExerciseFeedback.tsx` |
| **Epic 4: Progress & Engagement** | `src/hooks/useLessonProgress.ts`, `src/lib/queryClient.tsx` (persisted mutations), `src/components/domain/StreakBadge.tsx`, `/supabase/functions/calculate-streak/` |
| **Epic 5: Practice & Homework** | `src/features/practice-tracker/*`, `src/app/(tabs)/practice.tsx` |
### Integration Points
**Internal Communication:**
*   **Lesson Engine → Progress**: When a user completes a lesson, a TanStack Query mutation (`src/hooks/useLessonProgress.ts`) writes progress; offline writes are queued and replayed via persisted mutations (`src/lib/queryClient.tsx`).
*   **Auth Store → React Query**: On logout, call `queryClient.clear()` to reset cache.
*   **Offline Queue → Supabase**: `useOfflineSync` hook watches network status and replays pending mutations.
**External Integrations:**
*   **Supabase Auth**: `supabase.auth.signInWithPassword()`, `supabase.auth.onAuthStateChange()`
*   **Supabase Edge Functions**: Invoked via `supabase.functions.invoke('get-section-bundle', { body: { sectionId } })`

## Testing & CI (Where To Look)

Testing and CI are defined in code/config rather than duplicated in this doc:
- E2E (Playwright): `e2e/` and `.github/workflows/e2e.yml`
- CI pipeline: `.github/workflows/ci.yml`
- Jest config: `jest.config.js`
