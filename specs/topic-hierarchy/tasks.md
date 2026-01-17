# Tasks: Course Topic Hierarchy Reorganization

**Input**: Design documents from `/specs/topic-hierarchy/`
**Prerequisites**: plan.md, spec.md, data-model.md, contracts/data-layer.ts, research.md, quickstart.md

**Tests**: E2E tests included as specified in plan.md (Phase 5).

**Organization**: Tasks grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4, US5)
- Exact file paths included in descriptions

## Path Conventions

- Database schema: `supabase/schemas/*.sql`
- TypeScript types: `types/*.ts`
- API functions: `lib/api/*.ts`
- Hooks: `hooks/*.ts`
- Components: `components/domain/*.tsx`
- Pages: `app/(tabs)/*.tsx`
- E2E tests: `e2e/tests/*.spec.ts`

---

## Phase 1: Setup

**Purpose**: Verify prerequisites and prepare for implementation

- [ ] T001 Review existing mock components in `components/domain/lesson-list-mock/` to understand current structure
- [ ] T002 [P] Review existing `hooks/useLessonList.ts` to understand current data flow
- [ ] T003 [P] Review existing `hooks/useDashboard.ts` to understand dashboard data structure

---

## Phase 2: Foundational (Database & Types)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**CRITICAL**: No user story work can begin until this phase is complete

### Database Schema

- [ ] T004 Add `topics` table to `supabase/schemas/tables.sql` with columns: id (UUID PK), section_id (FK), name, description, order, created_at
- [ ] T005 Modify `lessons` table in `supabase/schemas/tables.sql`: change FK from section_id to topic_id, remove description and duration_minutes columns, rename lesson_order to order
- [ ] T006 Add `current_topic_id` column to `user_course_progress` table in `supabase/schemas/tables.sql`
- [ ] T007 [P] Add RLS policy for topics table in `supabase/schemas/rls-policies.sql`
- [ ] T008 [P] Add index `idx_topics_section_id` in `supabase/schemas/indexes.sql`
- [ ] T009 [P] Update index from `idx_lessons_section_id` to `idx_lessons_topic_id` in `supabase/schemas/indexes.sql`
- [ ] T010 Restructure seed data with topics in `supabase/seed.sql` (group existing lessons under topic records)
- [ ] T011 Generate migration with `supabase db diff -f add-topics-table`
- [ ] T012 Apply schema changes with `supabase db reset` and verify seed data loads

### TypeScript Types

- [ ] T013 Regenerate database types with `pnpm db:types` to update `types/database.ts`
- [ ] T014 [P] Create `types/topic.ts` with Topic, TopicStatus, TopicWithLessons types per contracts/data-layer.ts
- [ ] T015 [P] Create `types/section.ts` with Section, SectionStatus, SectionWithTopics types per contracts/data-layer.ts
- [ ] T016 Update `types/lesson.ts` to use topic_id instead of section_id, add LessonStatus and LessonWithStatus types

### Query Keys Factory

- [ ] T017 Add `topics` namespace to `lib/queryKeys.ts` with keys: all, bySection(sectionId), current(courseId, userId)
- [ ] T018 Add `courses.structure(courseId, userId)` key to `lib/queryKeys.ts`

**Checkpoint**: Database schema applied, types generated, query keys ready. User story implementation can now begin.

---

## Phase 3: User Story 1 - View Organized Lesson List with Topics (Priority: P1)

**Goal**: Learners can view the lesson list organized by sections and topics with expand/collapse behavior

**Independent Test**: Navigate to lesson list page, verify topics display within sections, expand/collapse works, progress dots show

### Data Layer for US1

- [ ] T019 [US1] Create `lib/api/topics.ts` with fetchTopicsForSection and fetchLessonsForTopic functions
- [ ] T020 [US1] Add fetchCourseStructure function to `lib/api/topics.ts` that joins sections → topics → lessons with status computation
- [ ] T021 [US1] Create `hooks/useCourseStructure.ts` that returns SectionWithTopics[] with computed statuses using queryKeys.courses.structure

### Component Refactoring for US1

- [ ] T022 [P] [US1] Rename types in `components/domain/lesson-list-mock/mockData.ts`: Lesson→Topic, SubLesson→Lesson, LessonStatus→TopicStatus, SubLessonStatus→LessonStatus
- [ ] T023 [P] [US1] Rename `components/domain/lesson-list-mock/LessonCardMock.tsx` to `TopicCard.tsx` and update internal references
- [ ] T024 [P] [US1] Rename `components/domain/lesson-list-mock/SubLessonItem.tsx` to `LessonItem.tsx` and update internal references
- [ ] T025 [US1] Update `components/domain/lesson-list-mock/index.ts` exports to use new component names (TopicCard, LessonItem)
- [ ] T026 [US1] Update `components/domain/lesson-list-mock/StatusDots.tsx` to use LessonWithStatus type from contracts

