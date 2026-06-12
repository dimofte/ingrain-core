# Tasks: Adaptive Exercise Repetition Queue

**Input**: Design documents from `/specs/adaptive-repetition-queue/`
**Prerequisites**: plan.md, spec.md, data-model.md, quickstart.md, research.md
**Branch**: `mistake-repetition`

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2)
- Includes exact file paths

## User Story Mapping

| Story | Priority | Description |
|-------|----------|-------------|
| US5 | P1 | Track Exercise Mistakes for Retry Queue (foundational data layer) |
| US1 | P1 | Immediate Retry at End of Current Lesson |
| US2 | P1 | Review Failed Exercise in Future Lesson |
| US3 | P1 | Same-Day Exclusion from Cross-Lesson Review |
| US4 | P1 | Review Exercises Positioned at Natural Break Points |
| US6 | P2 | Limit Reviews to Prevent Overwhelm |
| US7 | P3 | Skip Review for Very Short Lessons |

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Database schema and type definitions

- [ ] T001 Create database migration to extend user_exercise_mistakes table in `supabase/migrations/20260101_add_mistake_repetition_fields.sql`
- [ ] T002 Run migration and regenerate database types: `pnpm supabase db push && pnpm supabase gen types typescript --local > types/database.ts`
- [ ] T003 [P] Create TypeScript types for exercise mistakes in `types/exercise-mistakes.ts`
- [ ] T004 [P] Add query keys for mistakes to factory in `lib/queryKeys.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: API layer and hooks that all user stories depend on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T005 Create exercise mistakes API module with recordMistake, fetchEligibleMistakes, markMistakeMastered, updateMistakeAttempt in `lib/api/exercise-mistakes.ts`
- [ ] T006 Create useExerciseMistakes hook with useEligibleMistakes, useRecordMistake, useMarkMastered mutations in `hooks/useExerciseMistakes.ts`
- [ ] T007 [P] Create RetryIndicator component with same-lesson and cross-lesson variants in `components/domain/lesson/RetryIndicator.tsx`
- [ ] T008 [P] Create injection utility injectReviewExercises function in `lib/lesson-utils.ts`

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 5 - Track Exercise Mistakes (Priority: P1) 🎯 MVP

**Goal**: Record failed exercises to database when user answers incorrectly

**Independent Test**: Complete a lesson with incorrect answers, query database to verify exercises are stored with correct metadata (user_id, screen_id, lesson_id, content, is_last_correct=false)

### Implementation for User Story 5

- [ ] T009 [US5] Update LessonPlayer to call recordMistake on incorrect exercise answer in `components/domain/lesson/LessonPlayer.tsx`
- [ ] T010 [US5] Add review mode check to skip mistake recording when lesson is in review mode (FR-005a) in `components/domain/lesson/LessonPlayer.tsx`
- [ ] T011 [US5] Verify upsert logic prevents duplicate entries for same user+screen in `lib/api/exercise-mistakes.ts`

**Checkpoint**: Mistakes are now being recorded to database on incorrect answers

---

## Phase 4: User Story 1 - Same-Lesson Retry (Priority: P1)

**Goal**: Failed exercises appear at lesson end with "Let's try this again" label; user must answer correctly to finish lesson

**Independent Test**: (1) Start lesson, (2) answer exercise incorrectly, (3) continue to end, (4) verify failed exercise appears with "Let's try this again" label, (5) answer incorrectly again → repeats, (6) answer correctly → lesson ends

### Implementation for User Story 1

- [ ] T012 [US1] Add retry queue state (retryQueue, isRetryPhase, currentRetryIndex) to LessonPlayer in `components/domain/lesson/LessonPlayer.tsx`
- [ ] T013 [US1] Implement logic to append failed exercises to retryQueue on incorrect answer in `components/domain/lesson/LessonPlayer.tsx`
- [ ] T014 [US1] Implement retry phase navigation: enter retry phase after last regular screen if queue not empty in `components/domain/lesson/LessonPlayer.tsx`
- [ ] T015 [US1] Implement retry exercise loop: repeat exercise until correct, then move to next in queue in `components/domain/lesson/LessonPlayer.tsx`
- [ ] T016 [US1] Update lesson completion logic: only complete when retryQueue is empty in `components/domain/lesson/LessonPlayer.tsx`
- [ ] T017 [US1] Display RetryIndicator with type='same-lesson' during retry phase in `components/domain/lesson/LessonPlayer.tsx`
- [ ] T018 [US1] Update LessonProgressHeader to show retry screens after original screens in `components/domain/lesson/LessonProgressHeader.tsx`

**Checkpoint**: Same-lesson retry flow is fully functional

---

## Phase 5: User Stories 2, 3, 4 - Cross-Lesson Review (Priority: P1)

**Goal**: Failed exercises from previous days inject into new lessons at natural break points (~1/3 and ~2/3), with "Recap past mistake" label

**Independent Test**: (1) Complete lesson with wrong answers on Day 1, (2) start new lesson on Day 2+, (3) verify 1-2 reviews appear with "Recap past mistake" at ~1/3 and ~2/3 positions, (4) answer correctly → removed from queue

### Implementation for Cross-Lesson Review

- [ ] T019 [US2] Extend useLessonScreens to fetch eligible mistakes alongside screens in `hooks/useLessonScreens.ts`
- [ ] T020 [US3] Implement same-day exclusion filter (created_at < today) in fetchEligibleMistakes in `lib/api/exercise-mistakes.ts`
- [ ] T021 [US4] Implement position calculation (~1/3 and ~2/3 through lesson) in injectReviewExercises in `lib/lesson-utils.ts`
- [ ] T022 [US4] Add validation to prevent back-to-back review exercises in injectReviewExercises in `lib/lesson-utils.ts`
- [ ] T023 [US2] Combine screens and reviews using injectReviewExercises utility in `hooks/useLessonScreens.ts`
- [ ] T024 [US2] Update LessonPlayer to detect and handle review exercises in `components/domain/lesson/LessonPlayer.tsx`
- [ ] T025 [US2] Display RetryIndicator with type='cross-lesson' for injected reviews in `components/domain/lesson/LessonPlayer.tsx`
- [ ] T026 [US2] Call markMistakeMastered on correct cross-lesson review answer in `components/domain/lesson/LessonPlayer.tsx`
- [ ] T027 [US2] Call updateMistakeAttempt on incorrect cross-lesson review answer in `components/domain/lesson/LessonPlayer.tsx`
- [ ] T028 [US4] Update LessonProgressHeader to include injected review screens in total count in `components/domain/lesson/LessonProgressHeader.tsx`

**Checkpoint**: Cross-lesson review injection is fully functional with same-day exclusion and proper positioning

---

## Phase 6: User Story 6 - Limit Reviews (Priority: P2)

**Goal**: Maximum 2 review exercises per lesson, prioritizing older mistakes (FIFO)

**Independent Test**: Accumulate 10+ failed exercises, start new lesson, verify only 2 reviews are injected

### Implementation for User Story 6

- [ ] T029 [US6] Verify LIMIT 2 in fetchEligibleMistakes query in `lib/api/exercise-mistakes.ts`
- [ ] T030 [US6] Verify ORDER BY created_at ASC for FIFO selection in `lib/api/exercise-mistakes.ts`
- [ ] T031 [US6] Add handling for 0 or 1 available reviews in injectReviewExercises in `lib/lesson-utils.ts`

**Checkpoint**: Review limits enforced correctly

---

## Phase 7: User Story 7 - Short Lesson Handling (Priority: P3)

**Goal**: Skip review injection for lessons with fewer than 6 screens

**Independent Test**: Have failed exercises in queue, start 4-screen lesson, verify no reviews injected

### Implementation for User Story 7

- [ ] T032 [US7] Add screen count check (< 6) to skip injection in injectReviewExercises in `lib/lesson-utils.ts`
- [ ] T033 [US7] Verify empty queue handling doesn't break UI in `hooks/useLessonScreens.ts`

**Checkpoint**: Short lessons handled correctly

---

## Phase 8: E2E Tests

**Purpose**: Validate all user stories via end-to-end tests (Constitution I requirement)

- [ ] T034 [P] Create E2E test file structure in `e2e/tests/mistake-repetition.spec.ts`
- [ ] T035 [P] Add E2E test: Same-lesson retry flow (fail exercise → retry at end → must complete) in `e2e/tests/mistake-repetition.spec.ts`
- [ ] T036 [P] Add E2E test: Cross-lesson review injection (fail on day 1 → review on day 2) in `e2e/tests/mistake-repetition.spec.ts`
- [ ] T037 [P] Add E2E test: Same-day exclusion (fail → no review in same-day lesson) in `e2e/tests/mistake-repetition.spec.ts`
- [ ] T038 [P] Add E2E test: Mastery update (correct review → removed from queue) in `e2e/tests/mistake-repetition.spec.ts`
- [ ] T039 [P] Add E2E test: Short lesson (< 6 screens → no reviews injected) in `e2e/tests/mistake-repetition.spec.ts`

**Checkpoint**: All E2E tests passing

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Final validation and cleanup

- [ ] T040 Run TypeScript strict mode check and fix any type errors
- [ ] T041 Run lint and fix any issues: `pnpm lint`
- [ ] T042 Verify offline mutation queue for mistake recording works correctly
- [ ] T043 Run full E2E test suite: `pnpm test:e2e`
- [ ] T044 Update checklists/requirements.md to mark all items complete

---

## Dependencies & Execution Order

### Phase Dependencies

```
Phase 1 (Setup) → Phase 2 (Foundational) → User Stories
                                         ↓
                          ┌──────────────┼──────────────┐
                          ↓              ↓              ↓
                       Phase 3        Phase 4        Phase 5
                       (US5)          (US1)          (US2,3,4)
                          ↓              ↓              ↓
                          └──────────────┴──────────────┘
                                         ↓
                                    Phase 6 (US6)
                                         ↓
                                    Phase 7 (US7)
                                         ↓
                                    Phase 8 (E2E)
                                         ↓
                                    Phase 9 (Polish)
