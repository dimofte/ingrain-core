# Tasks: Dashboard and Lesson List Screens

**Input**: Design documents from `/specs/001-dashboard-lesson-list/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

**Tests**: E2E tests are REQUIRED per Constitution Rule I. E2E tests will be written as part of each user story implementation.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

This is a React Native Web application with the following structure:
- **Screens**: `app/(tabs)/` (Expo Router file-based routing)
- **Components**: `components/ui/` (primitives), `components/domain/` (feature-specific)
- **Hooks**: `hooks/` (data fetching with TanStack Query)
- **Types**: `types/` (TypeScript definitions)
- **Tests**: `e2e/tests/` (Playwright E2E tests)
- **Database**: `supabase/migrations/` (schema migrations), `supabase/seed.sql` (local-only seed data)

---

## Post-Review Changes (2025-12-22)

These were the only remaining coding tasks after code review; everything else in this feature is implemented.
Any remaining unchecked items below are verification/QA tasks (not coding).

- [X] T091 Move local test data out of `supabase/migrations/` into `supabase/seed.sql` (keep structural/schema changes in migrations)
- [X] T092 Update dashboard current lesson fetching to use `user_course_progress.current_lesson_id` (avoid `user_lesson_progress` reads for dashboard)

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and foundational structure updates

- [X] T001 [P] Update query keys factory in lib/queryKeys.ts with dashboard, lessons, progress, and practice keys
- [X] T002 [P] Create TypeScript types in types/dashboard.ts for Dashboard, DashboardStats, DashboardData
- [X] T003 [P] Create TypeScript types in types/lesson.ts for LessonStatus, LessonWithStatus, LessonListData
- [X] T004 Create local seed script for test data in `supabase/seed.sql`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T005 Seed database with test data: Provide idempotent local seed script in `supabase/seed.sql`
- [X] T006 [P] Create base UI components (if missing): LoadingSkeleton in components/ui/LoadingSkeleton.tsx
- [X] T007 [P] Create base UI components (if missing): EmptyState in components/ui/EmptyState.tsx
- [X] T008 [P] Create base UI components (if missing): Verify Button, Card components exist in components/ui/

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - View Dashboard Overview (Priority: P1) 🎯 MVP

**Goal**: Display dashboard screen with current lesson, practice item, and progress stats

**Independent Test**: Launch app → Dashboard loads with hero card, practice section, and footer stats → Can view all dashboard information without errors

### Implementation for User Story 1

- [X] T009 [P] [US1] Create useDashboard hook in hooks/useDashboard.ts with useQueries for parallel data fetching
- [X] T010 [P] [US1] Create fetchCurrentLesson function in hooks/useDashboard.ts
- [X] T011 [P] [US1] Create fetchCurrentPractice function in hooks/useDashboard.ts
- [X] T012 [P] [US1] Create fetchDashboardStats function in hooks/useDashboard.ts
- [X] T013 [P] [US1] Create DashboardHero component in components/domain/DashboardHero.tsx (displays lesson card with title, description, "Continue Learning" label)
- [X] T014 [P] [US1] Create PracticeCard component in components/domain/PracticeCard.tsx (handles both practice item display and "Add Practice" button)
- [X] T015 [P] [US1] Create ProgressFooter component in components/domain/ProgressFooter.tsx (conditionally shows streak if >= 1, always shows completion %)
- [X] T016 [US1] Implement Dashboard screen in app/(tabs)/index.tsx using useDashboard hook and domain components
- [X] T017 [US1] Add data-testid attributes to all interactive elements in Dashboard screen for E2E testing
- [X] T018 [US1] Handle loading state in Dashboard screen with LoadingSkeleton component
- [X] T019 [US1] Handle empty state in Dashboard screen (no practice items) with EmptyState or "Add Practice" button

### E2E Tests for User Story 1

- [X] T020 [US1] Create E2E test file in e2e/tests/dashboard-lesson-list.spec.ts with test suite for User Story 1
- [X] T021 [US1] Write E2E test: "displays dashboard with current lesson" - verify hero card visible with correct data
- [X] T022 [US1] Write E2E test: "displays practice section" - verify practice card or "Add Practice" button visible
- [X] T023 [US1] Write E2E test: "displays footer statistics" - verify streak (if >= 1) and completion % visible
- [X] T024 [US1] Write E2E test: "handles no practice items edge case" - verify "Add Practice" button shows when no practice
- [X] T025 [US1] Write E2E test: "hides streak when 0 days" - verify streak not displayed when user has 0 streak days

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently. Dashboard loads with all required information in <2 seconds.

---

## Phase 4: User Story 2 - Navigate to Lesson List (Priority: P1)

**Goal**: Display lesson list screen with all lessons showing correct status indicators, enable navigation between dashboard and lesson list

**Independent Test**: From dashboard, click hero card → Navigate to lesson list → See all lessons with status tags and colored borders → Click back button → Return to dashboard

### Implementation for User Story 2

- [X] T026 [P] [US2] Create useLessonList hook in hooks/useLessonList.ts with lesson status computation logic
- [X] T027 [P] [US2] Implement computeLessonStatus function in hooks/useLessonList.ts (derives completed/up-next/locked from progress data)
- [X] T028 [P] [US2] Create LessonListHeader component in components/domain/LessonListHeader.tsx (back button + course title)
- [X] T029 [P] [US2] Create LessonCard component in components/domain/LessonCard.tsx (displays lesson with status tag, colored border, NO click expansion yet)
- [X] T030 [US2] Implement Lesson List screen in app/(tabs)/lessons/index.tsx using useLessonList hook
- [X] T031 [US2] Add navigation from Dashboard hero card to Lesson List in app/(tabs)/index.tsx (router.push('/lessons'))
- [X] T032 [US2] Add back navigation from Lesson List to Dashboard in app/(tabs)/lessons/index.tsx (router.back())
- [X] T033 [US2] Apply status-based styling to LessonCard: green border for completed, terracotta for up-next, neutral for locked
- [X] T034 [US2] Add data-testid attributes to all interactive elements in Lesson List screen for E2E testing
- [X] T035 [US2] Handle loading state in Lesson List screen with LoadingSkeleton component
- [X] T036 [US2] Handle empty state in Lesson List screen (no lessons) with EmptyState component

### E2E Tests for User Story 2

- [X] T037 [US2] Write E2E test: "navigates from dashboard to lesson list" - click hero card, verify URL and lesson list visible
- [X] T038 [US2] Write E2E test: "displays lesson list header" - verify back button and course title "Active Listening" visible
- [X] T039 [US2] Write E2E test: "displays completed lessons with green border" - verify completed lessons have correct styling
- [X] T040 [US2] Write E2E test: "displays up next lesson with terracotta border" - verify up next lesson has correct styling
- [X] T041 [US2] Write E2E test: "displays locked lessons with neutral border" - verify locked lessons have correct styling
- [X] T042 [US2] Write E2E test: "navigates back from lesson list to dashboard" - click back button, verify URL and dashboard visible
- [X] T043 [US2] Write E2E test: "handles all lessons completed edge case" - verify no "Up Next" lesson, all show "Completed"

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently. Users can navigate between dashboard and lesson list with correct status indicators in <2 seconds.

---

## Phase 5: User Story 3 - Interact with Lessons on Click (Priority: P2)

**Goal**: Enable click-to-expand interaction on lesson cards revealing START/REVIEW buttons with smooth animations

**Independent Test**: On lesson list, click a lesson card → Status tag fades out, card expands, button appears → Click different card → First card collapses, new card expands → Click button → Navigate to lesson content

### Implementation for User Story 3

- [X] T044 [P] [US3] Update LessonCard component in components/domain/LessonCard.tsx to support click expansion with Tamagui animations
- [X] T045 [P] [US3] Add card expansion state management to Lesson List screen in app/(tabs)/lessons/index.tsx (track expandedLessonId)
- [X] T046 [US3] Implement single-card-expansion logic in Lesson List screen: clicking new card collapses previous
- [X] T047 [US3] Implement "click outside CTA doesn't collapse" logic in LessonCard component
- [X] T048 [US3] Add START button reveal for "up-next" lessons in LessonCard component
- [X] T049 [US3] Add REVIEW button reveal for "completed" lessons in LessonCard component
- [X] T050 [US3] Ensure locked lessons have no click interaction in LessonCard component
- [X] T051 [US3] Implement smooth transitions (status tag fade out, content move up, button fade in) using Tamagui animation="quick"
- [X] T052 [US3] Ensure card height expands properly to accommodate button with proper spacing
- [X] T053 [US3] Create lesson content stub screen in app/(tabs)/lessons/[id].tsx with back button navigation
- [X] T054 [US3] Add navigation from START/REVIEW buttons to lesson content screen in LessonCard component
- [X] T055 [US3] Add data-testid attributes to START and REVIEW buttons for E2E testing
- [ ] T056 [US3] Verify transition timing is <300ms per success criteria SC-005

### E2E Tests for User Story 3

- [X] T057 [US3] Write E2E test: "expands completed lesson card on click" - click completed card, verify "Completed" tag fades and "REVIEW" button appears
- [X] T058 [US3] Write E2E test: "expands up next lesson card on click" - click up next card, verify "Up Next" tag fades and "START" button appears
- [X] T059 [US3] Write E2E test: "locked lesson does not expand" - click locked card, verify no changes occur
- [X] T060 [US3] Write E2E test: "single card expansion" - expand one card, click another, verify first collapses and second expands
- [X] T061 [US3] Write E2E test: "expanded card stays expanded when clicked outside button" - expand card, click card area outside button, verify card stays expanded
- [X] T062 [US3] Write E2E test: "START button navigates to lesson content" - expand up next card, click START button, verify navigation to lesson screen
- [X] T063 [US3] Write E2E test: "REVIEW button navigates to lesson content" - expand completed card, click REVIEW button, verify navigation to lesson screen
- [X] T064 [US3] Write E2E test: "lesson content has back navigation" - navigate to lesson, click back button, verify return to lesson list
- [X] T065 [US3] Write E2E test: "all lessons completed show REVIEW buttons" - complete all lessons scenario, verify all cards show REVIEW when clicked

**Checkpoint**: All P1 and P2 user stories should now be independently functional. Users can interact with lesson cards and navigate to lesson content with smooth <300ms transitions.

---

## Phase 6: User Story 4 - View Test Data (Priority: P1)

**Goal**: Verify database is seeded with realistic test data for testing and demonstration

**Independent Test**: Query database tables → Verify Active Listening course exists → Verify 5+ lessons with varied states → Verify user progress, practice items, and streak data exist

### Implementation for User Story 4

- [X] T066 [US4] Verify local seed script created in T004 includes: 1 Active Listening course with title and description
- [X] T067 [US4] Verify local seed script includes: 5+ lessons with sequential sequence_order and varied titles/descriptions
- [X] T068 [US4] Verify local seed script includes: 2-3 user_progress records with completion timestamps (varied dates)
- [X] T069 [US4] Verify local seed script includes: 1 current practice item with practice_count = 3 and is_current = true
- [X] T070 [US4] Verify local seed script includes: 1 user_streak record with streak_days = 7 and recent last_practice_date
- [X] T071 [US4] Verify local seed script calculates realistic course completion % (e.g., 34% if 2 of 6 lessons completed)

### Manual Verification for User Story 4

- [ ] T072 [US4] Run `pnpm supabase db reset` (runs `supabase/seed.sql`) and verify courses table contains "Active Listening"
- [ ] T073 [US4] Query lessons table and verify at least 5 lessons in correct sequence order
- [ ] T074 [US4] Query user_progress table and verify 2-3 completed lessons with timestamps
- [ ] T075 [US4] View dashboard and verify practice item displays with "Practiced 3× this week"
- [ ] T076 [US4] View dashboard and verify footer shows "7 days" streak and realistic completion percentage
- [ ] T077 [US4] View lesson list and verify lessons show correct states: completed, up next, locked

**Checkpoint**: Test data is complete and realistic. All screens can be manually tested with actual data.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [X] T078 [P] Update docs/epics.md to reflect current implementation per FR-027
- [ ] T079 [P] Verify all UI elements match design specifications in docs/design/design.html per FR-025
- [ ] T080 [P] Test responsive design on mobile, tablet, and desktop viewports per SC-009
- [ ] T081 [P] Verify dashboard loads in <2 seconds per SC-002
- [ ] T082 [P] Verify lesson list loads in <2 seconds per SC-003
- [ ] T083 [P] Verify card expansion transitions complete in <300ms per SC-005
- [ ] T084 [P] Verify back navigation completes in <500ms per SC-006
- [X] T085 [P] Run all E2E tests and ensure 100% pass rate
- [X] T086 Code cleanup: Remove any console.logs, ensure proper error handling
- [X] T087 Accessibility audit: Verify all interactive elements have proper accessibility labels
- [ ] T088 Performance optimization: Verify TanStack Query caching working correctly with staleTime: Infinity for lessons
- [ ] T089 Run full manual testing checklist from quickstart.md
- [ ] T090 Update sprint-status.yaml to mark User Story 1, 2, 3, 4 as complete

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup (T001-T004) completion - BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational (T005-T008) completion
- **User Story 2 (Phase 4)**: Depends on Foundational (T005-T008) completion - Can run in parallel with US1
- **User Story 3 (Phase 5)**: Depends on US2 (T026-T043) completion (requires LessonCard component from US2)
- **User Story 4 (Phase 6)**: Depends on Foundational (T005) completion - Can run in parallel with US1/US2/US3
- **Polish (Phase 7)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational (Phase 2) - No dependencies on US1 (can run in parallel)
- **User Story 3 (P2)**: Depends on User Story 2 (needs LessonCard component) - Cannot run in parallel with US2
- **User Story 4 (P1)**: Can start after Foundational (Phase 2) - Independent of US1/US2/US3

### Within Each User Story

- Models/Types before hooks
- Hooks before components
- Components before screens
- Screens before E2E tests
- E2E tests can run after screen implementation complete
- All tasks marked [P] within a story can run in parallel

### Parallel Opportunities

**Setup Phase**:
- T001, T002, T003 can run in parallel (different files)

**Foundational Phase**:
- T006, T007, T008 can run in parallel (different files)

**User Story 1**:
- T009, T010, T011, T012 can run in parallel (different functions in same file)
- T013, T014, T015 can run in parallel (different component files)

**User Story 2**:
- T026, T027 can run in parallel (different functions in same file)
- T028, T029 can run in parallel (different component files)
- US2 can run in parallel with US1 (different screens, no dependencies)

**User Story 3**:
- T044, T045 can run in parallel (if expanding LessonCard and updating screen separately)

**User Story 4**:
- All verification tasks (T066-T071) can run in parallel
- US4 can run in parallel with US1, US2, US3 (different focus areas)

**Polish Phase**:
- Most tasks (T078-T084, T086-T088) can run in parallel (different validation/documentation areas)

---

## Parallel Example: User Story 1 (Dashboard)

```bash
# Launch all hook functions for User Story 1 together:
Task: "Create useDashboard hook in hooks/useDashboard.ts"
Task: "Create fetchCurrentLesson function in hooks/useDashboard.ts"
Task: "Create fetchCurrentPractice function in hooks/useDashboard.ts"
Task: "Create fetchDashboardStats function in hooks/useDashboard.ts"

