# Tasks: Unified OAuth Authentication

**Input**: Design documents from `/specs/001-unified-oauth-auth/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: E2E tests are REQUIRED per Constitution Principle I (E2E Testing First).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

Based on plan.md: Expo/React Native project with file-based routing
- **App routes**: `app/`
- **Libraries**: `lib/`
- **Components**: `components/`
- **E2E Tests**: `e2e/tests/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create feature flag infrastructure for Apple OAuth control

- [x] T001 Create feature flags configuration file in `lib/config/features.ts`
- [x] T002 [P] Add `EXPO_PUBLIC_APPLE_AUTH_ENABLED` to `.env.example` documentation

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Update OAuth infrastructure that ALL user stories depend on

**⚠️ CRITICAL**: User story implementation cannot begin until this phase is complete

- [x] T003 Update `lib/auth/oauth.ts` to remove `OAuthFlow` type and `flow` parameter from `OAuthOptions`
- [x] T004 Update `lib/auth/oauth.ts` to simplify `buildRedirectUrl()` - remove flow query parameter
- [x] T005 Update `lib/auth/oauth.ts` to add 'apple' to `OAuthProvider` type union
- [x] T006 Update `lib/auth/callback.ts` to remove flow parameter handling
- [x] T007 Update `app/(auth)/auth/callback.tsx` to remove flow-based redirect logic

**Checkpoint**: OAuth infrastructure updated - user story implementation can now begin

---

## Phase 3: User Story 1+2 - OAuth Sign-Up & Login (Priority: P1) 🎯 MVP

**Goal**: Unify first-time sign-up and returning user login into single OAuth-only screen with Google

**Why Combined**: OAuth doesn't distinguish between new/returning users - Supabase handles both automatically

**Independent Test**:
1. New user: Click "Continue with Google" → verify account created, redirected to dashboard
2. Returning user: Click "Continue with Google" → verify logged into existing account, redirected to dashboard
3. Session persistence: Close app, reopen within 30 days → verify auto-logged in

### E2E Tests for User Story 1+2 (Constitution: E2E Testing First)

> **NOTE: Write E2E tests FIRST per Constitution Principle I**

- [x] T008 [P] [US1] Create E2E test file `e2e/tests/auth-unified.spec.ts` with test structure
- [x] T009 [P] [US1] Add E2E test: unified auth screen shows Google button in `e2e/tests/auth-unified.spec.ts`
- [x] T010 [P] [US1] Add E2E test: no separate login/signup links visible in `e2e/tests/auth-unified.spec.ts`
- [x] T011 [P] [US1] Add E2E test: error message displays on OAuth failure in `e2e/tests/auth-unified.spec.ts`

### Implementation for User Story 1+2

- [x] T012 [P] [US1] Add unified auth i18n strings to `lib/i18n/en.ts` (auth.unified.title, auth.unified.subtitle)
- [x] T013 [US1] Create unified auth screen in `app/(auth)/index.tsx` with Google OAuth button
- [x] T014 [US1] Add error state handling to unified auth screen in `app/(auth)/index.tsx`
- [x] T015 [US1] Add loading state using `<Spinner />` component in `app/(auth)/index.tsx`
- [x] T016 [US1] Update auth layout `app/(auth)/_layout.tsx` to default route to index
- [x] T017 [US1] Delete `app/(auth)/login.tsx` (functionality moved to index.tsx)
- [x] T018 [US1] Delete `app/(auth)/signup.tsx` (functionality moved to index.tsx)
- [x] T019 [US1] Update `e2e/tests/auth-login.spec.ts` for unified auth flow or remove if redundant
- [x] T020 [US1] Remove or archive `e2e/tests/auth-signup.spec.ts` (no longer applicable)

**Checkpoint**: User Stories 1+2 complete - New and returning users can authenticate via Google OAuth

---

## Phase 4: User Story 3 - Apple OAuth Authentication (Priority: P2)

**⚠️ DEFERRED**: Apple OAuth is deferred to a later user story. Infrastructure is in place but disabled by default via `EXPO_PUBLIC_APPLE_AUTH_ENABLED=false`.

**Goal**: Add "Continue with Apple" as feature-flagged OAuth option alongside Google

**Independent Test**:
1. With `EXPO_PUBLIC_APPLE_AUTH_ENABLED=true`: Verify Apple button appears alongside Google
2. With `EXPO_PUBLIC_APPLE_AUTH_ENABLED=false`: Verify only Google button shows
3. Apple sign-in: Complete Apple OAuth flow → verify account created with relay email as unique identity

### E2E Tests for User Story 3

- [x] T021 [P] [US3] Add E2E test: Apple button visible when feature flag enabled in `e2e/tests/auth-unified.spec.ts`
- [x] T022 [P] [US3] Add E2E test: Apple button hidden when feature flag disabled in `e2e/tests/auth-unified.spec.ts`

### Implementation for User Story 3 (Infrastructure Ready, Feature Disabled)

