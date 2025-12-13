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
    *   `useProgressStore`: Optimistic updates for lesson completion.
    *   `useSettingsStore`: Theme, Notifications.
**Component Architecture**
*   **Decision**: Atomic Design (Loose)
*   **Library**: Tamagui
*   **Pattern**:
    *   `components/ui`: Primitive Tamagui components (Button, Card).
    *   `components/domain`: Feature-specific (LessonCard, StreakBadge).
    *   `features/`: Grouping complex logic (e.g., `features/lesson-engine`).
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
1.  **Project Init**: `create-expo-stack` with Tamagui + Supabase.
2.  **Auth & State**: Set up Zustand + Supabase Auth + Secure Store.
3.  **Data Layer**: Configure React Query + Async Storage persistence.
4.  **Lesson Engine**: Build the renderer for DB-driven content.
5.  **Offline Queue**: Implement the mutation queue for progress.
**Cross-Component Dependencies:**
*   **Lesson Engine** depends on **Data Layer** for cached content.
*   **Offline Queue** depends on **State Management** (Zustand) to persist pending actions.
*   **Analytics** depends on **Auth** to identify users.
## Implementation Patterns & Consistency Rules
### Pattern Categories Defined
**Critical Conflict Points Identified:** 12 areas where AI agents could make different choices
### Naming Patterns
**Database Naming (Supabase/PostgreSQL):**
*   Tables: `snake_case`, **plural** (e.g., `users`, `lessons`, `user_progress`)
*   Columns: `snake_case` (e.g., `user_id`, `created_at`, `is_completed`)
*   Foreign Keys: `{singular_table}_id` (e.g., `user_id`, `lesson_id`)
*   Indexes: `idx_{table}_{column}` (e.g., `idx_users_email`)
**API Naming (Supabase Edge Functions):**
*   Function names: `kebab-case` (e.g., `get-lesson-bundle`, `update-progress`)
*   Query params: `snake_case` (matching DB columns)
**Code Naming (TypeScript/React):**
*   Components: `PascalCase` (e.g., `LessonCard.tsx`, `PracticeItem.tsx`)
*   Files: Match component name (e.g., `LessonCard.tsx` not `lesson-card.tsx`)
*   Hooks: `useCamelCase` (e.g., `useAuth`, `useLessonProgress`)
*   Zustand Stores: `use{Feature}Store` (e.g., `useAuthStore`, `useProgressStore`)
*   Variables/Functions: `camelCase` (e.g., `userId`, `handleSubmit`)
*   Constants: `SCREAMING_SNAKE_CASE` (e.g., `API_URL`, `MAX_RETRIES`)
### Structure Patterns
**Project Organization:**
```
/app                    # Expo Router file-based routes
  /(auth)/              # Auth route group
  /(tabs)/              # Main app tab navigation
  _layout.tsx           # Root layout
/components
  /ui                   # Primitive Tamagui components (Button, Card)
  /domain               # Feature-specific (LessonCard, StreakBadge)
/features
  /lesson-engine        # Complex feature logic
  /practice-tracker
/lib
  supabase.ts           # Supabase client init
  queryClient.ts        # TanStack Query config
  queryKeys.ts          # Query key factory (REQUIRED)
/stores                 # Zustand stores
/hooks                  # Custom React hooks
/types                  # TypeScript types/interfaces
/constants              # App-wide constants
/__tests__
  /integration          # Multi-component flow tests
```
**Test Location:**
*   **Unit Tests**: Co-located `Filename.test.ts` for logic/utils ONLY. No component unit tests.
*   **Integration Tests**: `__tests__/integration/` for multi-component flows (e.g., Lesson Engine flow)
*   **E2E Tests**: `/e2e/tests/` using Playwright (Preferred, main testing method).

### Format Patterns
**API Response Format (Edge Functions):**
```typescript
// Success
{ data: T, error: null }
// Error
{ data: null, error: { code: string, message: string } }
```
**Date Format:**
*   In DB: `timestamptz` (ISO 8601)
*   In JSON: ISO 8601 string (e.g., `2025-12-04T13:00:00Z`)
*   In UI: Formatted on display using `date-fns`
**Lesson Content JSONB Schema:**
```json
{
  "type": "multiple_choice_single",
  "question": "What is the first step of active listening?",
  "options": [
    { "id": "opt_a", "text": "Interrupting to clarify" },
    { "id": "opt_b", "text": "Reflecting back what you heard" },
    { "id": "opt_c", "text": "Offering advice immediately" }
  ],
  "correct": "opt_b",
  "explanation": "Reflecting back shows the speaker you understood."
}
```
### Communication Patterns
**Zustand State Updates:**
*   Use **Immer middleware selectively**:
    *   `useProgressStore`, `useSettingsStore` → Use Immer (nested state)
    *   `useAuthStore` → Skip Immer (flat state, simple updates)
