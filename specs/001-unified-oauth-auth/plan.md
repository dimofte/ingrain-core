# Implementation Plan: Unified OAuth Authentication

**Branch**: `001-unified-oauth-auth` | **Date**: 2025-12-16 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-unified-oauth-auth/spec.md`

## Summary

Unify the existing separate login and signup screens into a single OAuth-only authentication screen. Remove the login/signup flow distinction since OAuth providers handle identity automatically. Enable Apple OAuth as a feature-flagged option alongside the existing Google OAuth. Retain email/password authentication capability only for E2E testing (not exposed in UI).

## Technical Context

**Language/Version**: TypeScript (strict mode)
**Primary Dependencies**: Expo SDK, React Native Web, Tamagui, Supabase Auth, Expo Router, react-i18next
**Storage**: Supabase (PostgreSQL) + AsyncStorage for session persistence
**Testing**: Playwright (E2E), Jest (unit - logic only)
**Target Platform**: Web (PWA) + iOS/Android via Expo
**Project Type**: Mobile + Web (unified codebase via Expo)
**Performance Goals**: Authentication completion in <30 seconds (including OAuth provider round-trip)
**Constraints**: 30-day session persistence, offline-capable session restoration
**Scale/Scope**: MVP: 100-500 beta users

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. E2E Testing First | ✅ PASS | E2E tests exist in `/e2e/tests/auth-*.spec.ts`, will update for unified flow |
| II. Query Key Factory | ✅ N/A | Auth uses Supabase client directly, no TanStack Query keys needed |
| III. Offline-First Architecture | ✅ PASS | Session persistence via AsyncStorage, works offline for session restoration |
| IV. Component Boundary Separation | ✅ PASS | Auth components in correct locations per project-context.md |
| V. Consistent Loading States | ✅ PASS | Uses `<Spinner />` in SocialAuthButton.tsx |

**Gate Status**: ✅ PASSED - No violations

## Project Structure

### Documentation (this feature)

```text
specs/001-unified-oauth-auth/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── auth-flow.openapi.yaml
└── tasks.md             # Phase 2 output (via /speckit.tasks)
```

### Source Code (repository root)

```text
# Existing files to modify
app/(auth)/
├── _layout.tsx          # Auth route group layout (keep)
├── login.tsx            # REMOVE - merge into index.tsx
├── signup.tsx           # REMOVE - merge into index.tsx
├── index.tsx            # NEW - unified auth screen
├── onboarding.tsx       # Keep for post-auth onboarding
└── auth/
    └── callback.tsx     # OAuth callback handler (modify to remove flow param)

lib/auth/
├── oauth.ts             # OAuth flow logic (modify to enable Apple, remove flow distinction)
├── callback.ts          # Callback processing (modify)
└── logout.ts            # Logout logic (keep)

components/ui/
└── SocialAuthButton.tsx # Social auth button (modify to support Apple)

lib/i18n/
└── en.ts                # English translations (add unified auth strings)

# E2E tests to update
e2e/tests/
├── auth-signup.spec.ts  # REMOVE or rename
├── auth-login.spec.ts   # Modify for unified flow
├── auth-logout.spec.ts  # Keep
└── auth-unified.spec.ts # NEW - unified auth flow tests

# Supabase config
supabase/
└── config.toml          # Enable Apple OAuth provider
```

**Structure Decision**: Web application pattern - frontend uses existing `/app` directory with Expo Router file-based routing. No backend changes needed as Supabase handles OAuth.

## Complexity Tracking

> No Constitution violations to justify.

| Aspect | Complexity | Rationale |
|--------|------------|-----------|
| OAuth Flow | Low | Reusing existing `lib/auth/oauth.ts` infrastructure |
| Apple OAuth | Medium | New provider, but Supabase handles the complexity |
| Screen Unification | Low | Merge two similar screens into one |
| E2E Testing | Medium | Need to update multiple test files |

## Implementation Phases

### Phase 1: Core OAuth Unification (P1)

1. Create unified auth screen (`app/(auth)/index.tsx`)
2. Update `lib/auth/oauth.ts` to remove flow distinction
3. Update OAuth callback to remove flow parameter
4. Remove separate login.tsx and signup.tsx
5. Update routing to default to unified screen

### Phase 2: Apple OAuth Support (P2)

1. Enable Apple provider in `supabase/config.toml`
2. Add feature flag for Apple OAuth visibility
3. Update `SocialAuthButton.tsx` for Apple provider
4. Update i18n strings for Apple
5. Handle Apple "Hide My Email" as separate identity

### Phase 3: E2E Test Updates

1. Remove/rename auth-signup.spec.ts
2. Update auth-login.spec.ts for unified flow
3. Create auth-unified.spec.ts for comprehensive testing
4. Ensure E2E email/password path works for test automation

## Dependencies

| Dependency | Type | Status |
|------------|------|--------|
| Supabase Auth | External | ✅ Configured |
| Google OAuth | External | ✅ Working |
| Apple OAuth | External | ⏳ Needs Supabase config + Apple Developer setup |
| Expo WebBrowser | Internal | ✅ Working |
| Expo Linking | Internal | ✅ Working |

## Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Apple Developer setup delays | Medium | Feature-flag Apple OAuth; ship Google-only first |
| Breaking existing auth flow | High | E2E tests ensure no regression |
| Session migration issues | Low | No session format changes, just flow changes |
