# Story 1.5: Set Up Routing with Expo Router

**Status:** ready-for-dev
**Epic:** 1 - Project Foundation & Infrastructure
**Story Key:** 1-5-set-up-basic-routing-with-expo-router

---

## Story

As a developer,
I want to implement routing using Expo Router with auth guards,
So that navigation between screens is set up with proper authentication flow.

---

## Acceptance Criteria

1. **Given** the project has Tamagui and Zustand configured
   **When** I configure Expo Router
   **Then** File-based routing is working with app directory structure

2. **Given** the project structure exists
   **When** I check the root layout
   **Then** Root layout (`_layout.tsx`) wraps all routes with TamaguiProvider and QueryClientProvider

3. **Given** the app structure exists
   **When** I check the route groups
   **Then** Route groups exist: `(auth)/` for login/signup, `(tabs)/` for main authenticated shell

4. **Given** the auth routes exist
   **When** an unauthenticated user accesses protected routes
   **Then** Auth guard redirects unauthenticated users to `(auth)/login`

5. **Given** the tab routes exist
   **When** I check the tab navigation
   **Then** Tab navigation is configured in `(tabs)/_layout.tsx`

6. **Given** all routes are configured
   **When** I check the route files
   **Then** Routes include:
   - `(tabs)/index.tsx` (dashboard)
   - `(tabs)/course/[courseId].tsx` (course detail)
   - `(tabs)/lesson/[lessonId].tsx` (lesson flow)
   - `(tabs)/practice.tsx` (practice tracker)
   - `(tabs)/profile.tsx` (user settings)

7. **Given** the routes are configured
   **When** I test on both web and native
   **Then** Navigation works on both web and native platforms

8. **Given** the routing is complete
   **When** I check interactive elements
   **Then** All interactive elements have `data-testid` attributes for E2E testing

---

## Current Implementation Status

### Already Implemented

The majority of routing infrastructure is already in place from previous stories:

- **Root Layout** (`app/_layout.tsx`): TamaguiProvider, QueryClientProvider, AuthGuard, theme support, auth state listener
- **Entry Redirect** (`app/index.tsx`): Redirects based on authentication state
- **Auth Route Group** (`app/(auth)/`): Stack layout with login.tsx, signup.tsx, onboarding.tsx
- **Tabs Route Group** (`app/(tabs)/`): Tab layout with 4 tabs (Home, Course, Practice, Profile)
- **Dashboard** (`app/(tabs)/index.tsx`): Basic UI with streak card, progress overview
- **Course Navigation** (`app/(tabs)/course/`): Stack layout with index placeholder
- **Practice Screen** (`app/(tabs)/practice.tsx`): Placeholder
- **Profile Screen** (`app/(tabs)/profile.tsx`): Settings, theme toggle, logout functionality
- **Login Screen** (`app/(auth)/login.tsx`): Full implementation with data-testid attributes

### Remaining Work

1. **Create `app/(tabs)/course/[courseId].tsx`** - Dynamic route for course detail view
2. **Create `app/(tabs)/lesson/` folder** - Lesson routing structure
3. **Create `app/(tabs)/lesson/[lessonId].tsx`** - Dynamic route for lesson flow
4. **Add missing `data-testid` attributes** - Ensure all interactive elements have testids
5. **Verify web/native compatibility** - Test navigation on both platforms

---

## Tasks / Subtasks