```

### User Story Dependencies

| Story | Depends On | Can Parallelize With |
|-------|------------|---------------------|
| US5 | Foundational | - |
| US1 | US5 | US2, US3, US4 (after US5 done) |
| US2, US3, US4 | US5 | US1 (after US5 done) |
| US6 | US2, US3, US4 | - |
| US7 | US2, US3, US4 | US6 |

### Parallel Opportunities

**Phase 1 (Setup)**:
```bash
# Run in parallel:
T003: types/exercise-mistakes.ts
T004: lib/queryKeys.ts
```

**Phase 2 (Foundational)**:
```bash
# Run in parallel:
T007: RetryIndicator.tsx
T008: lib/lesson-utils.ts
```

**Phase 8 (E2E Tests)**:
```bash
# All E2E tests can be written in parallel:
T034-T039 (all [P] marked)
```

---

## Implementation Strategy

### MVP First (User Story 5 + 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 5 (mistake recording)
4. Complete Phase 4: User Story 1 (same-lesson retry)
5. **STOP and VALIDATE**: Test same-lesson retry independently
6. Deploy/demo if ready

### Incremental Delivery

1. Setup + Foundational → Foundation ready
2. Add US5 → Mistakes recorded to DB
3. Add US1 → Same-lesson retry works → **Demo: "Immediate feedback"**
4. Add US2+3+4 → Cross-lesson reviews work → **Demo: "Spaced repetition"**
5. Add US6 → Limit enforced
6. Add US7 → Edge case handled
7. Add E2E → Quality validated

---

## Summary

| Metric | Value |
|--------|-------|
| **Total Tasks** | 44 |
| **Setup Tasks** | 4 |
| **Foundational Tasks** | 4 |
| **US5 Tasks** | 3 |
| **US1 Tasks** | 7 |
| **US2+3+4 Tasks** | 10 |
| **US6 Tasks** | 3 |
| **US7 Tasks** | 2 |
| **E2E Tasks** | 6 |
| **Polish Tasks** | 5 |
| **Parallel Opportunities** | 12 tasks marked [P] |

### Suggested MVP Scope

**Minimum**: Phase 1 + 2 + 3 + 4 (Setup → US5 → US1)
- Records mistakes to database
- Same-lesson retry with "Let's try this again"
- User must complete retry before finishing lesson

**Recommended MVP**: Add Phase 5 (US2+3+4)
- Full spaced repetition experience
- Cross-lesson reviews with proper positioning

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story
- E2E tests are REQUIRED per Constitution Principle I
- Query keys MUST use factory per Constitution Principle II
- Commit after each task or logical group
