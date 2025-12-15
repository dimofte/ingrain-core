# Phase 0 Research: Auth & Onboarding (Social Auth)

This document resolves all open technical questions for `specs/002-2-auth/spec.md` and records implementation decisions.

## Decisions

### 1) OAuth flow approach (Expo + Supabase)

- **Decision**: Use Supabase Auth OAuth with PKCE (`supabase.auth.signInWithOAuth`) and handle the callback code via `supabase.auth.exchangeCodeForSession(code)` on native and web.
- **Rationale**:
  - Supabase client supports OAuth with PKCE (`signInWithOAuth`) and PKCE code exchange (`exchangeCodeForSession`), which fits Expo’s browser-based authentication patterns.
  - Expo provides `expo-web-browser` (`openAuthSessionAsync`) and `expo-auth-session` (`makeRedirectUri`) to implement a reliable cross-platform redirect flow.
- **Implementation notes**:
  - Redirect URI:
    - Native: `eql://auth/callback` (based on `app.json` `expo.scheme = "eql"`).
    - Web: `https://<your-domain>/auth/callback` (or `http://localhost:<port>/auth/callback` for dev).
  - Add `WebBrowser.maybeCompleteAuthSession()` in the web entrypoint for proper completion of the popup-based flow.
  - Use `flowType: 'pkce'` in Supabase client auth config.
- **Alternatives considered**:
  - Implicit flow: rejected (deprecated / less secure; Expo docs recommend avoiding implicit).
  - Provider-native SDKs (Google/Apple native modules): rejected for now (heavier integration; Supabase OAuth is sufficient for MVP).

### 2) Deep linking + callback routing

- **Decision**: Add a dedicated Expo Router route for auth callback handling: `app/(auth)/callback.tsx` (or equivalent), which:
  - extracts `code` from the redirect URL,
  - calls `supabase.auth.exchangeCodeForSession(code)`,
  - routes to onboarding or tabs depending on onboarding state.
- **Rationale**: Keeps OAuth parsing isolated and avoids coupling auth callback parsing to root layout effects.
- **Alternatives considered**:
  - Handling everything in `app/_layout.tsx` via `Linking` listeners: rejected (harder to test and reason about).

### 3) Session persistence storage (native vs web)

- **Decision**: Configure Supabase auth storage as:
  - Native: `expo-secure-store` wrapper implementing Supabase storage interface.
  - Web: `window.localStorage` wrapper implementing the same interface.
- **Rationale**:
  - Requirement `FR-006` mandates secure storage on native; Expo SecureStore is the platform-appropriate choice.
  - Web localStorage aligns with Supabase web expectations and is explicitly required.
- **Alternatives considered**:
  - AsyncStorage everywhere (current state in `lib/supabase.ts`): rejected (not secure for tokens on native).

### 4) Account linking (multiple providers per user)

- **Decision (chosen)**: **No account linking in MVP**.
  - If a user tries to log in with a different provider than they originally used, show a clear error (“No account found with this provider”).
  - Do not expose any “link provider” UI in Profile/Settings.
- **Rationale**: Reduces scope and avoids identity-merge complexity for MVP.
- **Alternatives considered**:
  - Manual linking via Supabase `linkIdentity()`: deferred to a later epic.
  - Auto-link by email: rejected (can create confusing/security-sensitive merges; Apple relay emails complicate).

### 5) User profile creation on first sign-in

- **Decision**: Rely on existing DB trigger `public.handle_new_user()` on `auth.users` insert to create:
  - `public.users` row and `public.user_streaks` row.
- **Rationale**: Centralized in DB; works regardless of client platform/provider.
- **Alternatives considered**:
  - Client-side upsert after login: rejected (more failure modes; harder to keep consistent).

### 6) Logout data clearing

- **Decision**: On logout, clear:
  - Supabase session (`supabase.auth.signOut()`),
  - in-memory auth store (`useAuthStore.clear()`),
  - TanStack Query cache (`queryClient.clear()`),
  - persisted query cache (AsyncStorage persister) and any other persisted auth/session keys.
- **Rationale**: Matches `FR-010` (“clear all local data and query cache”).
- **Alternatives considered**:
  - Clearing only session + query cache (current state in `app/(tabs)/profile.tsx`): rejected (leaves persisted data behind).

### 7) E2E strategy for OAuth (Playwright)

- **Decision**: Add Playwright E2E coverage for the **user-facing auth UI** and **routing/guards**, and use a CI-friendly auth strategy:
  - **Primary (chosen)**: Playwright generates/loads a pre-authenticated `storageState` (localStorage) for a seeded Supabase test user so tests start already signed in.
  - **Secondary**: add a lightweight test that asserts the OAuth start action opens Supabase `/auth/v1/authorize?...provider=...` (without completing the provider flow).
- **Rationale**: Real Google/Apple OAuth is typically not feasible in deterministic CI; `storageState` enables stable end-to-end testing of post-auth flows without shipping any “bypass” code in the app.
- **Alternatives considered**:
  - App-embedded bypass (hidden button/route): rejected (extra surface area; avoid shipping bypass logic at all).
  - Full real OAuth in CI: rejected (brittle/slow; Apple is especially hard).
  - No E2E for auth: rejected (violates Constitution Principle I).

## Confirmed Product Choices (Confirmed)

These choices are required to complete Phase 1 design and Phase 2 planning.

1) **Apple sign-in on Web**: **supported** (iOS + web).
2) **CI/E2E auth approach**: **Playwright `storageState`** (no app code bypass).
3) **Account linking UX**: **no linking in MVP** (accept duplicates / provider mismatch error).
