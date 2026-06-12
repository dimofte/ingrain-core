---
description: "Task list for Epic 2: Auth & Onboarding"
---

# Tasks: User Authentication & Onboarding (Social Auth)

**Input**: Design documents from `/Users/bogdan/eql/ui/specs/002-2-auth/`
**Prerequisites**: `/Users/bogdan/eql/ui/specs/002-2-auth/plan.md`, `/Users/bogdan/eql/ui/specs/002-2-auth/spec.md`

## Format: `- [ ] [TaskID] [P?] [Story?] Description with file path`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[US#]**: User story label (US1..US4). Setup/Foundational/Polish tasks have no story label.
- **All tasks include absolute file paths**.

## Note on File Touches

During implementation, some additional repository files may be updated as part of tooling/workflow housekeeping (e.g. `docs/sprint-artifacts/*` status/archival, or root documentation updates). These are not functional requirements for Epic 2, but are expected maintenance changes.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Ensure dependencies + baseline conventions are in place before touching auth flows.

- [ ] T001 Add required Expo auth deps (`expo-auth-session`, `expo-crypto`, `expo-secure-store`) in `/Users/bogdan/eql/ui/package.json`
- [ ] T002 [P] Add Playwright auth env vars to `/Users/bogdan/eql/ui/.env.example` (e.g. `E2E_TEST_EMAIL`, `E2E_TEST_PASSWORD`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`)
- [ ] T003 [P] Ignore Playwright auth artifacts in `/Users/bogdan/eql/ui/.gitignore` (e.g. `/e2e/.auth/`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core auth infrastructure that MUST be complete before any user story work.

- [ ] T004 Define auth/session storage keys in `/Users/bogdan/eql/ui/lib/storageKeys.ts` (e.g. `SUPABASE_AUTH_STORAGE_KEY = 'eql-auth'`, React Query persist key)
- [ ] T005 [P] Implement cross-platform Supabase storage adapter in `/Users/bogdan/eql/ui/lib/supabaseStorage.ts` (SecureStore on native; `window.localStorage` on web)
- [ ] T006 Update Supabase client auth config in `/Users/bogdan/eql/ui/lib/supabase.ts` to use PKCE + platform storage (flowType, storage, `storageKey` from `lib/storageKeys.ts`)
- [ ] T007 [P] Expose a “clear persisted caches” helper in `/Users/bogdan/eql/ui/lib/clearLocalData.ts` (clears Supabase auth storage + React Query persisted cache + any onboarding local keys)
- [ ] T008 Update React Query persister to use an explicit key from `/Users/bogdan/eql/ui/lib/storageKeys.ts` in `/Users/bogdan/eql/ui/lib/queryClient.tsx`
- [ ] T009 Add OAuth helper utilities in `/Users/bogdan/eql/ui/lib/auth/oauth.ts`:
  - builds `redirectTo` as `/auth/callback?flow=login|signup&provider=google|apple`
  - native: opens returned URL via `WebBrowser.openAuthSessionAsync(url, redirectTo)`
  - callback: extracts `code` from URL and calls `supabase.auth.exchangeCodeForSession(code)`
- [ ] T010 Add web OAuth completion hook (`WebBrowser.maybeCompleteAuthSession()`) in `/Users/bogdan/eql/ui/app/_layout.tsx`
- [ ] T011 Add the auth callback route handler in `/Users/bogdan/eql/ui/app/(auth)/auth/callback.tsx` (parse `flow`, `provider`, `code`, exchange session, redirect accordingly)
- [ ] T012 [P] Add profile fetch hook using React Query + queryKeys factory in `/Users/bogdan/eql/ui/hooks/useUserProfile.ts` (reads `public.users` for current user id)
- [ ] T013 Create a migration to store auth provider in profile: `/Users/bogdan/eql/ui/supabase/migrations/20251215160000_add_auth_provider_to_users.sql` (add `auth_provider` column, backfill if possible)
- [ ] T014 Update `public.handle_new_user()` trigger to set `auth_provider` (and optionally `last_login_at`) in `/Users/bogdan/eql/ui/supabase/migrations/20251215160000_add_auth_provider_to_users.sql`
- [ ] T015 [P] Add shared UI button for providers in `/Users/bogdan/eql/ui/components/ui/SocialAuthButton.tsx` (standard loading state, `data-testid`, `accessibilityLabel`, and export via `/Users/bogdan/eql/ui/components/ui/index.ts`)
- [ ] T016 [P] Add i18n strings for social auth UI + errors in `/Users/bogdan/eql/ui/lib/i18n/en.ts`
- [ ] T017 Implement CI-friendly Playwright `storageState` generation in `/Users/bogdan/eql/ui/e2e/global-setup.ts` (sign in test user via Supabase, write `/Users/bogdan/eql/ui/e2e/.auth/storageState.json`)
- [ ] T018 Wire Playwright to use storageState in `/Users/bogdan/eql/ui/e2e/playwright.config.ts` (add `globalSetup` + `use.storageState`)

**Checkpoint**: Foundation ready — user stories can now be implemented and tested.

---

## Phase 3: User Story 1 — Sign Up with Social Auth (Priority: P1) 🎯 MVP

**Goal**: New users can create an account via Google/Apple OAuth and land in onboarding.

**Independent Test**: Visit signup screen, tap Google/Apple button, complete OAuth, confirm logged-in session + profile row exists, and onboarding screen is shown.

- [ ] T019 [P] [US1] Update signup UI to social-only in `/Users/bogdan/eql/ui/app/(auth)/signup.tsx` (remove email/password, add Google+Apple buttons with `data-testid`)
- [ ] T020 [US1] Implement signup OAuth start using `/Users/bogdan/eql/ui/lib/auth/oauth.ts` inside `/Users/bogdan/eql/ui/app/(auth)/signup.tsx` (flow=`signup`, error handling + retry UI)
- [ ] T021 [US1] Route post-signup callback to onboarding in `/Users/bogdan/eql/ui/app/(auth)/auth/callback.tsx` when `flow=signup`
- [ ] T022 [P] [US1] Add E2E test asserting signup buttons + authorize redirect URL in `/Users/bogdan/eql/ui/e2e/tests/auth-signup.spec.ts`

**Checkpoint**: US1 works independently (new-user sign-up path).

---

## Phase 4: User Story 2 — Login with Social Auth (Priority: P1)

**Goal**: Returning users can log in via Google/Apple and land on the dashboard; provider mismatch shows a clear error.

**Independent Test**: Visit login screen, complete OAuth, verify redirect to tabs; force provider mismatch and verify error message.

- [ ] T023 [P] [US2] Update login UI to social-only in `/Users/bogdan/eql/ui/app/(auth)/login.tsx` (remove email/password, add Google+Apple buttons with `data-testid`)
- [ ] T024 [US2] Implement login OAuth start using `/Users/bogdan/eql/ui/lib/auth/oauth.ts` inside `/Users/bogdan/eql/ui/app/(auth)/login.tsx` (flow=`login`, error handling + retry UI)
- [ ] T025 [US2] Implement provider mismatch behavior in `/Users/bogdan/eql/ui/app/(auth)/auth/callback.tsx`:
  - fetch `public.users.auth_provider` via `/Users/bogdan/eql/ui/hooks/useUserProfile.ts`
  - if mismatch (and profile has a provider), sign out + redirect back to `/login?error=provider_mismatch`
- [ ] T026 [US2] Render provider-mismatch error message from query params in `/Users/bogdan/eql/ui/app/(auth)/login.tsx` (copy and match spec text: “No account found with this provider”)
- [ ] T027 [P] [US2] Add E2E test for auth guard + login redirect using storageState in `/Users/bogdan/eql/ui/e2e/tests/auth-login.spec.ts`
- [ ] T028 [P] [US2] Add E2E test for provider mismatch error rendering in `/Users/bogdan/eql/ui/e2e/tests/auth-provider-mismatch.spec.ts`

**Checkpoint**: US2 works independently (returning-user login + mismatch error UX).

---

## Phase 5: User Story 3 — Session Persistence (Priority: P1)

**Goal**: Users remain logged in across app restarts and sessions refresh silently.

**Independent Test**: Log in, reload the app after some time, verify you remain authenticated; simulate expired session and verify redirect to login.

- [ ] T029 [US3] Ensure `onAuthStateChange` + initial `getSession` correctly manage `isLoading` and redirect logic in `/Users/bogdan/eql/ui/app/_layout.tsx`
- [ ] T030 [US3] Ensure native session persistence uses SecureStore storage adapter in `/Users/bogdan/eql/ui/lib/supabaseStorage.ts` (no AsyncStorage tokens)
- [ ] T031 [US3] Ensure web session persistence uses `window.localStorage` adapter in `/Users/bogdan/eql/ui/lib/supabaseStorage.ts`
- [ ] T032 [P] [US3] Add E2E test that storageState persists across reload (still lands in tabs) in `/Users/bogdan/eql/ui/e2e/tests/auth-session-persistence.spec.ts`

**Checkpoint**: US3 works independently (no repeated logins; guard behaves on expiry).

---

## Phase 6: User Story 4 — Logout (Priority: P2)

**Goal**: Logging out clears all local data and prevents access to protected routes.

**Independent Test**: While logged in, tap logout, confirm redirect to login, then try to navigate to tabs and confirm redirect back to login.

- [ ] T033 [US4] Implement a single “logout + clear local data” function in `/Users/bogdan/eql/ui/lib/auth/logout.ts` (Supabase signOut + auth store clear + queryClient.clear + persisted storage clear)
- [ ] T034 [US4] Update logout button handler to use `/Users/bogdan/eql/ui/lib/auth/logout.ts` in `/Users/bogdan/eql/ui/app/(tabs)/profile.tsx`
- [ ] T035 [P] [US4] Add E2E test for logout clearing access to protected routes in `/Users/bogdan/eql/ui/e2e/tests/auth-logout.spec.ts`

**Checkpoint**: US4 works independently (logout clears data + guard blocks).

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Consistency, docs, and hardening across all stories.

- [ ] T036 [P] Replace any remaining email/password auth copy in `/Users/bogdan/eql/ui/lib/i18n/en.ts`
- [ ] T037 [P] Ensure all interactive auth elements have `data-testid` in `/Users/bogdan/eql/ui/app/(auth)/login.tsx`
- [ ] T038 [P] Ensure all interactive auth elements have `data-testid` in `/Users/bogdan/eql/ui/app/(auth)/signup.tsx`
- [ ] T039 Update redirect URL documentation to match `/auth/callback` in `/Users/bogdan/eql/ui/specs/002-2-auth/quickstart.md`
- [ ] T040 Validate Playwright suite runs locally via `pnpm test:e2e` (adjust `/Users/bogdan/eql/ui/e2e/playwright.config.ts` if needed)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)** → blocks **Phase 2 (Foundational)**
- **Phase 2 (Foundational)** → blocks **all user stories**
- **US1/US2/US3 (P1)** can proceed after Phase 2, but:
  - US1 and US2 share the callback route + OAuth helper (Phase 2), so they can be done in parallel after Phase 2
  - US3 depends on correct storage + guard behavior (mostly Phase 2), so it can proceed after Phase 2 as well
- **US4 (P2)** depends on storage keys + clear-local-data helpers (Phase 2)

### User Story Completion Order (Recommended)

1) **US1 (P1)** — Signup flow + callback routing
2) **US2 (P1)** — Login flow + provider mismatch UX
3) **US3 (P1)** — Persistence + expiry guard behavior
4) **US4 (P2)** — Logout clearing

---

## Parallel Execution Examples (Post-Foundation)

### US1 (example)

Run in parallel after Phase 2:
- `T019` (signup UI) and `T022` (signup E2E test) can be worked in parallel.

### US2 (example)

Run in parallel after Phase 2:
- `T023` (login UI) and `T027` (login E2E) can be worked in parallel.

### US3 (example)

Run in parallel after Phase 2:
- `T029` (guard correctness) and `T032` (persistence E2E) can be worked in parallel.

### US4 (example)

Run in parallel after Phase 2:
- `T033` (logout helper) and `T035` (logout E2E) can be worked in parallel.
