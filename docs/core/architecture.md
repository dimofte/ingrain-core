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
*   **Decision**: Database-First (PostgreSQL JSONB) with Aggressive Caching
*   **Rationale**: Storing questions in the DB allows us to assign stable IDs to every question and answer option. This is critical for:
    1.  **Analytics**: "Which specific question do users fail most?"
    2.  **Adaptive Learning**: "User failed Question ID 123, queue it for review."
    3.  **Content Updates**: Fix typos or adjust difficulty without app store updates.
*   **Performance Mitigation**:
    *   Serve course/section content from the Fastify API (`/v1/sections`, `/v1/topics`, `/v1/lessons`, `/v1/screens`).
    *   Cache this "bundle" on the client using React Query.
    *   Cache-friendly responses; a CDN-served content JSON is a possible later step.
### Authentication & Security
**Authentication Method**
*   **Decision**: Better Auth on the Fastify API (email OTP, Google OAuth), bearer session token for web and native
*   **Rationale**: Self-hosted, one auth system for both clients; the bearer token avoids cookie and CORS problems across origins.
*   **Implementation**:
    *   Sign-in goes through `/api/auth/*`; every data call uses `apiFetch` (`src/lib/api/http.ts`), which adds the token.
    *   Persist the token to `expo-secure-store` (Native) and `localStorage` (Web).
    *   Protect routes using a layout wrapper that checks Auth Store state.
### API & Communication Patterns
**API Design**
*   **Decision**: REST API (`/v1/*`) on Fastify + Drizzle ORM + PostgreSQL 18
*   **Rationale**: One server owns the data and the rules (authorization per session user, quest and streak logic in a transaction). Errors are `{error:{code,message}}`; contract in `docs/specs/plans/2026-11-07-fastify-migration.md`.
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
1.  **Project Baseline**: Expo Router + Tamagui + API client.
2.  **Auth & State**: Set up Zustand + Better Auth session + Secure Store.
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
| User Profile | `GET /v1/me` | Bearer session |
| Lesson Content | `GET /v1/sections`, `/topics`, `/lessons`, `/screens` | Bearer session |
| Progress Updates | `/v1/me/*` | Bearer session, filtered by session user |
| Streak Calculation | `POST /v1/me/lessons/:lessonId/complete` | Bearer session |
**Component Boundaries:**
*   `src/components/ui/` → Knows **nothing** about business logic. Pure UI.
*   `src/components/domain/` → Receives data via props. No direct API calls.
*   `src/features/*/` → Orchestrates hooks + domain components. May call React Query.
**Data Boundaries:**
*   **PostgreSQL (via the API)**: Source of truth for users, courses, lessons, progress.
*   **React Query Cache**: Client-side cache for lesson content (stale for 24h).
*   **Zustand Stores**: In-memory session + offline mutation queue.
*   **AsyncStorage**: Persisted query cache + pending mutations.
### Requirements to Structure Mapping
| Epic | Primary Directories |
|------|---------------------|
| **Epic 1: Foundation** | `src/lib/*`, `src/stores/*`, `server/db/migrations/`, `.github/workflows/` |
| **Epic 2: Auth & Onboarding** | `src/app/(auth)/*`, `src/stores/useAuthStore.ts`, `src/hooks/useAuth.ts` |
| **Epic 3: Lesson Engine** | `src/features/lesson-engine/*`, `src/app/(tabs)/lesson/*`, `src/components/domain/ExerciseFeedback.tsx` |
| **Epic 4: Progress & Engagement** | `src/hooks/useLessonProgress.ts`, `src/lib/queryClient.tsx` (persisted mutations), `src/components/domain/StreakBadge.tsx`, `server/src/` (complete-lesson route) |
| **Epic 5: Practice & Homework** | `src/features/practice-tracker/*`, `src/app/(tabs)/practice.tsx` |
### Integration Points
**Internal Communication:**
*   **Lesson Engine → Progress**: When a user completes a lesson, a TanStack Query mutation (`src/hooks/useLessonProgress.ts`) writes progress; offline writes are queued and replayed via persisted mutations (`src/lib/queryClient.tsx`).
*   **Auth Store → React Query**: On logout, call `queryClient.clear()` to reset cache.
*   **Offline Queue → API**: `useOfflineSync` hook watches network status and replays pending mutations.
**External Integrations:**
*   **Better Auth**: `/api/auth/*` (email OTP, Google OAuth, sign-out), bearer token stored via `src/lib/authStorage.ts`
*   **Fastify API**: `apiFetch('/v1/…')` through functions in `src/lib/api/`

## Testing & CI (Where To Look)

Testing and CI are defined in code/config rather than duplicated in this doc:
- E2E (Playwright): `e2e/` and `.github/workflows/e2e.yml`
- CI pipeline: `.github/workflows/ci.yml`
- Jest config: `jest.config.js`