### Page Integration for US1

- [ ] T027 [US1] Update `app/(tabs)/lessons/index.tsx` to use useCourseStructure hook instead of useLessonList
- [ ] T028 [US1] Wire TopicCard components into lesson list page with sections rendering from useCourseStructure data
- [ ] T029 [US1] Implement auto-scroll to active topic card on page load in `app/(tabs)/lessons/index.tsx`
- [ ] T030 [US1] Verify back button in `components/domain/lesson-list/LessonListHeader.tsx` navigates to dashboard (FR-017)
- [ ] T031 [US1] Delete superseded `hooks/useLessonList.ts` (replaced by useCourseStructure)
- [ ] T032 [US1] Delete superseded `components/domain/lesson-list/` directory
- [ ] T033 [US1] Rename `components/domain/lesson-list-mock/` to `components/domain/lesson-list/` (mock becomes production) and update all imports across codebase

**Checkpoint**: Lesson list displays sections → topics → lessons with correct expand/collapse behavior and progress dots

---

## Phase 4: User Story 2 - Track Progress Through Topics (Priority: P1)

**Goal**: Lesson completion updates progress, topic completion unlocks next topic

**Independent Test**: Complete a lesson, verify progress updates on topic card, complete all lessons in topic, verify topic marked complete and next topic unlocks

### Data Layer for US2

- [ ] T034 [US2] Update `lib/api/progress.ts` to include current_topic_id in fetchUserCourseProgress
- [ ] T035 [US2] Add updateCurrentTopic function to `lib/api/progress.ts` for updating user's current position
- [ ] T036 [US2] Update `hooks/useLessonProgress.ts` to add topicId to CompleteLessonParams and invalidate topic queries on completion
- [ ] T037 [US2] Implement topic completion logic: when all lessons complete, mark topic complete and update current_topic_id to next topic

### Progress Computation for US2

- [ ] T038 [P] [US2] Create progress calculation utilities in `lib/utils/progressCalculations.ts`: calculateSectionProgress, calculateTopicProgress, calculateCourseProgressPercent per contracts
- [ ] T039 [US2] Integrate progress calculations into useCourseStructure hook for status computation

**Checkpoint**: Completing lessons updates progress, topics unlock sequentially, section progress updates correctly

---

## Phase 5: User Story 3 - View Course Progress on Dashboard (Priority: P2)

**Goal**: Dashboard shows visual progress indicator under hero card with section completion bars

**Independent Test**: Load dashboard, verify progress bar shows correct section segments (green/gradient/grey)

### Components for US3

- [ ] T040 [P] [US3] Create `components/domain/progress/SectionProgressBar.tsx` with props per contracts: sections array, currentSectionProgress, testID
- [ ] T041 [US3] Implement gradient logic in SectionProgressBar: completed=green, current=gradient (solid + 30% gradient), locked=grey

### Page Integration for US3

- [ ] T042 [US3] Create `components/domain/dashboard/CourseProgressBar.tsx` that uses SectionProgressBar with dashboard data
- [ ] T043 [US3] Add CourseProgressBar to `app/(tabs)/index.tsx` (dashboard) under hero card
- [ ] T044 [US3] Update `hooks/useDashboard.ts` to return section progress data for CourseProgressBar

**Checkpoint**: Dashboard shows progress bar with correct section completion states

---

## Phase 6: User Story 4 - View Progress Indicator in Lesson List Header (Priority: P2)

**Goal**: Lesson list header shows progress percentage and section bar segments

**Independent Test**: Navigate to lesson list, verify header shows percentage and progress bar matching dashboard

### Components for US4

- [ ] T045 [US4] Update `components/domain/lesson-list/LessonListHeader.tsx` to accept progress props (percentage, sections, currentSectionProgress)
- [ ] T046 [US4] Integrate SectionProgressBar into LessonListHeader for consistent display with dashboard

### Page Integration for US4

- [ ] T047 [US4] Wire progress data from useCourseStructure into LessonListHeader in `app/(tabs)/lessons/index.tsx`

**Checkpoint**: Lesson list header shows matching progress indicator to dashboard (FR-015 consistency)

---

## Phase 7: User Story 5 - Display Current Topic on Dashboard (Priority: P3)

**Goal**: Dashboard hero card shows current topic name instead of lesson name

**Independent Test**: View dashboard, verify hero card displays topic name and description

### Data Layer for US5

- [ ] T048 [US5] Add fetchCurrentTopic function to `lib/api/topics.ts` that returns current topic for user
- [ ] T049 [US5] Create `hooks/useCurrentTopic.ts` using queryKeys.topics.current

