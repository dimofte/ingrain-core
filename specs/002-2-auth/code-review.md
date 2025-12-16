  - Story: specs/002-2-auth/tasks.md
  - Git vs Story Discrepancies: 25 found (23 files changed but not referenced in specs/002-2-auth/tasks.md; 2 “referenced”
    entries not in git diff)
  - Issues Found: 7 High, 6 Medium, 4 Low

  ## 🔴 CRITICAL ISSUES

  - US1 broken: onboarding is unreachable when authenticated: AuthGuard hard-redirects any authenticated user away from /
    (auth)/*, so /(auth)/onboarding will immediately bounce to /(tabs) (app/_layout.tsx:26). This contradicts “signup →
    onboarding” routing in app/(auth)/auth/callback.tsx:51.
  - Provider mismatch requirement not actually implemented (and current logic is conceptually wrong): comparing
    public.users.auth_provider against the current login provider for the current user.id won’t detect “same email, different
    provider” in the no-linking MVP case (it’ll usually create a new user instead). Current implementation likely never
    triggers the intended UX (app/(auth)/auth/callback.tsx:54).
  - DB migration likely breaks provider tracking (and conflicts with social-only): handle_new_user() defaults auth_provider
    to 'email' when it can’t read auth.identities (supabase/migrations/20251215160000_add_auth_provider_to_users.sql:34) and
    backfills all existing users to 'unknown' (supabase/migrations/20251215160000_add_auth_provider_to_users.sql:9). Both
    values will poison any provider-based logic.
  - Logout does not clear “all local data”: logout() never clears the auth store (explicitly required in specs/002-2-auth/
    research.md) and clearAllLocalData() doesn’t clear persisted settings (stores/useSettingsStore.ts:89), so onboarding
    completion/state can persist across logout (lib/auth/logout.ts:15, lib/clearLocalData.ts:19).

  ## 🟡 HIGH ISSUES

  - Architecture violation: direct Supabase calls inside route component (forbidden by docs/project-context.md): app/(auth)/
    auth/callback.tsx:56.
  - E2E auth strategy conflicts with “social-only”: Playwright global setup signs in via password (e2e/global-setup.ts:41),
    requiring Email/Password auth enabled in Supabase, contradicting FR-003 intent.
  - E2E tests are weak/placeholder around OAuth start: several tests “click and hope” without asserting the /auth/
    v1/authorize?...provider= navigation/request that specs/002-2-auth/research.md calls for (e.g. e2e/tests/auth-
    signup.spec.ts:31).
  - Callback error handling is incomplete: doesn’t handle error/error_description query params from OAuth; only “missing
    code” (app/(auth)/auth/callback.tsx:31).

  ## 🟠 MEDIUM ISSUES

  - Test IDs inconsistent on native: SocialAuthButton uses data-testid but doesn’t set RN testID, despite accepting testID prop
    (components/ui/SocialAuthButton.tsx:65).
  - useUserProfile type doesn’t match the documented schema (specs/002-2-auth/data-model.md): includes full_name, avatar_url,
    updated_at which likely don’t exist (hooks/useUserProfile.ts:6).
  - “Onboarding completion key” is unused/mismatched: ONBOARDING_COMPLETE_KEY is cleared (lib/clearLocalData.ts:28) but
    onboarding state is persisted under eql-settings (stores/useSettingsStore.ts:89).
  - Story documentation mismatch: many changed files (notably docs/sprint-artifacts/** and components/ui/index.ts) are not
    referenced anywhere in specs/002-2-auth/tasks.md.

  ## 🟢 LOW ISSUES

  - Unused import: SUPABASE_AUTH_STORAGE_KEY in lib/clearLocalData.ts:4.
  - Supabase config silently accepts empty env vars (harder debugging): lib/supabase.ts:6.
  - AuthGuard lacks a standard loading UI while isLoading (possible flash of protected content): app/_layout.tsx:24.