- [x] T023 [P] [US3] Add Apple OAuth i18n string to `lib/i18n/en.ts` (auth.continueWithApple)
- [x] T024 [P] [US3] Update `components/ui/SocialAuthButton.tsx` to support 'apple' provider label and icon
- [x] T025 [US3] Add conditional Apple button to unified auth screen `app/(auth)/index.tsx` using feature flag
- [x] T026 [US3] Update `supabase/config.toml` to enable Apple OAuth provider (set `enabled = true`)
- [x] T027 [US3] Document Apple Developer setup requirements in `specs/001-unified-oauth-auth/quickstart.md`

**Checkpoint**: User Story 3 complete - Users can authenticate via Apple OAuth when enabled

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Final validation, cleanup, and documentation

- [x] T028 [P] Run all E2E tests to verify no regressions: `pnpm test:e2e`
- [x] T029 [P] Run TypeScript type check: `pnpm tsc`
- [x] T030 [P] Run linter: `pnpm lint`
- [ ] T031 Verify session persistence works across app restarts (manual test)
- [ ] T032 [P] Update feature checklist in `specs/001-unified-oauth-auth/checklists/requirements.md`
- [x] T033 Clean up any TODO comments related to Apple login in codebase

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup - BLOCKS all user stories
- **User Story 1+2 (Phase 3)**: Depends on Foundational
- **User Story 3 (Phase 4)**: Depends on Foundational (can run parallel to Phase 3 if desired)
- **Polish (Phase 5)**: Depends on all user stories complete

### User Story Dependencies

```
Phase 1: Setup
    ↓
Phase 2: Foundational (OAuth infrastructure)
    ↓
    ├── Phase 3: US1+US2 (Google OAuth) ← MVP 🎯
    │
    └── Phase 4: US3 (Apple OAuth) ← Can run in parallel
    ↓
Phase 5: Polish
```

### Within Each User Story

1. E2E tests written FIRST (verify they fail)
2. i18n strings (no dependencies)
3. Component updates
4. Screen implementation
5. Cleanup (delete old files)

### Parallel Opportunities

**Phase 1 (Setup)**:
- T001 and T002 can run in parallel

**Phase 2 (Foundational)**:
- T003-T007 should run sequentially (same files)

**Phase 3 (US1+US2)**:
- T008-T011 (E2E tests) can all run in parallel
- T012 (i18n) can run parallel to tests
- T017-T020 (cleanup) can run in parallel after T013-T016

**Phase 4 (US3)**:
- T021-T022 (E2E tests) can run in parallel
- T023-T024 can run in parallel
- T025-T027 can run in parallel

**Phase 5 (Polish)**:
- T028-T030 and T032 can all run in parallel

---

## Parallel Execution Examples

### Example: Phase 3 E2E Tests
```bash
# Launch all E2E test tasks for US1+US2 in parallel:
Task T008: "Create E2E test file e2e/tests/auth-unified.spec.ts"
Task T009: "Add E2E test: unified auth screen shows Google button"
Task T010: "Add E2E test: no separate login/signup links visible"
Task T011: "Add E2E test: error message displays on OAuth failure"
```

### Example: Phase 4 Component Updates
```bash
# Launch parallel component updates for US3:
Task T023: "Add Apple OAuth i18n string to lib/i18n/en.ts"
Task T024: "Update components/ui/SocialAuthButton.tsx for Apple provider"
```

---

## Implementation Strategy

### MVP First (User Stories 1+2 Only)

1. Complete Phase 1: Setup (feature flags)
2. Complete Phase 2: Foundational (OAuth infrastructure)
3. Complete Phase 3: User Stories 1+2 (Google OAuth unified screen)
4. **STOP and VALIDATE**: Run E2E tests, manual verification
5. Deploy/demo - Users can sign up and log in via Google

**MVP Scope**: 20 tasks (T001-T020)

### Full Feature Delivery

1. MVP (above)
2. Add Phase 4: User Story 3 (Apple OAuth)
3. Complete Phase 5: Polish
4. Full deployment with Google + Apple OAuth

**Full Scope**: 33 tasks (T001-T033)

### Incremental Delivery

| Milestone | Tasks | Value Delivered |
|-----------|-------|-----------------|
| Foundation Ready | T001-T007 | OAuth infrastructure updated |
| MVP (Google OAuth) | T008-T020 | Users can authenticate via Google |
| Apple OAuth | T021-T027 | iOS users have Apple option |
| Production Ready | T028-T033 | Fully tested and polished |

---

## Summary

| Metric | Count |
|--------|-------|
| **Total Tasks** | 33 |
| **Setup Tasks** | 2 |
| **Foundational Tasks** | 5 |
| **US1+US2 Tasks** | 13 |
| **US3 Tasks** | 7 |
| **Polish Tasks** | 6 |
| **Parallelizable Tasks** | 18 (marked [P]) |

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks
- [US1], [US3] labels map tasks to specific user stories
- US1 and US2 are combined (OAuth handles both cases identically)
- E2E tests written FIRST per Constitution Principle I
- Commit after each task or logical group
- Stop at any checkpoint to validate independently
- Apple OAuth requires Apple Developer Program setup (documented in quickstart.md)