# Launch all domain components for User Story 1 together:
Task: "Create DashboardHero component in components/domain/DashboardHero.tsx"
Task: "Create PracticeCard component in components/domain/PracticeCard.tsx"
Task: "Create ProgressFooter component in components/domain/ProgressFooter.tsx"
```

## Parallel Example: User Story 2 (Lesson List)

```bash
# Launch all domain components for User Story 2 together:
Task: "Create LessonListHeader component in components/domain/LessonListHeader.tsx"
Task: "Create LessonCard component in components/domain/LessonCard.tsx"
```

---

## Implementation Strategy

### MVP First (User Stories 1 & 2 Only)

1. Complete Phase 1: Setup (T001-T004)
2. Complete Phase 2: Foundational (T005-T008) - CRITICAL, blocks all stories
3. Complete Phase 3: User Story 1 - Dashboard (T009-T025)
4. **VALIDATE**: Test User Story 1 independently with E2E tests
5. Complete Phase 4: User Story 2 - Lesson List (T026-T043)
6. **VALIDATE**: Test User Story 2 independently with E2E tests
7. **STOP and DEMO**: MVP ready! Users can view dashboard and navigate to lesson list
8. Optionally add User Story 3 (interactions) and User Story 4 (test data validation)

### Incremental Delivery

1. **Foundation** (T001-T008) → Database seeded, types created, base components ready
2. **Add Dashboard** (T009-T025) → Test independently → Users can view their learning status
3. **Add Lesson List** (T026-T043) → Test independently → Users can browse and navigate lessons
4. **Add Interactions** (T044-T065) → Test independently → Users can expand cards and navigate to lessons
5. **Validate Data** (T066-T077) → Test independently → Test data is complete and realistic
6. **Polish** (T078-T090) → Cross-cutting improvements and documentation updates

Each phase adds value without breaking previous functionality.

### Parallel Team Strategy

With multiple developers:

1. **Team completes Setup + Foundational together** (T001-T008)
2. Once Foundational is done:
   - **Developer A**: User Story 1 - Dashboard (T009-T025)
   - **Developer B**: User Story 2 - Lesson List (T026-T043)
   - **Developer C**: User Story 4 - Test Data Validation (T066-T077)
3. After US1 and US2 complete:
   - **Developer A**: User Story 3 - Interactions (T044-T065) (depends on US2's LessonCard)
   - **Developer B**: Begin Polish tasks (T078-T090)
4. All developers collaborate on final E2E test validation and polish

---

## Task Summary

**Total Tasks**: 90 tasks

**Tasks by User Story**:
- Setup: 4 tasks (T001-T004)
- Foundational: 4 tasks (T005-T008)
- User Story 1 (Dashboard): 17 tasks (T009-T025)
- User Story 2 (Lesson List): 18 tasks (T026-T043)
- User Story 3 (Interactions): 22 tasks (T044-T065)
- User Story 4 (Test Data): 12 tasks (T066-T077)
- Polish: 13 tasks (T078-T090)

**Parallel Opportunities**: 32 tasks marked with [P] can run in parallel

**Independent Test Criteria Met**: Each user story has clear independent test criteria

**Suggested MVP Scope**: User Story 1 (Dashboard) + User Story 2 (Lesson List) = 17 + 18 = 35 tasks for fully functional MVP

**Format Validation**: ✅ All tasks follow checklist format (checkbox, ID, labels, file paths)

---

## Notes

- [P] tasks = different files, no dependencies within phase
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- E2E tests written AFTER screen implementation (not TDD approach)
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Constitution compliance: E2E tests required, query keys factory used, offline-first architecture, component boundaries respected, loading states standardized