- [ ] **Task 1: Create Course Detail Route** (AC: #6)
  - [ ] 1.1 Create `app/(tabs)/course/[courseId].tsx` with placeholder UI
  - [ ] 1.2 Add `data-testid="course-detail-container"` to main container
  - [ ] 1.3 Add navigation back to course list
  - [ ] 1.4 Prepare structure for section/lesson list display

- [ ] **Task 2: Create Lesson Route Structure** (AC: #6)
  - [ ] 2.1 Create `app/(tabs)/lesson/` folder
  - [ ] 2.2 Create `app/(tabs)/lesson/_layout.tsx` with Stack navigator (no tabs visible during lesson)
  - [ ] 2.3 Create `app/(tabs)/lesson/[lessonId].tsx` with placeholder UI
  - [ ] 2.4 Add `data-testid="lesson-screen"` to main container
  - [ ] 2.5 Add exit button with `data-testid="exit-lesson-button"`

- [ ] **Task 3: Add Missing data-testid Attributes** (AC: #8)
  - [ ] 3.1 Audit all screens for interactive elements missing testids
  - [ ] 3.2 Add testids to Dashboard (`app/(tabs)/index.tsx`):
    - `data-testid="dashboard-container"`
    - `data-testid="streak-display"` (already has streak-card)
  - [ ] 3.3 Add testids to Course screens:
    - `data-testid="course-list-container"`
    - `data-testid="course-item-{id}"` pattern
  - [ ] 3.4 Add testids to Profile (`app/(tabs)/profile.tsx`):
    - `data-testid="theme-toggle-dark"`
    - `data-testid="theme-toggle-light"`
    - Already has `logout-button`
  - [ ] 3.5 Verify auth screens have complete testid coverage

- [ ] **Task 4: Verify Platform Compatibility** (AC: #7)
  - [ ] 4.1 Test navigation on web (`pnpm start`)
  - [ ] 4.2 Test auth flow: login -> dashboard -> course -> lesson -> back
  - [ ] 4.3 Test tab navigation on web
  - [ ] 4.4 Verify deep linking works (direct URL to route)
  - [ ] 4.5 Document any platform-specific issues

- [ ] **Task 5: Add Route Constants** (Optional Enhancement)
  - [ ] 5.1 Create `constants/routes.ts` with typed route paths
  - [ ] 5.2 Update navigation calls to use constants (improves type safety)

---

## Dev Notes

### Architecture Compliance

**Critical References:**
- [Source: docs/architecture.md#Project-Structure] - Route organization
- [Source: docs/architecture.md#E2E-Testing-Strategy] - data-testid conventions
- [Source: docs/epics.md#Story-1.5] - Original story requirements

**data-testid Naming Convention (MUST follow):**
```
- Inputs: {name}-input (e.g., email-input, password-input)
- Buttons: {action}-button (e.g., login-button, submit-answer)
- Containers: {component}-container (e.g., lesson-screen, dashboard-container)
- Lists: {item}-list, {item}-item-{id}
- Cards: {name}-card (e.g., streak-card, progress-card)
```

### Project Structure

**Current Route Structure:**
```
app/
├── _layout.tsx           # Root layout (providers, auth guard)
├── index.tsx             # Entry redirect
├── (auth)/
│   ├── _layout.tsx       # Auth stack layout
│   ├── login.tsx         # ✅ Complete with testids
│   ├── signup.tsx        # Exists
│   └── onboarding.tsx    # Exists
└── (tabs)/
    ├── _layout.tsx       # Tab navigation (4 tabs)
    ├── index.tsx         # Dashboard (✅ partial testids)
    ├── course/
    │   ├── _layout.tsx   # Course stack
    │   ├── index.tsx     # Course list placeholder
    │   └── [courseId].tsx  # ❌ NEEDS CREATION
    ├── lesson/           # ❌ NEEDS CREATION
    │   ├── _layout.tsx   # Lesson stack (hides tabs)
    │   └── [lessonId].tsx
    ├── practice.tsx      # Placeholder
    └── profile.tsx       # ✅ Has logout-button testid
```

### Technical Requirements

**AuthGuard Pattern (already implemented in root layout):**
```typescript
function AuthGuard({ children }: { children: React.ReactNode }) {
  const segments = useSegments();
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuthStore();

  useEffect(() => {
    if (isLoading) return;
    const inAuthGroup = segments[0] === '(auth)';
    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isLoading, segments]);

  return <>{children}</>;
}
```

**Lesson Layout (hides tab bar):**
The lesson route should use a Stack navigator that hides the tab bar during lesson flow:
```typescript
// app/(tabs)/lesson/_layout.tsx
import { Stack } from 'expo-router';

export default function LessonLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        presentation: 'fullScreenModal', // Hides tabs
      }}
    />
  );
}
```

**Dynamic Route Pattern:**
```typescript
// app/(tabs)/course/[courseId].tsx
import { useLocalSearchParams } from 'expo-router';

export default function CourseDetailScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  // Use courseId to fetch course data
}
```

### Previous Story Intelligence

**From Story 1-4 (Create Core Database Schema):**
- Database schema ready with courses, sections, lessons tables
- Local Supabase instance running
- Types generated in `types/database.ts`
- Query keys defined for courses, lessons in `lib/queryKeys.ts`

**Patterns Established:**
- Tamagui components for UI (YStack, XStack, Card, Button, Text, H1, etc.)
- Zustand stores for state: `useAuthStore`, `useProgressStore`, `useSettingsStore`
- TanStack Query for data fetching with query key factory
- Theme support (light/dark) via `useSettingsStore`

**Existing testid Patterns in Codebase:**
- `data-testid="email-input"` - Login email field
- `data-testid="password-input"` - Login password field
- `data-testid="login-button"` - Login submit button
- `data-testid="error-toast"` - Error message display
- `data-testid="streak-card"` - Dashboard streak card
- `data-testid="continue-learning-button"` - Dashboard CTA
- `data-testid="logout-button"` - Profile logout button

### Git Patterns

Recent commits follow conventional format:
- `feat:` for new features
- `test:` for test additions
- `docs:` for documentation

---

## References

- [Source: docs/architecture.md#Project-Structure] - Expected route organization
- [Source: docs/architecture.md#E2E-Testing-Strategy] - Playwright testing setup
- [Source: docs/architecture.md#Frontend-Architecture] - Component patterns
- [Source: docs/epics.md#Story-1.5] - Original story requirements
- [Source: docs/sprint-artifacts/1-4-create-core-database-schema.md] - Previous story context

---

## Dev Agent Record

### Context Reference

Story context created via `create-story` workflow analyzing:
- `docs/epics.md` (story requirements)
- `docs/architecture.md` (routing patterns, testid conventions)
- `docs/sprint-artifacts/1-4-create-core-database-schema.md` (previous story)
- Existing `app/` directory structure (current implementation state)

### Existing Files Analyzed

- `app/_layout.tsx` - Root layout with providers and AuthGuard
- `app/index.tsx` - Entry redirect based on auth state
- `app/(auth)/_layout.tsx` - Auth stack layout
- `app/(auth)/login.tsx` - Login with full testid coverage
- `app/(tabs)/_layout.tsx` - Tab navigation with 4 tabs
- `app/(tabs)/index.tsx` - Dashboard with partial testids
- `app/(tabs)/course/_layout.tsx` - Course stack layout
- `app/(tabs)/course/index.tsx` - Course list placeholder
- `app/(tabs)/profile.tsx` - Profile with logout functionality
- `app/(tabs)/practice.tsx` - Practice placeholder

### Agent Model Used

Claude Opus 4.5 (claude-opus-4-5-20251101)

### Completion Notes List

- Story file created with comprehensive context from existing implementation
- Identified remaining work: dynamic routes and testid coverage
- All acceptance criteria mapped to specific tasks

### File List

**Files to Create:**
- `app/(tabs)/course/[courseId].tsx` - Course detail dynamic route
- `app/(tabs)/lesson/_layout.tsx` - Lesson stack layout
- `app/(tabs)/lesson/[lessonId].tsx` - Lesson flow dynamic route
- `constants/routes.ts` (optional) - Route path constants

**Files to Update:**
- `app/(tabs)/index.tsx` - Add container testid
- `app/(tabs)/course/index.tsx` - Add list testids
- `app/(tabs)/profile.tsx` - Add theme toggle testids

---

## Change Log

- 2025-12-09: Story file created via create-story workflow
