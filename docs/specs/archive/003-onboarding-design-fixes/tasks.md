# Tasks: Onboarding & Design Fixes

**Input**: Design documents from `/specs/003-onboarding-design-fixes/`
**Prerequisites**: plan.md, spec.md, data-model.md, contracts/api.md, research.md

**Tests**: E2E tests required per Constitution (Principle I). Playwright tests included in final phase.

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4)
- Include exact file paths in descriptions

## Path Conventions

- **App routes**: `app/`
- **Components**: `components/domain/`, `components/ui/`
- **Hooks**: `hooks/`
- **State**: `stores/`
- **Utilities**: `lib/`
- **Database**: `supabase/migrations/`
- **Tests**: `e2e/tests/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Extend query keys and types needed by multiple user stories

- [x] T001 Add `progress.isFirstTime(userId)` key to lib/queryKeys.ts
- [x] T002 Add `progress.activeDays(userId)` key to lib/queryKeys.ts
- [x] T003 [P] Extend DashboardData type with isFirstTimeUser and activeDays in types/dashboard.ts

---

## Phase 2: Foundational (Database Migration)

**Purpose**: Create database infrastructure for active days tracking - MUST complete before US4

**⚠️ CRITICAL**: Active days tracking (US4) cannot begin until migration is complete

**Note**: Implementation uses `user_streaks.active_days` column instead of separate table for simplicity.

- [x] T004 Create migration supabase/migrations/20260104000000_add_active_days_to_user_streaks.sql with active_days column on user_streaks
- [x] T005 Add `record_user_active_day(p_user_id, p_date)` helper function to migration for idempotent day tracking
- [x] T006 Modify `mark_practice_completed` function in migration to call record_user_active_day
- [x] T007 Run `pnpm supabase db reset` to apply migration and verify column exists
- [x] T007a Create migration supabase/migrations/20260104000001_add_complete_lesson_rpc.sql with RPC function for lesson completion (accepts client's local date for timezone-correct tracking)

**Checkpoint**: Database ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Post-Registration Navigation (Priority: P1) 🎯 MVP

**Goal**: New users go directly to dashboard after OAuth registration, no intermediate login screen

**Independent Test**: Register new account via OAuth → lands on dashboard immediately

### Implementation for User Story 1

- [x] T008 [US1] Remove new user detection and onboarding redirect (lines 162-166) in lib/auth/callback.ts
- [x] T009 [US1] Update CallbackResult type to remove onboarding pathname option in lib/auth/callback.ts
- [x] T010 [US1] Delete app/(auth)/onboarding.tsx (no longer needed)
- [x] T011 [US1] Remove onboarding-related translations from locales if present

**Checkpoint**: User Story 1 complete - OAuth registration now goes directly to dashboard

---

## Phase 4: User Story 2 - Unified Dashboard for First-Time Users (Priority: P1)

**Goal**: First-time users see welcome variant of dashboard with "First Lesson" label and practice explanation

**Independent Test**: Login as new user with no completed lessons → see welcome variant

### Implementation for User Story 2

- [x] T012 [US2] Add isFirstTimeUser query to hooks/useDashboard.ts (count completed lessons, return 0 = first-time)
- [x] T013 [US2] Expose isFirstTimeUser boolean in useDashboard hook return value
- [x] T014 [P] [US2] Add isFirstTime prop to DashboardHero component in components/domain/dashboard/DashboardHero.tsx
- [x] T015 [P] [US2] Update DashboardHero label: show "First Lesson" when isFirstTime=true, else "Continue Learning"
- [x] T016 [P] [US2] Add isFirstTime prop to PracticeCard component in components/domain/dashboard/PracticeCard.tsx
- [x] T017 [US2] Add empty state variant to PracticeCard with explanatory text per design (when isFirstTime=true and no practice)
- [x] T017a [US2] Show empty state for returning users without practice items (not just first-time users)
- [x] T018 [US2] Add locked teaser variant to PracticeCard showing upcoming practice content per design
- [x] T019 [US2] Pass isFirstTimeUser prop from useDashboard to DashboardHero in app/(tabs)/index.tsx
- [x] T020 [US2] Pass isFirstTimeUser prop from useDashboard to PracticeCard in app/(tabs)/index.tsx

**Checkpoint**: User Story 2 complete - first-time users see welcome dashboard variant

---

## Phase 5: User Story 3 - Navigation Restructure (Priority: P2)

**Goal**: Remove tab bar, add settings link in footer, rename /profile to /settings

**Independent Test**: Navigate to settings via footer link, verify no tab bar visible anywhere

### Implementation for User Story 3

- [x] T021 [US3] Create DashboardFooter component in components/domain/dashboard/DashboardFooter.tsx with Day X + Settings link layout
- [x] T022 [US3] Add settings icon from @tamagui/lucide-icons and sun icon to DashboardFooter
- [x] T023 [US3] Add onSettingsPress prop to DashboardFooter for navigation
- [x] T024 [US3] Hide tab bar in app/(tabs)/_layout.tsx by setting tabBarStyle display:none or restructuring to Stack
- [x] T025 [US3] Rename app/(tabs)/profile.tsx to app/settings.tsx (move outside tabs group)
- [x] T026 [US3] Create redirect from /profile to /settings in app/(tabs)/profile.tsx or app/_layout.tsx
- [x] T027 [US3] Replace ProgressFooter with DashboardFooter in app/(tabs)/index.tsx
- [x] T028 [US3] Wire onSettingsPress to router.push('/settings') in app/(tabs)/index.tsx
- [x] T029 [US3] Ensure settings screen has back navigation to dashboard

**Checkpoint**: User Story 3 complete - tab bar removed, settings accessible via footer

---

## Phase 6: User Story 4 - Active Days Tracking (Priority: P2)

**Goal**: Display "Day X" in footer where X = total active days, with offline-first sync

**Independent Test**: Complete lesson → verify day counter shows correct value, persists across app restarts

**Depends on**: Phase 2 (Database migration)

### Implementation for User Story 4

**Note**: Integrated into useDashboard.ts rather than separate hooks. Timezone handling via RPC function accepting client's local date.

- [x] T030 [US4] Add fetchActiveDaysCount query function in hooks/useDashboard.ts (queries user_streaks.active_days)
- [x] T031 [US4] Create hooks/useLessonProgress.ts with getLocalDateString() helper and useCompleteLesson mutation
- [x] T032 [US4] Add completeLesson API function in lib/api/lessons.ts calling complete_lesson RPC
- [x] T033 [US4] Add useActiveDays query to useDashboard hook in hooks/useDashboard.ts
- [x] T034 [US4] Pass activeDays count to DashboardFooter component in app/(tabs)/index.tsx
- [x] T035 [US4] Display "Day X" in DashboardFooter where X = activeDays count (shows count or +1 based on last_activity_date)
- [x] T036 [US4] Add loading state to DashboardFooter (show spinner or skeleton for day count)
- [x] T037 [US4] Wire useLessonPlayer to call useCompleteLesson mutation on lesson finish (components/domain/lesson/useLessonPlayer.ts)

**Checkpoint**: User Story 4 complete - Day X displays accurately in footer

---

## Phase 7: E2E Tests & Polish

**Purpose**: Verify all user flows work correctly per Constitution Principle I

### E2E Tests

- [ ] T038 [P] Create e2e/tests/registration-flow.spec.ts testing OAuth registration → dashboard (skipped - requires real OAuth flow)
- [x] T039 [P] Create e2e/tests/first-time-dashboard.spec.ts testing welcome variant display for new users
- [x] T040 [P] Create e2e/tests/settings-navigation.spec.ts testing footer settings link and /profile redirect
- [x] T041 [P] Create e2e/tests/active-days.spec.ts testing day counter display
- [x] T042 Update existing e2e/tests/dashboard-lesson-list.spec.ts if references to tabs/onboarding need updating (no changes needed)

### Polish

- [x] T043 Run `pnpm lint` and fix any linting errors
- [x] T044 Run `pnpm tsc` and fix any type errors
- [x] T045 Run `pnpm build:web` and verify production build succeeds
- [ ] T046 Manual testing on iOS simulator to verify cross-platform visual parity
- [ ] T047 Manual testing on Android emulator to verify cross-platform visual parity
- [ ] T048 Review all changes against design mockup docs/design/design.html for accuracy

**Checkpoint**: All user stories complete and tested

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup - BLOCKS User Story 4 (active days needs database)
- **User Story 1 (Phase 3)**: Can start after Setup - No dependencies on other stories
- **User Story 2 (Phase 4)**: Can start after Setup - May build on US1 for testing flow
- **User Story 3 (Phase 5)**: Can start after Setup - Independent of US1/US2
- **User Story 4 (Phase 6)**: Depends on Phase 2 (database migration) - Independent of US1/US2/US3
- **E2E Tests (Phase 7)**: Depends on all desired user stories being complete

### User Story Dependencies

```
Setup (Phase 1)
    │
    ├──> US1: Post-Registration (Phase 3) ──┐
    │                                        │
    ├──> US2: Welcome Dashboard (Phase 4) ──┼──> E2E Tests (Phase 7)
    │                                        │
    ├──> US3: Navigation (Phase 5) ─────────┤
    │                                        │
    └──> Foundational (Phase 2) ──> US4: Active Days (Phase 6) ──┘