*   Actions are methods on the store, named `verb + Noun` (e.g., `setUser`, `markLessonComplete`)
**TanStack Query Keys (REQUIRED: Use Factory):**
```typescript
// lib/queryKeys.ts
export const queryKeys = {
  lessons: {
    all: ['lessons'] as const,
    list: (courseId: string) => ['lessons', 'list', { courseId }] as const,
    detail: (lessonId: string) => ['lessons', 'detail', lessonId] as const,
  },
  user: {
    progress: (userId: string) => ['user', 'progress', userId] as const,
  },
}
```
**Error Handling:**
*   All async functions use `try/catch`
*   Errors surfaced via React Query's `error` state or Zustand's error slice
*   User-facing errors: Toast notification (Tamagui Toast)
*   Dev errors: `console.error` + optional Sentry (future)
### Process Patterns
**Loading States (REQUIRED: Standard Components):**
*   `<LoadingSkeleton />` — For initial data fetching (matches content shape)
*   `<Spinner />` — For mutations/actions (e.g., "Submitting answer")
*   `<EmptyState message="..." />` — When query returns no data
**Authentication Flow:**
1.  App loads → check `useAuthStore.session`
2.  If session exists → redirect to `/(tabs)`
3.  If no session → show `/(auth)/login`
4.  On login success → `useAuthStore.setSession(session)`
5.  Supabase `onAuthStateChange` listener syncs session
### Enforcement Guidelines
**All AI Agents MUST:**
1.  Follow the naming conventions above without deviation
2.  Place new components in `/components/ui` or `/components/domain` appropriately
3.  Create E2E tests in `/e2e/tests/` for new features (primary testing strategy)
4.  Do NOT write unit tests for components unless asked.
5.  Use the `queryKeys` factory for ALL React Query keys
6.  Use the standard loading components (`LoadingSkeleton`, `Spinner`, `EmptyState`)
7.  Use the standard API response wrapper format in all Edge Functions
### Pattern Examples
**Good Examples:**
```typescript
// ✅ Correct query key usage
const { data } = useQuery({
  queryKey: queryKeys.lessons.list(courseId),
  queryFn: () => fetchLessons(courseId),
})
// ✅ Correct loading state
if (isPending) return <LoadingSkeleton />
if (!data?.length) return <EmptyState message="No lessons found" />
```
**Anti-Patterns:**
```typescript
// ❌ Manual query keys (will cause cache misses)
const { data } = useQuery({
  queryKey: ['lessons', 'list', courseId], // BAD: Use factory!
  ...
})
// ❌ Inconsistent loading UI
if (loading) return <Text>Loading...</Text> // BAD: Use <LoadingSkeleton />
```
## Project Structure & Boundaries
### Complete Project Directory Structure
```
eql-ui/
├── README.md
├── package.json
├── tsconfig.json
├── app.json                           # Expo configuration
├── expo-env.d.ts
├── tamagui.config.ts                  # Tamagui theme tokens (Sunset Coral)
├── metro.config.js                    # Metro bundler config
├── babel.config.js
├── .env.local                         # Local environment variables
├── .env.example                       # Template for environment
├── .gitignore
├── .prettierrc
├── .eslintrc.js
│
├── .github/
│   └── workflows/
│       ├── ci.yml                     # Lint, test, type-check on PR
│       └── deploy-preview.yml         # Deploy to Vercel on PR
│
├── app/                               # Expo Router file-based routes
│   ├── _layout.tsx                    # Root layout (TamaguiProvider, QueryClient)
│   ├── index.tsx                      # Entry redirect (to /login or /dashboard)
│   │
│   ├── (auth)/                        # Unauthenticated routes
│   │   ├── _layout.tsx
│   │   ├── login.tsx
│   │   ├── signup.tsx
│   │   └── onboarding.tsx
│   │
│   └── (tabs)/                        # Main authenticated shell
│       ├── _layout.tsx                # Tab navigation
│       ├── index.tsx                  # Dashboard (home)
│       ├── course/
│       │   ├── [courseId].tsx         # Course detail
│       │   └── section/
│       │       └── [sectionId].tsx    # Section (list of lessons)
│       ├── lesson/
│       │   └── [lessonId].tsx         # Lesson flow (screen-by-screen)
│       ├── practice.tsx               # Homework / practice tracker
│       └── profile.tsx                # User settings / profile
│
├── components/
│   ├── ui/                            # Primitive Tamagui components
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── LoadingSkeleton.tsx        # Standard loading component
│   │   ├── Spinner.tsx                # Standard mutation loader
│   │   ├── EmptyState.tsx             # Standard "no data" component
│   │   └── Toast.tsx
│   │
│   └── domain/                        # Feature-specific components
│       ├── LessonCard.tsx
│       ├── SectionProgress.tsx
│       ├── StreakBadge.tsx
│       ├── HomeworkItem.tsx
│       ├── ExerciseFeedback.tsx
│       └── ProgressRing.tsx
│
├── features/
│   ├── lesson-engine/                 # Core lesson flow logic
│   │   ├── LessonFlow.tsx             # Screen-by-screen container
│   │   ├── screens/                   # Each screen type renderer
│   │   │   ├── InfoScreen.tsx
│   │   │   ├── MultipleChoiceSingle.tsx
│   │   │   ├── MultipleChoiceMulti.tsx
│   │   │   ├── OrderingScreen.tsx
│   │   │   └── MatchingScreen.tsx
│   │   ├── useLessonProgress.ts       # Hook for tracking progress
│   │   └── lessonEngine.utils.ts
│   │
│   └── practice-tracker/              # Homework / real-world practice
│       ├── PracticeSelector.tsx
│       ├── PracticeLog.tsx
│       └── usePractice.ts
│
├── lib/
│   ├── supabase.ts                    # Supabase client init
│   ├── queryClient.ts                 # TanStack Query config + persist
│   ├── queryKeys.ts                   # Query key factory (REQUIRED)
│   └── storage.ts                     # AsyncStorage / SecureStore helpers
│
├── stores/                            # Zustand stores
│   ├── useAuthStore.ts                # Session, user profile (no Immer)
│   ├── useProgressStore.ts            # Lesson completion, offline queue (Immer)
│   └── useSettingsStore.ts            # Theme, notification prefs (Immer)
│
├── hooks/
│   ├── useAuth.ts                     # Auth state + methods
│   ├── useLessons.ts                  # Fetch lessons via React Query
│   ├── useCourse.ts                   # Fetch course data
│   └── useOfflineSync.ts              # Retry queued mutations
│
├── types/
│   ├── database.ts                    # Supabase generated types
│   ├── lesson.ts                      # Lesson, Screen, Exercise types
│   ├── progress.ts                    # UserProgress, Streak types
│   └── api.ts                         # API response wrapper types
│
├── constants/
│   ├── routes.ts                      # Route path constants
│   └── config.ts                      # App-wide config (API URLs, etc.)
│
├── __tests__/
│   └── integration/
│       ├── lesson-flow.test.tsx       # Full lesson engine flow
│       └── auth-flow.test.tsx         # Login → Dashboard flow
│
├── supabase/
│   ├── migrations/
│   │   └── 00001_initial_schema.sql   # Core tables
│   └── functions/
│       ├── get-section-bundle/        # Edge Function: fetch lessons + screens
│       │   └── index.ts
│       └── calculate-streak/          # Edge Function: daily streak calc
│           └── index.ts
│
└── public/                            # Web static assets
    ├── favicon.ico
    ├── manifest.json                  # PWA manifest
    └── icons/
        ├── icon-192.png
        └── icon-512.png
```
### Architectural Boundaries
**API Boundaries:**
| Boundary | Access Method | Auth |
|----------|---------------|------|
| User Profile | Supabase Client (PostgREST) | RLS on `user_id` |
| Lesson Content | Edge Function `get-section-bundle` | Public (read-only) |
| Progress Updates | Supabase Client (PostgREST) | RLS on `user_id` |
| Streak Calculation | Edge Function `calculate-streak` | JWT verified |
**Component Boundaries:**
*   `/components/ui/` → Knows **nothing** about business logic. Pure UI.
*   `/components/domain/` → Receives data via props. No direct API calls.
*   `/features/*/` → Orchestrates hooks + domain components. May call React Query.
**Data Boundaries:**
*   **Supabase DB**: Source of truth for users, courses, lessons, progress.
*   **React Query Cache**: Client-side cache for lesson content (stale for 24h).
*   **Zustand Stores**: In-memory session + offline mutation queue.
*   **AsyncStorage**: Persisted query cache + pending mutations.
### Requirements to Structure Mapping
| Epic | Primary Directories |
|------|---------------------|
| **Epic 1: Foundation** | `/lib/*`, `/stores/*`, `supabase/migrations/`, `.github/workflows/` |
| **Epic 2: Auth & Onboarding** | `/app/(auth)/*`, `/stores/useAuthStore.ts`, `/hooks/useAuth.ts` |
| **Epic 3: Lesson Engine** | `/features/lesson-engine/*`, `/app/(tabs)/lesson/*`, `/components/domain/ExerciseFeedback.tsx` |
| **Epic 4: Progress & Engagement** | `/stores/useProgressStore.ts`, `/components/domain/StreakBadge.tsx`, `/supabase/functions/calculate-streak/` |
| **Epic 5: Practice & Homework** | `/features/practice-tracker/*`, `/app/(tabs)/practice.tsx` |
### Integration Points
**Internal Communication:**
*   **Lesson Engine → Progress Store**: When user completes a screen, `useProgressStore.markScreenComplete(screenId)` is called.
*   **Auth Store → React Query**: On logout, call `queryClient.clear()` to reset cache.
*   **Offline Queue → Supabase**: `useOfflineSync` hook watches network status and replays pending mutations.
**External Integrations:**
*   **Supabase Auth**: `supabase.auth.signInWithPassword()`, `supabase.auth.onAuthStateChange()`
*   **Supabase Edge Functions**: Invoked via `supabase.functions.invoke('get-section-bundle', { body: { sectionId } })`
## E2E Testing Strategy
### Testing Framework Decisions
**Web E2E (MVP):**
*   **Framework**: Playwright
*   **Rationale**: Best-in-class for web testing, excellent DX, built-in trace viewer, CI-friendly.
*   **Scope**: All critical user flows (Auth, Lesson Engine, Practice Tracker).
**Mobile E2E (Post-MVP):**
*   **Framework**: Maestro
*   **Rationale**: Purpose-built for React Native, YAML-based flows, integrates with EAS.
*   **Scope**: Native-specific interactions, gesture testing.
### E2E Project Structure Addition
```
eql-ui/
├── e2e/                               # Playwright E2E tests (web)
│   ├── playwright.config.ts           # Playwright configuration
│   ├── auth.setup.ts                  # Auth state setup (storage state)
│   ├── fixtures/
│   │   └── test-user.ts               # Test user credentials
│   ├── tests/
│   │   ├── auth/
│   │   │   ├── login.spec.ts
│   │   │   ├── signup.spec.ts
│   │   │   └── logout.spec.ts
│   │   ├── lesson/
│   │   │   ├── lesson-flow.spec.ts    # Complete lesson navigation
│   │   │   ├── multiple-choice.spec.ts
│   │   │   ├── ordering.spec.ts
│   │   │   └── matching.spec.ts
│   │   ├── practice/
│   │   │   └── practice-tracker.spec.ts
│   │   └── navigation/
│   │       └── course-navigation.spec.ts
│   └── utils/
│       └── helpers.ts                 # Shared test utilities
│
├── maestro/                           # Maestro E2E tests (mobile, post-MVP)
│   ├── flows/
│   │   ├── auth/
│   │   │   └── login.yaml
│   │   └── lesson/
│   │       └── complete-lesson.yaml
│   └── config.yaml
```
### GitHub Actions: Playwright CI
```yaml
# .github/workflows/e2e.yml
name: E2E Tests (Playwright)
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - name: Install dependencies
        run: npm ci
      - name: Install Playwright browsers
        run: npx playwright install --with-deps chromium
      - name: Build web app
        run: npx expo export --platform web
      - name: Run Playwright tests
        run: npx playwright test
        env:
          EXPO_PUBLIC_SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          EXPO_PUBLIC_SUPABASE_ANON_KEY: ${{ secrets.SUPABASE_ANON_KEY }}
      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 7
```
### Playwright Configuration
```typescript
// e2e/playwright.config.ts
import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:8081',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'Mobile Safari', use: { ...devices['iPhone 13'] } },
  ],
  webServer: {
    command: 'npx expo start --web --no-dev',
    url: 'http://localhost:8081',
    reuseExistingServer: !process.env.CI,
  },
})
```
### E2E Test Examples
**Login Flow Test:**
```typescript
// e2e/tests/auth/login.spec.ts
import { test, expect } from '@playwright/test'
test.describe('Authentication', () => {
  test('user can log in with valid credentials', async ({ page }) => {
    await page.goto('/login')
    
    await page.fill('[data-testid="email-input"]', 'test@example.com')
    await page.fill('[data-testid="password-input"]', 'testpassword123')
    await page.click('[data-testid="login-button"]')
    
    await expect(page).toHaveURL(/.*dashboard/)
    await expect(page.getByTestId('welcome-message')).toBeVisible()
  })
  test('shows error for invalid credentials', async ({ page }) => {
    await page.goto('/login')
    
    await page.fill('[data-testid="email-input"]', 'wrong@example.com')
    await page.fill('[data-testid="password-input"]', 'wrongpassword')
    await page.click('[data-testid="login-button"]')
    
    await expect(page.getByTestId('error-toast')).toContainText('Invalid credentials')
  })
})
```
**Lesson Flow Test:**
```typescript
// e2e/tests/lesson/lesson-flow.spec.ts
import { test, expect } from '@playwright/test'
test.describe('Lesson Engine', () => {
  test.use({ storageState: 'e2e/.auth/user.json' }) // Pre-authenticated
  test('user completes a multiple choice lesson screen', async ({ page }) => {
    await page.goto('/lesson/lesson-1')
    
    // Wait for lesson content to load
    await expect(page.getByTestId('lesson-screen')).toBeVisible()
    
    // Select an answer
    await page.click('[data-testid="option-opt_b"]')
    await page.click('[data-testid="submit-answer"]')
    
    // Verify feedback
    await expect(page.getByTestId('feedback-correct')).toBeVisible()
    
    // Continue to next screen
    await page.click('[data-testid="continue-button"]')
    await expect(page.getByTestId('lesson-screen')).toBeVisible()
  })
})
```
### Testing Data-TestID Convention
**All interactive elements MUST have `data-testid` attributes:**
*   Inputs: `{name}-input` (e.g., `email-input`, `password-input`)
*   Buttons: `{action}-button` (e.g., `login-button`, `submit-answer`)
*   Options: `option-{id}` (e.g., `option-opt_a`, `option-opt_b`)
*   Feedback: `feedback-{type}` (e.g., `feedback-correct`, `feedback-incorrect`)
*   Containers: `{component}-container` (e.g., `lesson-screen`, `practice-log`)
---
## Architecture Validation Results
### Coherence Validation ✅
**Decision Compatibility:**
| Technology | Version | Compatible With |
|------------|---------|-----------------|
| Expo SDK | Latest | React Native Web, Tamagui, Expo Router |
| React Native Web | Latest | Expo, Tamagui (via Metro config) |
| Tamagui | Latest | Expo, React Native Web (static extraction) |
| Supabase | Latest | Expo (via supabase-js), SecureStore |
| TanStack Query | v5 | React 18, AsyncStorage persistence |
| Zustand | v4 | React 18, Immer (selective) |
| Playwright | Latest | Expo Web, GitHub Actions |
*   **No conflicts detected.** All technologies are commonly used together in production.
**Pattern Consistency:**
*   Naming conventions (snake_case DB, PascalCase components) are consistent.
*   Query key factory enforces consistency across all data fetching.
*   `data-testid` convention enables reliable E2E selectors.
**Structure Alignment:**
*   `/features/lesson-engine/` directly supports Epic 3.
*   `/e2e/` structure mirrors app structure for easy test discovery.
*   CI pipelines cover lint, unit tests, AND E2E tests.
---
### Requirements Coverage Validation ✅
**Epic Coverage:**
| Epic | Covered? | E2E Tests |
|------|----------|-----------|
| Epic 1: Foundation | ✅ | CI pipeline validates |
| Epic 2: Auth & Onboarding | ✅ | `e2e/tests/auth/*` |
| Epic 3: Lesson Engine | ✅ | `e2e/tests/lesson/*` |
| Epic 4: Progress & Engagement | ✅ | Covered in lesson flow tests |
| Epic 5: Practice & Homework | ✅ | `e2e/tests/practice/*` |
**Non-Functional Requirements:**
| NFR | Covered? | How |
|-----|----------|-----|
| Offline First | ✅ | React Query persist, Zustand queue |
| Performance | ✅ | Edge Function bundling, caching |
| Security | ✅ | Supabase RLS, JWT verification |
| PWA | ✅ | `/public/manifest.json` |
| Testability | ✅ | Playwright (MVP), Maestro (post-MVP) |
---
### Implementation Readiness Validation ✅
**Decision Completeness:**
*   ✅ All critical decisions documented with rationale.
*   ✅ E2E testing strategy with examples included.
*   ✅ `data-testid` convention defined for reliable selectors.
**Structure Completeness:**
*   ✅ Complete directory tree (60+ files/folders including `/e2e/`).
*   ✅ GitHub Actions workflow for Playwright CI.
*   ✅ Playwright config with mobile viewport testing.
**Pattern Completeness:**
*   ✅ E2E test patterns with auth setup.
*   ✅ Lesson flow test examples.
*   ✅ Error case testing covered.
---
### Gap Analysis Results
**Critical Gaps:** None.
**Important Gaps (Addressed):**
*   ✅ E2E testing: Added Playwright (MVP) + Maestro (post-MVP).
*   ✅ GitHub Actions: Added `e2e.yml` workflow.
*   ✅ Test IDs: Defined `data-testid` convention.
**Nice-to-Have (Post-MVP):**
*   Storybook for component documentation.
*   Visual regression testing (Playwright screenshots).
*   Sentry for production error tracking.
---
### Architecture Completeness Checklist
**✅ Requirements Analysis**
- [x] Project context thoroughly analyzed
- [x] Scale and complexity assessed (Medium-High)
- [x] Technical constraints identified
- [x] Cross-cutting concerns mapped
**✅ Architectural Decisions**
- [x] Critical decisions documented with versions
- [x] Technology stack fully specified
- [x] Integration patterns defined
- [x] Performance considerations addressed
**✅ Implementation Patterns**
- [x] Naming conventions established
- [x] Structure patterns defined
- [x] Communication patterns specified
- [x] Process patterns documented
- [x] Testing patterns defined (`data-testid`)
**✅ Project Structure**
- [x] Complete directory structure defined (60+ items)
- [x] Component boundaries established
- [x] Integration points mapped
- [x] E2E test structure defined
**✅ Testing Strategy**
- [x] Unit tests: Jest (Business Logic Only)
- [x] Integration tests: `__tests__/integration/`
- [x] E2E tests (Web): Playwright (Primary testing method)
- [x] E2E tests (Mobile): Maestro (post-MVP)
- [x] CI pipeline: GitHub Actions with Playwright
---
### Architecture Readiness Assessment
**Overall Status:** ✅ **READY FOR IMPLEMENTATION**
**Confidence Level:** **High**
**Key Strengths:**
*   Clear separation of concerns (UI, domain, features, lib, stores).
*   Offline-first architecture with explicit sync strategy.
*   Adaptive learning enabled by DB-first content with stable IDs.
*   Comprehensive E2E testing from day one.
*   CI pipeline validates quality gates.
**Areas for Future Enhancement:**
*   Add Maestro E2E tests when targeting native builds.
*   Add visual regression testing.
*   Consider Sentry for production error tracking.
---
### Implementation Handoff
**AI Agent Guidelines:**
1.  Follow all architectural decisions exactly as documented.
2.  Use implementation patterns consistently (especially `queryKeys` factory).
3.  Respect project structure and boundaries.
4.  Add `data-testid` attributes to ALL interactive elements.
5.  Write Playwright tests for new user-facing features.
6.  Refer to this document for all architectural questions.
**First Implementation Priority:**
```bash
npx create-expo-stack@latest eql-ui --expo-router --tamagui --supabase
```
**Next Steps:**
1.  Initialize project with `create-expo-stack`.
2.  Set up Playwright in `/e2e/`.
3.  Add GitHub Actions workflows (CI + E2E).
4.  Create Supabase project and run initial migration.
5.  Implement Epic 1 (Foundation) stories.
