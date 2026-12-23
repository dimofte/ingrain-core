# Ingrain Core Architecture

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
    *   **Offline Mutations**: keyed TanStack mutations (`setMutationDefaults`) with optimistic updates; paused mutations are persisted with the cache and resumed on reconnect, in order (one `offline-sync` scope). Quest actions carry an `Idempotency-Key` so a re-send applies once.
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
### Identity and Personal Data
*   **Decision**: no accounts in core. The API runs on one built-in local profile; a host app passes its own `Identity` to `createApi` and `configureApp`.
*   **Rationale**: core can be public and run on any computer without personal data. Sign-in, its tables and its mail stay in the host.
*   **Implementation**:
    *   `requireUser` sets `request.user = { id }` before every `/v1` route. Handlers filter by that id.
    *   The local profile refuses to start with `NODE_ENV=production`, and the example server listens on `127.0.0.1`.
    *   Logs contain no IP address, credentials or query values.
    *   The web app serves its own fonts, so the browser contacts the app and its API only.
### API & Communication Patterns
**API Design**
*   **Decision**: REST API (`/v1/*`) on Fastify + Drizzle ORM + PostgreSQL 18
*   **Rationale**: One server owns the data and the rules (authorization per user, quest and streak logic in a transaction). Errors are `{error:{code,message}}`.
### Frontend Architecture
**State Management**
*   **Decision**: Zustand
*   **Rationale**: Simple, unopinionated, and works outside React components (e.g. in the API client).
*   **Stores**:
    *   `useUserStore`: the current user's id.
    *   `useSettingsStore`: Theme, Notifications.
*   **Note**: Lesson progress is *not* held in Zustand. Reads go through TanStack Query, and offline-first completion writes use TanStack Query persisted mutations (`queryClient.setMutationDefaults` + `resumePausedMutations()`; see `packages/app/src/lib/queryClient.tsx` and `packages/app/src/lib/queryPersistence.ts`).
**Component Architecture**
*   **Decision**: Atomic Design (Loose)
*   **Library**: Tamagui
*   **Pattern**:
    *   `packages/app/src/components/ui`: Primitive Tamagui components (Button, Card).
    *   `packages/app/src/components/domain`: Feature-specific (LessonCard, StreakBadge).
### Infrastructure & Deployment
Core has no deployment. The example runs locally; a host app brings its own hosting.
**CI**: GitHub Actions, `.github/workflows/ci.yml`: lint, types, unit tests, API tests and Chromium browser tests on each push.
## Implementation Rules (Source of Truth)

For day-to-day implementation rules (naming, query keys, loading states, testing conventions, file placement, anti-patterns), follow `project-context.md` (same folder). This architecture document intentionally avoids repeating that content.

Concrete configs live in the repo:
- `example/app/e2e/playwright.config.ts`
- `.github/workflows/ci.yml`
- `packages/app/jest.config.js`
- `packages/app/eslint.config.js`

## Project Structure & Boundaries

The repository is the canonical directory structure. For file placement and naming conventions, follow `project-context.md` (same folder).

### Architectural Boundaries
**API Boundaries:**
| Boundary | Access Method | Auth |
|----------|---------------|------|
| User Profile | `GET /v1/me` | Identity |
| Lesson Content | `GET /v1/sections`, `/topics`, `/lessons`, `/screens` | Identity |
| Progress Updates | `/v1/me/*` | Identity, filtered by user id |
| Streak Calculation | `POST /v1/me/lessons/:lessonId/complete` | Identity |
**Component Boundaries:**
*   `packages/app/src/components/ui/` → Knows **nothing** about business logic. Pure UI.
*   `packages/app/src/components/domain/` → Receives data via props. No direct API calls.
**Data Boundaries:**
*   **PostgreSQL (via the API)**: Source of truth for users, courses, lessons, progress.
*   **React Query Cache**: Client-side cache; lesson content never goes stale in a session (`staleTime: Infinity`), persisted for 72h.
*   **Zustand Stores**: Client UI state and the user's id (no data cache, no write queue).
*   **AsyncStorage**: Persisted query cache + pending mutations.
### Feature to Directory Map
| Feature | App | API |
|---------|-----|-----|
| Identity | `packages/app/src/configureApp.ts`, `packages/app/src/stores/useUserStore.ts` | `packages/api/src/identity.ts` |
| Dashboard | `packages/app/src/screens/DashboardScreen.tsx`, `packages/app/src/components/domain/dashboard/`, `packages/app/src/hooks/useDashboard.ts` | `packages/api/src/me/` |
| Lesson list & pacing | `packages/app/src/screens/LessonListScreen.tsx`, `packages/app/src/components/domain/lesson-list/`, `packages/app/src/hooks/usePacing.ts` | `packages/api/src/content/` |
| Lesson player & exercises | `packages/app/src/components/domain/lesson/` | `packages/api/src/content/`, `packages/api/src/mistakes/` |
| Progress & completion | `packages/app/src/hooks/useLessonProgress.ts`, `packages/app/src/lib/queryClient.tsx` (persisted mutations) | `packages/api/src/progress/` |
| Quests | `packages/app/src/screens/QuestsScreen.tsx`, `packages/app/src/components/domain/quests/`, `packages/app/src/hooks/useQuests.ts` | `packages/api/src/quests/` |
### Integration Points
**Internal Communication:**
*   **Lesson Engine → Progress**: When a user completes a lesson, a TanStack Query mutation (`packages/app/src/hooks/useLessonProgress.ts`) writes progress; offline writes are queued and replayed via persisted mutations (`packages/app/src/lib/queryClient.tsx`).
*   **User change**: `clearLocalData()` clears the query cache and the stored settings; a host calls it on sign-out.
*   **Offline Queue → API**: TanStack `onlineManager` + `resumePausedMutations()` replay pending writes on reconnect (`packages/app/src/lib/setupOnlineManager.ts`, `packages/app/src/lib/queryPersistence.ts`).
**External Integrations:**
*   **Fastify API**: `apiFetch('/v1/…')` through functions in `packages/app/src/lib/api/`

## Testing & CI (Where To Look)

Testing and CI are defined in code/config rather than duplicated in this doc:
- E2E (Playwright): `example/app/e2e/` and `.github/workflows/ci.yml`
- CI pipeline: `.github/workflows/ci.yml`
- Jest config: `packages/app/jest.config.js`
