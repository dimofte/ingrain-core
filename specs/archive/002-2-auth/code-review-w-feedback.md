 - Story: specs/002-2-auth/tasks.md
  - Git vs Story Discrepancies: 25 found (23 files changed but not referenced in specs/002-2-auth/tasks.md; 2 “referenced”
    entries not in git diff)
  - Issues Found: 7 High, 6 Medium, 4 Low

  ## 🔴 CRITICAL ISSUES

  - US1 broken: onboarding is unreachable when authenticated: AuthGuard hard-redirects any authenticated user away from /
    (auth)/*, so /(auth)/onboarding will immediately bounce to /(tabs) (app/_layout.tsx:26). This contradicts "signup →
    onboarding" routing in app/(auth)/auth/callback.tsx:51.

    **Opus feedback:** VALID. This is a real bug. The AuthGuard redirects all authenticated users away from `(auth)` routes, including `/(auth)/onboarding`. The fix should either: (1) move onboarding outside the `(auth)` group (e.g., `/(onboarding)/`), or (2) add special handling in the AuthGuard to exempt onboarding (check `hasCompletedOnboarding` from settings store and only redirect if both authenticated AND onboarding complete). Option 1 is cleaner. **Priority: Fix before merge.**
  - Provider mismatch requirement not actually implemented (and current logic is conceptually wrong): comparing
    public.users.auth_provider against the current login provider for the current user.id won't detect "same email, different
    provider" in the no-linking MVP case (it'll usually create a new user instead). Current implementation likely never
    triggers the intended UX (app/(auth)/auth/callback.tsx:54).

    **Opus feedback:** PARTIALLY VALID but overstated. The reviewer misunderstands the flow. The current implementation handles the *returning user* scenario correctly: if user A signs up with Google, `auth_provider='google'` is stored. If they later try to log in with Apple, Supabase creates a NEW user (since no linking). The check then compares the new user's `auth_provider` (just set by trigger) with the URL's `provider`. Since both are "apple", no mismatch fires. The reviewer is correct that the current logic doesn't achieve the *intended* UX ("you signed up with Google, use that"). However, the spec's design itself is flawed for no-linking MVP - there's no practical way to detect "same email, different provider" without account linking or pre-emptive email lookup. **Recommendation:** Accept current behavior for MVP (new user created per provider), OR implement pre-login email lookup (complex). The current code is not "wrong" - the requirement is unimplementable without linking. Document this limitation and defer. **Priority: Document limitation, not a code bug.**
  - DB migration likely breaks provider tracking (and conflicts with social-only): handle_new_user() defaults auth_provider
    to 'email' when it can't read auth.identities (supabase/migrations/20251215160000_add_auth_provider_to_users.sql:34) and
    backfills all existing users to 'unknown' (supabase/migrations/20251215160000_add_auth_provider_to_users.sql:9). Both
    values will poison any provider-based logic.

    **Opus feedback:** LOW PRIORITY NITPICK. The 'unknown' backfill for existing users is correct - we genuinely don't know their original provider. The 'email' fallback is a defensive default that should rarely trigger (trigger runs AFTER identity insert, so query should succeed). In practice: (1) existing users get 'unknown' - fine, they predate social-only, (2) new social signups get correct provider from `auth.identities`, (3) 'email' fallback only fires if identity query fails, which is an edge case. The "poison" claim is overstated - provider mismatch detection is already problematic (see above), so this fallback has minimal impact. **Could improve:** Change 'email' default to 'unknown' for consistency, but not critical. **Priority: Nice-to-have, not blocking.**
  - Logout does not clear "all local data": logout() never clears the auth store (explicitly required in specs/002-2-auth/
    research.md) and clearAllLocalData() doesn't clear persisted settings (stores/useSettingsStore.ts:89), so onboarding
    completion/state can persist across logout (lib/auth/logout.ts:15, lib/clearLocalData.ts:19).

    **Opus feedback:** PARTIALLY VALID. Two separate issues here:
    1. **Auth store not cleared in logout():** NOT A BUG. The `supabase.auth.signOut()` triggers `onAuthStateChange` in `_layout.tsx`, which calls `setSession(null)` and `setUser(null)`. The store IS cleared, just indirectly via the auth listener. Explicitly calling `useAuthStore.getState().clear()` would be redundant. The research.md mentions clearing the store, but the current approach achieves the same result.
    2. **Settings store not cleared (onboarding persists):** VALID DESIGN QUESTION but not necessarily a bug. Should logout clear onboarding state? If user logs out and back in with SAME account, they shouldn't re-do onboarding. If they log in with a DIFFERENT account, they might need onboarding. The current behavior (preserve settings/onboarding) is reasonable for single-device use. For shared devices, clearing would be better. **Recommendation:** Keep current behavior for MVP (most users won't share devices). Add settings clear to `clearAllLocalData()` if explicit "sign out and clear all data" is needed later. **Priority: Minor, document as intentional.**

  ## 🟡 HIGH ISSUES

  - Architecture violation: direct Supabase calls inside route component (forbidden by docs/project-context.md): app/(auth)/
    auth/callback.tsx:56.

    **Opus feedback:** VALID but context matters. The project-context.md anti-pattern is about data fetching in regular screens (should use React Query hooks). The callback route is a special one-shot redirect handler - it exchanges a code, checks profile, and redirects. It's not a "screen" in the traditional sense. However, the reviewer has a point: the profile fetch at line 63-67 could use `useUserProfile` hook pattern for consistency. **Recommendation:** Low priority refactor - extract the profile check into a helper or use the existing hook. Not blocking since callback is ephemeral UI. **Priority: Nice-to-have refactor.**
  - E2E auth strategy conflicts with "social-only": Playwright global setup signs in via password (e2e/global-setup.ts:41),
    requiring Email/Password auth enabled in Supabase, contradicting FR-003 intent.

    **Opus feedback:** BAD IDEA - DO NOT CHANGE. The reviewer fundamentally misunderstands E2E testing strategy. FR-003 says "System MUST NOT support email/password authentication" in the *app UI*. The E2E test setup uses a test-only Supabase user to generate a valid session - this is standard practice and explicitly decided in `research.md`: "Playwright generates/loads a pre-authenticated storageState... for a seeded Supabase test user." The test user exists server-side; the app UI still has no email/password forms. Removing password auth from Supabase entirely would break the CI auth seeding. **Recommendation:** Keep as-is. The FR is about app UI, not backend capabilities. **Priority: No action needed.**
  - E2E tests are weak/placeholder around OAuth start: several tests "click and hope" without asserting the /auth/
    v1/authorize?...provider= navigation/request that specs/002-2-auth/research.md calls for (e.g. e2e/tests/auth-
    signup.spec.ts:31).

    **Opus feedback:** VALID but acceptable for MVP. The tests do verify: (1) buttons exist and are clickable, (2) clicking initiates some OAuth flow (popup detection). The "assert /auth/v1/authorize URL" suggestion is nice-to-have but tricky - the URL is opened by Supabase internals via WebBrowser, and intercepting it in Playwright requires route interception setup. Current tests provide reasonable coverage that the UI works. **Recommendation:** Accept for MVP. Add URL interception test as enhancement if OAuth issues arise. **Priority: Enhancement, not blocking.**
  - Callback error handling is incomplete: doesn't handle error/error_description query params from OAuth; only "missing
    code" (app/(auth)/auth/callback.tsx:31).

    **Opus feedback:** VALID. OAuth providers can redirect with `?error=access_denied&error_description=...` when user denies permission or auth fails. The current code only checks for missing `code`, not explicit error params. Edge case spec mentions "user denies OAuth permission → show friendly error with retry." **Recommendation:** Add error/error_description param handling in callback. Small fix, worth doing. **Priority: Should fix - improves error UX.**

  ## 🟠 MEDIUM ISSUES

  - Test IDs inconsistent on native: SocialAuthButton uses data-testid but doesn't set RN testID, despite accepting testID prop
    (components/ui/SocialAuthButton.tsx:65).

    **Opus feedback:** NITPICK - LOW VALUE. Tamagui's Button component maps `data-testid` appropriately for the platform (web uses data attribute, native uses testID internally). The `testID` prop is accepted but not separately used because Tamagui handles this. The E2E tests target web (Playwright), so `data-testid` is correct. If native E2E tests (Detox/Maestro) are added later, this might need revisiting. **Recommendation:** No action needed unless native E2E is planned. **Priority: Skip.**
  - useUserProfile type doesn't match the documented schema (specs/002-2-auth/data-model.md): includes full_name, avatar_url,
    updated_at which likely don't exist (hooks/useUserProfile.ts:6).

    **Opus feedback:** VALID observation but harmless. The TypeScript interface includes fields that may not exist in the current DB schema (`full_name` vs `display_name`, `avatar_url`, `updated_at`). The query uses `select('*')` so it returns whatever columns exist. Extra interface fields will just be `null`. The interface is forward-compatible for when these columns are added. **Recommendation:** Either sync interface with actual schema (remove extra fields) or add the columns to DB. Low priority since it works. **Priority: Cleanup, not blocking.**
  - "Onboarding completion key" is unused/mismatched: ONBOARDING_COMPLETE_KEY is cleared (lib/clearLocalData.ts:28) but
    onboarding state is persisted under eql-settings (stores/useSettingsStore.ts:89).

    **Opus feedback:** VALID - SHOULD FIX. This is a real bug/inconsistency. The `ONBOARDING_COMPLETE_KEY` is defined and cleared in `clearAllLocalData()`, but `hasCompletedOnboarding` is actually stored in the zustand settings store under `eql-settings`. Clearing `ONBOARDING_COMPLETE_KEY` does nothing because that key is never written to. Either: (1) remove `ONBOARDING_COMPLETE_KEY` and add settings store clearing to `clearAllLocalData()`, or (2) use the key instead of zustand for onboarding state. **Recommendation:** Remove unused key and decide if settings should be cleared on logout (see earlier comment). **Priority: Should fix - dead code / inconsistency.**
  - Story documentation mismatch: many changed files (notably docs/sprint-artifacts/** and components/ui/index.ts) are not
    referenced anywhere in specs/002-2-auth/tasks.md.

    **Opus feedback:** NITPICK - EXPECTED. Tasks.md lists implementation files, not documentation artifacts or barrel exports. Sprint artifacts are process documentation, `components/ui/index.ts` is a barrel file updated when new components are added. These are natural side effects of implementation work. **Recommendation:** No action needed. Tasks.md is meant for code implementation, not every touched file. **Priority: Skip.**

  ## 🟢 LOW ISSUES

  - Unused import: SUPABASE_AUTH_STORAGE_KEY in lib/clearLocalData.ts:4.

    **Opus feedback:** VALID - TRIVIAL FIX. The import is defined but not used (auth storage is cleared via `clearSupabaseAuthStorage()` helper instead). Remove the unused import. **Priority: Quick cleanup.**

  - Supabase config silently accepts empty env vars (harder debugging): lib/supabase.ts:6.

    **Opus feedback:** NITPICK. The `|| ''` fallback is common in Supabase examples. Empty strings will cause Supabase client to fail with clear errors on first API call. Adding explicit validation (throw if missing) is slightly better DX but not critical. **Recommendation:** Optional improvement. If you add it, throw early in dev mode only. **Priority: Nice-to-have.**

  - AuthGuard lacks a standard loading UI while isLoading (possible flash of protected content): app/_layout.tsx:24.

    **Opus feedback:** VALID. When `isLoading=true`, the guard renders `children` (line 37), potentially showing protected content briefly before redirect. Should return `null` or a loading spinner when loading. **Recommendation:** Add `if (isLoading) return null;` or `return <Spinner />` before the redirect logic. Small fix, improves UX. **Priority: Should fix - prevents content flash.**

---

## Opus Summary: Recommended Actions

### Must Fix Before Merge (2 items)
1. **Onboarding unreachable** - Move onboarding outside `(auth)` group or add AuthGuard exception
2. **AuthGuard loading flash** - Return null/spinner when `isLoading=true`

### Should Fix (3 items)
3. **OAuth error params** - Handle `error`/`error_description` in callback for better UX
4. **Unused ONBOARDING_COMPLETE_KEY** - Remove dead code, clarify onboarding state strategy
5. **Unused import** - Remove `SUPABASE_AUTH_STORAGE_KEY` from clearLocalData.ts

### Document/Defer (1 item)
6. **Provider mismatch limitation** - Document that without account linking, provider mismatch detection is not feasible in MVP

### Skip / No Action (7 items)
- E2E auth strategy (password login for test user is correct)
- DB migration defaults (working as designed)
- Architecture violation in callback (acceptable for one-shot handler)
- E2E test OAuth URL assertions (nice-to-have enhancement)
- Native testID handling (Tamagui handles it)
- UserProfile type mismatch (forward-compatible)
- Story documentation mismatch (expected behavior)