```

### Within Each User Story

- Update hook/queries first
- Then update components
- Then wire up in screen files
- Story complete before moving to next priority (or in parallel if staffed)

### Parallel Opportunities

**Phase 1 (Setup)**:
- T001, T002, T003 can run in parallel (different areas of queryKeys.ts and types)

**Phase 2 (Foundational)**:
- T004-T006 sequential (same migration file)
- T007 after migration file complete

**Phase 3 (US1)**:
- T008-T011 sequential (same file + cleanup)

**Phase 4 (US2)**:
- T014, T015 parallel (DashboardHero changes)
- T016, T017, T018 sequential (PracticeCard changes build on each other)
- T019, T020 after components updated

**Phase 5 (US3)**:
- T021-T023 sequential (DashboardFooter component)
- T024-T026 parallel (different files)
- T027-T029 after components/routes ready

**Phase 6 (US4)**:
- T030, T031 parallel (different files)
- T032-T037 sequential (dependencies)

**Phase 7 (E2E)**:
- T038, T039, T040, T041 all parallel (different test files)

---

## Parallel Example: User Story 2

```bash
# Launch DashboardHero changes together (T014, T015):
Task: "Add isFirstTime prop to DashboardHero in components/domain/dashboard/DashboardHero.tsx"
Task: "Update DashboardHero label: show 'First Lesson' when isFirstTime=true"

