# Quickstart: Epic 2 — Auth & Onboarding (Social Auth)

Spec: `/Users/bogdan/eql/ui/specs/002-2-auth/spec.md`

## 1) Environment

From repo root (`/Users/bogdan/eql/ui`):

- Copy `.env.example` → `.env` (or your preferred env file) and set:
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY`

## 2) Supabase configuration

### OAuth providers

In Supabase Dashboard:

- Enable **Google** provider
- Enable **Apple** provider (iOS + web in this plan)

Add redirect URLs for:

- **Native (Expo scheme)**: `eql://auth/callback`
- **Web dev** (example): `http://localhost:8081/auth/callback`
- **Web prod**: `https://<your-domain>/auth/callback`

### Manual identity linking

Not used in MVP (account linking deferred).

## 3) Expo dependencies (native secure storage + OAuth redirects)

Install Expo modules used for secure session persistence and OAuth redirects:

- `expo-secure-store`
- `expo-auth-session` + `expo-crypto` (peer dependency)
- (already present) `expo-web-browser`

## 4) Run

- Start Supabase locally (optional): `pnpm supabase:start`
- Start the app: `pnpm start` (web) or `pnpm ios` / `pnpm android`

## 5) E2E mode (CI-friendly)

This plan avoids real Google/Apple login in CI by using Playwright `storageState` (no app code bypass):

- Seed a test user in Supabase (or use a dedicated test project).
- Playwright authenticates that user (Node side) and saves a `storageState` file.
- Tests run with `storageState` preloaded so the app starts authenticated.
