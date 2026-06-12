# Implementation Plan: User Authentication & Onboarding (Social Auth)

**Branch**: `002-2-auth` | **Date**: 2025-12-15 | **Spec**: `/Users/bogdan/eql/ui/specs/002-2-auth/spec.md`
**Input**: Feature specification from `/Users/bogdan/eql/ui/specs/002-2-auth/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Replace email/password auth with Supabase social auth (Google + Apple), ensure 30-day session persistence (secure on native, localStorage on web), implement auth guards, manual identity linking, and clear logout semantics. See Phase 0 decisions in `/Users/bogdan/eql/ui/specs/002-2-auth/research.md`.

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here is presented in advisory capacity to guide
  the iteration process.
-->

**Language/Version**: TypeScript (tsc), React 19.1, Expo SDK 54  
**Primary Dependencies**: Expo Router, Tamagui, `@supabase/supabase-js`, TanStack Query v5, Zustand v4  
**Storage**: Supabase Postgres (server); client storage: `expo-secure-store` (native), `window.localStorage` (web), AsyncStorage for React Query persistence  
**Testing**: Playwright (primary E2E) + Jest (utilities only)  
**Target Platform**: iOS + Android + Web (Expo)  
**Project Type**: Mobile + Web application (Expo Router)  
**Performance Goals**: OAuth sign-up <30s (SC-001); returning users reach dashboard without re-auth (SC-002)  
**Constraints**: Social auth only (no email/password); offline-first for reads; consistent loading UI; strict component boundaries  
**Scale/Scope**: MVP scope (auth + onboarding + basic profile settings)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. E2E Testing First**: PASS — Phase 2 includes Playwright coverage for auth routing + UI, with a CI-friendly test auth strategy.
- **II. Query Key Factory**: PASS — any new React Query hooks for profile/identities must use `lib/queryKeys.ts`.
- **III. Offline-First Architecture**: PASS — auth requires network; read operations remain offline-capable and no auth writes are queued.
- **IV. Component Boundary Separation**: PASS — auth UI stays in `app/(auth)/*` and uses `components/ui` primitives only; no direct Supabase calls in domain/UI components.
- **V. Consistent Loading States**: PASS — OAuth in-progress/loading uses `Spinner`/`LoadingSkeleton` from `components/ui`.

**Post-Design Re-check (after Phase 1)**: PASS — Phase 1 artifacts align with these gates.

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)
<!--
  ACTION REQUIRED: Replace the placeholder tree below with the concrete layout
  for this feature. Delete unused options and expand the chosen structure with
  real paths (e.g., apps/admin, packages/something). The delivered plan must
  not include Option labels.
-->

```text
app/
├── (auth)/
│   ├── _layout.tsx
│   ├── login.tsx
│   ├── signup.tsx
│   └── onboarding.tsx
├── (tabs)/
│   ├── _layout.tsx
│   ├── index.tsx
│   ├── course/
│   ├── lesson/
│   ├── practice.tsx
│   └── profile.tsx
└── _layout.tsx

lib/
├── supabase.ts
├── queryClient.tsx
└── queryKeys.ts

stores/
└── useAuthStore.ts

components/
├── ui/
└── domain/

e2e/
└── tests/

supabase/
└── migrations/
```

**Structure Decision**: Single Expo codebase with Expo Router route groups (`app/(auth)` and `app/(tabs)`), Supabase client in `lib/`, global state in `stores/`, and Playwright E2E in `e2e/tests/`.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**
None.

## Phase 0 Output: Research

- `/Users/bogdan/eql/ui/specs/002-2-auth/research.md`

## Phase 1 Output: Design & Contracts

- Data model: `/Users/bogdan/eql/ui/specs/002-2-auth/data-model.md`
- Contracts: `/Users/bogdan/eql/ui/specs/002-2-auth/contracts/supabase-auth.openapi.yaml`
- Dev quickstart: `/Users/bogdan/eql/ui/specs/002-2-auth/quickstart.md`

## Phase 2 Plan: Implementation Outline

### UI + Routing

1) Replace email/password screens with social auth UI:
   - Login + signup screens render Google + Apple buttons (Apple supported on web).
   - All interactive elements have `data-testid`.
   - Use standard loading components (`Spinner` / `LoadingSkeleton`) during auth.

2) Add auth callback route:
   - `/auth/callback` parses `code` and exchanges via `supabase.auth.exchangeCodeForSession(code)`.
   - Redirect:
     - new user → onboarding
     - returning user → tabs

3) Harden auth guard behavior:
   - Keep `AuthGuard` route protection in `app/_layout.tsx`.
   - Ensure “session expired” routes user to login.

### Auth Client + Storage

4) Update Supabase client config in `lib/supabase.ts`:
   - `flowType: 'pkce'`
   - Storage:
     - native: SecureStore-backed storage adapter
     - web: localStorage-backed adapter

5) Ensure session persistence and refresh:
   - Confirm `onAuthStateChange` updates `useAuthStore`.
   - Confirm 30-day persistence via Supabase project settings (refresh token/session TTL).

### Account Linking (FR-008)

6) Defer account linking in MVP:
   - If user attempts login with a different provider, show a clear error (“No account found with this provider”).
   - (Follow-up epic) Add linking UI later using Supabase `linkIdentity()` / `unlinkIdentity()`.

### Logout Semantics (FR-010)

7) Implement “clear all local data”:
   - Supabase sign out + auth store clear + query cache clear.
   - Clear persisted caches (AsyncStorage persister keys) and any auth/session keys.

### Testing (Constitution Principle I)

8) Add Playwright E2E coverage:
   - Auth guard redirect unauthenticated → login.
   - Auth screen buttons visible with correct test ids.
   - CI-friendly auth path using Playwright `storageState` (no app code bypass).
    - Provider mismatch shows user-friendly error.

## Deferred Requirement (FR-008)

The feature spec includes **FR-008: account linking**. This plan treats it as **DEFERRED / REFERENCE ONLY** for MVP; implement the provider mismatch error UX now, and schedule linking for a later epic.