# Launch E2E tests together (Phase 7):
Task: "Create e2e/tests/registration-flow.spec.ts"
Task: "Create e2e/tests/first-time-dashboard.spec.ts"
Task: "Create e2e/tests/settings-navigation.spec.ts"
Task: "Create e2e/tests/active-days.spec.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001-T003)
2. Complete Phase 3: User Story 1 (T008-T011)
3. **STOP and VALIDATE**: Test OAuth registration → dashboard
4. Deploy/demo if ready (critical bug fixed!)

### Incremental Delivery

1. Complete Setup + US1 → Critical bug fixed → Deploy (MVP!)
2. Add US2 → Welcome dashboard → Test independently → Deploy
3. Add US3 → Clean navigation → Test independently → Deploy
4. Complete Phase 2 + Add US4 → Active days → Test independently → Deploy
5. Add E2E tests → Full coverage → Final validation

### Parallel Team Strategy

With multiple developers:

1. All: Complete Setup (Phase 1) together
2. Developer A: User Story 1 (auth fix) - HIGHEST PRIORITY
3. Developer B: User Story 2 (welcome dashboard)
4. Developer C: Phase 2 (database) → User Story 4 (active days)
5. Developer D: User Story 3 (navigation)
6. All: E2E tests and polish

---

## Task Summary

| Phase | Story | Task Count | Parallel Tasks |
|-------|-------|------------|----------------|
| 1 - Setup | - | 3 | 2 |
| 2 - Foundational | - | 4 | 0 |
| 3 - US1 | Post-Registration | 4 | 0 |
| 4 - US2 | Welcome Dashboard | 9 | 3 |
| 5 - US3 | Navigation | 9 | 3 |
| 6 - US4 | Active Days | 8 | 2 |
| 7 - E2E/Polish | - | 11 | 5 |
| **Total** | | **48** | **15** |

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story is independently completable and testable
- Constitution requires E2E tests for all user-facing flows
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Design reference: `docs/design/design.html` is source of truth for visuals
