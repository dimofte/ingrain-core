# Phase 1 Data Model: Auth & Onboarding (Social Auth)

Source spec: `/Users/bogdan/eql/ui/specs/002-2-auth/spec.md`

## Overview

Auth is provided by **Supabase Auth** (managed `auth.*` schema). Application profile data lives in **public** schema tables and is created automatically on first sign-in.

## Entities

### 1) Auth User (`auth.users`) (Supabase-managed)

**Purpose**: Canonical identity + auth metadata, created by Supabase during OAuth sign-in.

Key fields (conceptual; Supabase-managed):
- `id: uuid` (PK)
- `email: text | null` (Apple relay email possible; may be hidden/absent depending on provider settings)
- `app_metadata: jsonb` (includes provider information and other auth metadata)
- `user_metadata: jsonb` (name/display name, etc — provider-dependent)
- `identities: UserIdentity[]` (linked providers/identities)

### 2) App User Profile (`public.users`) (application table)

**Table**: `public.users` (see migration `supabase/migrations/20251209182146_initial_schema.sql`)

**Purpose**: App-specific profile + onboarding/preferences, keyed by `auth.users.id`.

Fields:
- `id: uuid` (PK, FK → `auth.users.id`, cascade delete)
- `email: text | null`
- `display_name: text | null`
- `timezone: text | null`
- `onboarding_completed: boolean` (default `false`)
- `notifications_enabled: boolean` (default `true`)
- `notification_time: time | null`
- `notification_types: text[] | null`
- `last_notification_at: timestamptz | null`
- `created_at: timestamptz` (default `now()`)
- `last_login_at: timestamptz | null`

**Validation rules**
- `id` must equal the authenticated Supabase user id.
- `email` may be null (Apple “Hide My Email”, provider configurations).

### 3) User Streak (`public.user_streaks`)

**Table**: `public.user_streaks`

**Purpose**: Initialized automatically on first sign-in; referenced by later epics.

Relationship:
- `public.user_streaks.user_id` (PK, FK → `public.users.id`)

### 4) Session (client-side)

**Type**: `Session` from `@supabase/supabase-js`

Key fields (conceptual):
- `access_token: string`
- `refresh_token: string`
- `expires_at: number`
- `user: User`

Storage requirements:
- Native: persisted via `expo-secure-store`
- Web: persisted via `window.localStorage`

### 5) User Identity (linked auth providers)

**Type**: `UserIdentity` (from Supabase auth client)

**Purpose**: Supports `FR-008` via manual identity linking.

Key fields (conceptual):
- `identity_id: string`
- `provider: string` (e.g., `google`, `apple`)
- `created_at: string`

## Automated Profile Creation

On first sign-in, the DB trigger `public.handle_new_user()` inserts:
- `public.users (id, email, display_name)`
- `public.user_streaks (user_id)`

This trigger runs `AFTER INSERT ON auth.users`.

## State Transitions

### Auth state

- `SignedOut` → user presses OAuth button → `OAuthInProgress`
- `OAuthInProgress` → redirect callback received with `code` → `ExchangingCode`
- `ExchangingCode` → `SignedIn` (session stored + auth store updated)
- `SignedIn` → logout → `SignedOut` (session cleared, caches cleared)

### Onboarding state

`public.users.onboarding_completed`:
- `false` (new user) → completes onboarding → `true`

