# Tasks: Lesson Integration

**Input**: Design documents from `/specs/lesson-integration/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

**Tests**: E2E tests included per Constitution Principle I (E2E Testing First).

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story (US1-US4, or omitted for shared/setup)
- Exact file paths included

## Path Conventions

Based on plan.md, this is an Expo universal app:
- Components: `components/domain/lesson/`
- Types: `types/`
- Hooks: `hooks/`
- API: `lib/api/`
- Routes: `app/(tabs)/lessons/`
- Seeds: `supabase/`
- E2E Tests: `e2e/tests/`

---

## Phase 1: Setup (Type Definitions & Data Layer)

**Purpose**: TypeScript types and data fetching infrastructure shared by all user stories

- [ ] T001 [P] Create JSONB content type definitions in types/screen-content.ts (copy from contracts/)
- [ ] T002 [P] Create screen entity types in types/screen.ts
- [ ] T003 [P] Create lesson player state types in types/lesson-player.ts
- [ ] T004 Add screens query keys to lib/queryKeys.ts
- [ ] T005 Add fetchScreensForLesson function to lib/api/lessons.ts
- [ ] T006 Create useLessonScreens hook in hooks/useLessonScreens.ts

**Checkpoint**: Data layer ready - types defined, screens can be fetched

---

## Phase 2: Foundational (Core Components)

**Purpose**: Shared UI components that MUST be complete before user story implementation

**⚠️ CRITICAL**: LessonPlayer orchestrator and progress header updates block all user stories

- [ ] T007 Update LessonProgressHeader to accept screenResults prop in components/domain/lesson/LessonProgressHeader.tsx
- [x] T008 Add red dot color ($accentSoft) for incorrect answers in components/domain/lesson/LessonProgressHeader.tsx
- [ ] T009 [P] Create ExitConfirmationSheet component in components/domain/lesson/ExitConfirmationSheet.tsx
- [ ] T010 Create LessonPlayer orchestrator component in components/domain/lesson/LessonPlayer.tsx
- [ ] T011 Wire up LessonPlayer in app/(tabs)/lessons/[id].tsx
- [ ] T011a [P] Add edge case handling in LessonPlayer: zero screens (EmptyState) and malformed JSONB (skip + log) in components/domain/lesson/LessonPlayer.tsx

**Checkpoint**: Foundation ready - lesson player can render screens and track progress

---

## Phase 3: User Story 4 - Seeded Content (Priority: P1) 🎯 MVP

**Goal**: Database contains theory and practice lessons with valid JSONB content

**Independent Test**: Query database to verify lessons/screens exist, then verify app renders content

**Rationale**: US4 is listed last in spec but has highest practical priority - without seed data, nothing can be tested

### Implementation for User Story 4

- [ ] T012 [P] [US4] Create theory lesson seed (20 screens, Loop rhythm) in supabase/seed.sql
- [ ] T013 [P] [US4] Create practice lesson seed (8 exercises) in supabase/seed.sql
- [ ] T014 [US4] Run seed to populate local database: pnpm supabase db seed

**Checkpoint**: Seeded content ready - theory (20 screens) and practice (8 exercises) lessons exist

---

## Phase 4: User Story 1 - Complete a Theory Lesson (Priority: P1)

**Goal**: User can navigate through theory lesson with info screens and MCQ quizzes, see green progress dots

**Independent Test**: Enter theory lesson, tap through all screens, verify green dots and return to lesson list

### E2E Test for User Story 1

- [ ] T015 [US1] Create E2E test for theory lesson (includes seed verification) in e2e/tests/lesson-theory.spec.ts

### Implementation for User Story 1

- [ ] T016 [P] [US1] Update InformationScreen to handle optional title in components/domain/lesson/InformationScreen.tsx
- [ ] T017 [P] [US1] Update MCQScreen to use per-option feedback in components/domain/lesson/MCQScreen.tsx
- [ ] T018 [US1] Add info screen rendering in LessonPlayer (switch on screen_type: 'info')
- [ ] T019 [US1] Add MCQ screen rendering in LessonPlayer (switch on screen_type: 'multiple_choice_single')
- [ ] T020 [US1] Implement handleScreenComplete callback for info screens (result = 'info')
- [ ] T021 [US1] Implement handleScreenComplete callback for MCQ screens (result = 'correct' | 'incorrect')
- [ ] T022 [US1] Implement lesson completion navigation (return to lesson list)

**Checkpoint**: Theory lessons fully functional - info screens reveal, MCQ feedback works, green dots, completion navigates back

---

## Phase 5: User Story 2 - Complete a Practice Lesson (Priority: P1)

**Goal**: User can complete all exercise types, see red dots for incorrect answers

**Independent Test**: Enter practice lesson, answer some correctly/incorrectly, verify red/green dots

### E2E Test for User Story 2

- [ ] T023 [US2] Create E2E test for practice lesson with red/green dots in e2e/tests/lesson-practice.spec.ts

### Implementation for User Story 2

- [ ] T024 [P] [US2] Update MultiSelectScreen for stacked feedback in components/domain/lesson/MultiSelectScreen.tsx
- [ ] T025 [US2] Add multi-select rendering in LessonPlayer (switch on screen_type: 'multiple_choice_multi')
- [ ] T026 [US2] Add ordering rendering in LessonPlayer (switch on screen_type: 'ordering')
- [ ] T027 [US2] Add matching rendering in LessonPlayer (switch on screen_type: 'matching')
- [ ] T028 [US2] Implement handleScreenComplete for multi-select (stacked feedback logic)
- [ ] T029 [US2] Implement handleScreenComplete for ordering (numbered list feedback)
- [ ] T030 [US2] Implement handleScreenComplete for matching (always 'correct' on completion)
- [ ] T031 [US2] Verify red dots appear for incorrect MCQ/multi-select/ordering answers

**Checkpoint**: Practice lessons fully functional - all 5 exercise types work, red/green dots accurate

---

## Phase 6: User Story 3 - Exit Lesson with Confirmation (Priority: P2)

**Goal**: User can exit lesson early via confirmation bottom sheet

**Independent Test**: Start any lesson, tap X, verify sheet appears, test both buttons

### E2E Test for User Story 3

- [ ] T032 [US3] Create E2E test for exit confirmation flow in e2e/tests/lesson-exit.spec.ts

### Implementation for User Story 3

- [ ] T033 [US3] Wire ExitConfirmationSheet into LessonPlayer in components/domain/lesson/LessonPlayer.tsx
- [ ] T034 [US3] Connect close button (X) to show exit confirmation
- [ ] T035 [US3] Implement "Continue learning" button (dismiss sheet)
- [ ] T036 [US3] Implement "Leave" button (navigate to lesson list)
- [ ] T037 [US3] Implement overlay tap to dismiss (same as Continue learning)

**Checkpoint**: Exit flow complete - confirmation sheet works with both buttons and overlay dismiss

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final validation and cleanup

- [ ] T038 Run TypeScript type check: pnpm tsc
- [ ] T039 Run linter: pnpm lint
- [ ] T040 Run all E2E tests: pnpm test:e2e
- [ ] T041 Manual verification: complete theory lesson end-to-end
- [ ] T042 Manual verification: complete practice lesson with intentional errors
- [ ] T043 Manual verification: exit confirmation flow
- [ ] T044 [P] Export lesson components from components/domain/lesson/index.ts
- [ ] T045 Update requirements checklist in specs/lesson-integration/checklists/requirements.md

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies - start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 - BLOCKS all user stories
- **Phase 3 (US4 Seeds)**: Depends on Phase 2 - BLOCKS testing of US1, US2, US3
- **Phase 4-6 (User Stories)**: Depend on Phase 3 (seed data required for testing)
- **Phase 7 (Polish)**: Depends on all user stories complete

### User Story Dependencies

- **US4 (Seeds)**: Can start after Phase 2 - No story dependencies (infrastructure)
- **US1 (Theory)**: Can start after US4 - Uses seeded theory lesson for testing
- **US2 (Practice)**: Can start after US4 - Uses seeded practice lesson for testing
- **US3 (Exit)**: Can start after Phase 2 - No seed dependency (can test with any lesson)

### Parallel Opportunities

```
Phase 1: T001, T002, T003 can run in parallel (different type files)
Phase 2: T009, T011a can run in parallel with T007, T008 (different components)
Phase 3: T012, T013 can run in parallel (separate lesson seeds)
Phase 4: T016, T017 can run in parallel (different screen components)
Phase 5: T024 can start immediately (different component file)
```

---

## Parallel Example: Phase 1 (Setup)

```bash
# Launch all type definition tasks together:
Task: "Create JSONB content types in types/screen-content.ts"
Task: "Create screen entity types in types/screen.ts"
Task: "Create lesson player state types in types/lesson-player.ts"
```

---

## Implementation Strategy

### MVP First (US4 + US1)

1. Complete Phase 1: Setup (types, query keys, hooks)
2. Complete Phase 2: Foundational (LessonPlayer, progress header)
3. Complete Phase 3: US4 Seeds (theory + practice lesson data)
4. Complete Phase 4: US1 Theory Lesson
5. **STOP and VALIDATE**: Test theory lesson E2E
6. Deploy/demo if ready

### Full Delivery

1. Setup → Foundational → Seeds → **MVP Ready**
2. Add US1 (Theory) → Test → Deploy
3. Add US2 (Practice) → Test → Deploy
4. Add US3 (Exit) → Test → Deploy
5. Polish phase for final validation

### Parallel Team Strategy

With 2 developers after Phase 2:
- Developer A: US4 Seeds → US1 Theory → US3 Exit
- Developer B: (waits for seeds) → US2 Practice → Polish

---

## Task Summary

| Phase | Tasks | Parallel Opportunities |
|-------|-------|----------------------|
| Phase 1: Setup | 6 | 3 (T001-T003) |
| Phase 2: Foundational | 6 | 2 (T009, T011a) |
| Phase 3: US4 Seeds | 3 | 2 (T012-T013) |
| Phase 4: US1 Theory | 8 | 2 (T016-T017) |
| Phase 5: US2 Practice | 9 | 1 (T024) |
| Phase 6: US3 Exit | 6 | 0 |
| Phase 7: Polish | 8 | 1 (T044) |
| **Total** | **46** | **11** |

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks
- [US#] label maps task to spec.md user story
- E2E tests per Constitution Principle I
- Query keys via factory per Constitution Principle II
- Tamagui animations, no web-only CSS per Constitution Principle V
- Commit after each task or logical group
- Stop at any checkpoint to validate independently