### Component Updates for US5

- [ ] T050 [US5] Update `components/domain/dashboard/DashboardHero.tsx` to accept topic prop instead of lesson
- [ ] T051 [US5] Update `hooks/useDashboard.ts` to return currentTopic using useCurrentTopic hook
- [ ] T052 [US5] Wire currentTopic into DashboardHero in `app/(tabs)/index.tsx`

**Checkpoint**: Dashboard hero card displays current topic name and description

---

## Phase 8: E2E Tests & Polish

**Purpose**: Verify all user flows with E2E tests

### E2E Tests

- [ ] T053 [P] Create `e2e/tests/lesson-list-topics.spec.ts` with tests: section headers display, topic cards show title/description/status, expand/collapse behavior, active topic expanded, progress dots accurate
- [ ] T054 [P] Create `e2e/tests/progress-indicators.spec.ts` with tests: dashboard progress bar sections, correct colors (complete/current/locked), gradient for current section, lesson list header matches dashboard
- [ ] T055 Update existing lesson completion E2E tests to verify topic progression

### Cleanup

- [ ] T056 [P] Remove any remaining mock data references and ensure all components use real data
- [ ] T057 Verify all TypeScript types compile without errors
- [ ] T058 Run full E2E test suite and fix any failures

**Checkpoint**: All E2E tests pass, feature complete

---

## Dependencies & Execution Order

### Phase Dependencies

```
Phase 1 (Setup) → Phase 2 (Foundational)
                         │
                         ▼
              ┌──────────┴──────────┐
              │                     │
              ▼                     ▼
        Phase 3 (US1)         Phase 4 (US2)
        View Topics           Track Progress
              │                     │
              └──────────┬──────────┘
                         │
              ┌──────────┼──────────┐
              ▼          ▼          ▼
        Phase 5     Phase 6     Phase 7
        (US3)       (US4)       (US5)
        Dashboard   Header      Hero Topic
        Progress    Progress
              │          │          │
              └──────────┴──────────┘
                         │
                         ▼
                   Phase 8 (E2E)
```

### User Story Dependencies

- **US1 (P1)**: Depends on Foundational (Phase 2) - Core viewing functionality
- **US2 (P1)**: Depends on US1 - Progress tracking requires topic structure
- **US3 (P2)**: Depends on Phase 2 - Uses SectionProgressBar (can parallel with US4, US5)
- **US4 (P2)**: Depends on US3 - Reuses SectionProgressBar component
- **US5 (P3)**: Depends on Phase 2 - Uses topic data layer

### Parallel Opportunities

**Within Phase 2 (Foundational)**:
```
T007, T008, T009 can run in parallel (different SQL files)
T014, T015 can run in parallel (different type files)
```

**Within Phase 3 (US1)**:
```
T022, T023, T024 can run in parallel (different component files)
```

**Within Phase 8 (E2E)**:
```
T053, T054, T056 can run in parallel (different test/cleanup files)
```

---

## Parallel Example: Phase 3 (US1) Component Refactoring

```bash
# Launch all component renames in parallel:
Task: "Rename types in components/domain/lesson-list-mock/mockData.ts"
Task: "Rename LessonCardMock.tsx to TopicCard.tsx"
Task: "Rename SubLessonItem.tsx to LessonItem.tsx"

# Then sequentially update exports after renames complete:
Task: "Update index.ts exports"
```

---

## Implementation Strategy

### MVP First (User Stories 1 + 2)

1. Complete Phase 1: Setup (review existing code)
2. Complete Phase 2: Foundational (DB, types, query keys)
3. Complete Phase 3: User Story 1 (lesson list with topics)
4. Complete Phase 4: User Story 2 (progress tracking)
5. **STOP and VALIDATE**: Test lesson list and progress independently
6. Deploy/demo MVP

### Incremental Delivery

1. Setup + Foundational → Foundation ready
2. Add US1 + US2 → Core lesson list with progress (MVP!)
3. Add US3 → Dashboard progress bar
4. Add US4 → Header progress bar
5. Add US5 → Hero topic display
6. E2E tests → Full validation

### Suggested MVP Scope

**MVP = Phase 1 + Phase 2 + Phase 3 + Phase 4** (User Stories 1 & 2)

This delivers:
- Reorganized lesson list with topics
- Progress tracking through topics
- Core user experience

---

## Notes

- [P] tasks = different files, no dependencies, can run in parallel
- [Story] label maps task to specific user story for traceability
- Each user story is independently testable after its phase completes
- Verify tests pass before moving to next phase
- Commit after each task or logical group
- Constitution compliance: E2E tests, query key factory, schema-first DB, offline-capable pattern
