# Story 1.8: Add Frontend i18n Plumbing (English-Only)

Status: done
Epic: 1 - Project Foundation & Infrastructure
Story Key: 1-8-add-frontend-i18n-plumbing-english-only
Prerequisites: Story 1.5 (routing)

## Story

As a developer,
I want to add lightweight i18n support for UI copy with an English baseline,
so that the app is translation-ready without over-engineering while we are English-only.

## Acceptance Criteria

1. **Given** the app has an Expo Router root layout  
   **When** the app starts (web + native)  
   **Then** i18n is initialized at startup and translations can be resolved via `t('...')`

2. **Given** i18n is initialized  
   **When** the app starts  
   **Then** the default locale is `en` and there is no in-app language switch UI (for now)

3. **Given** the app has UI chrome strings (buttons/labels/errors/placeholders)  
   **When** those UI elements render  
   **Then** they retrieve strings via `t('...')` (no new hardcoded UI copy)

4. **Given** the app has an English baseline  
   **When** i18n resources are loaded  
   **Then** an `en` translation resource file exists and is the single source of UI copy strings

5. **Given** these screens/components exist  
   **When** the story is complete  
   **Then** their UI chrome strings are migrated to `t('...')`:
   - `app/(auth)/login.tsx`
   - `app/(auth)/signup.tsx`
   - `app/(auth)/onboarding.tsx`
   - `components/ui/EmptyState.tsx`
   - `components/ui/Spinner.tsx`

6. **Given** unit/E2E tests assert English strings today  
   **When** the test suite runs  
   **Then** tests continue to pass while the default locale remains `en`

## Tasks / Subtasks

- [x] Task 1: Add i18n dependencies (AC: 1, 4)
  - [x] 1.1 Add `i18next` + `react-i18next`
  - [x] 1.2 Ensure bundling works on web + native

- [x] Task 2: Create i18n resources + initialization (AC: 1, 2, 4)
  - [x] 2.1 Create `lib/i18n/` with `en` resources (single namespace to start)
  - [x] 2.2 Create an init entrypoint that sets `lng: 'en'` and `fallbackLng: 'en'`

- [x] Task 3: Wire i18n into app startup (AC: 1, 2)
  - [x] 3.1 Initialize i18n at startup in `app/_layout.tsx` (or via an imported init module)
  - [x] 3.2 Ensure `t('...')` is available in screens/components via `useTranslation()`

- [x] Task 4: Migrate existing UI chrome strings (AC: 3, 5)
  - [x] 4.1 Migrate `app/(auth)/login.tsx` UI strings to `t('...')`
  - [x] 4.2 Migrate `app/(auth)/signup.tsx` UI strings to `t('...')`
  - [x] 4.3 Migrate `app/(auth)/onboarding.tsx` UI strings to `t('...')`
  - [x] 4.4 Ensure `components/ui/EmptyState.tsx` and `components/ui/Spinner.tsx` remain UI-only and receive translated strings via props (no hardcoded UI copy)

- [x] Task 5: Testing/verification (AC: 6)
  - [x] 5.1 Add minimal unit test coverage for translation resolution in English
  - [x] 5.2 Ensure existing tests remain stable with default `en`

## Dev Notes

### Developer Context

**Scope:** Frontend i18n plumbing for UI chrome strings only (English-only baseline).

**Out of scope (explicit):**
- No database schema changes or translation tables in this story.
- No locale switch UI and no persisted locale preference yet.
- DB-backed content remains canonical English until DB localization is introduced later.

**Primary migration targets (UI chrome strings):**
- `app/(auth)/login.tsx` (placeholders, button labels, inline error strings)
- `app/(auth)/signup.tsx` (placeholders, button labels, inline error strings)
- `app/(auth)/onboarding.tsx` (headlines/paragraphs/button label)

**Key constraint from DB decision:** This story must align with `TD-DB-003`:
- Keep DB unchanged for now (canonical `en` in current tables).
- UI copy moves to app translations now.
- Future DB localization should be implemented via translation tables + a localized read surface with fallback to base English.

### Technical Requirements

- Default locale must be hardcoded to `en` for now (`lng: 'en'`, `fallbackLng: 'en'`).
- Use a single translation namespace/file initially to avoid early complexity; keep keys stable and descriptive.
- Do not translate DB-backed content in this story; DB content is treated as canonical English until DB localization is implemented.
- Preserve `data-testid` attributes; translation changes must not break selectors.

### Architecture Compliance

- Keep `/components/ui/*` free of business logic; prefer passing translated strings from screens/features rather than calling translation hooks inside UI primitives unless strictly necessary.
- Follow project structure conventions (`/lib/*` for cross-cutting utilities like i18n; `/app/*` for screens).
- Keep auth screens in `app/(auth)/*` aligned with routing/auth guard patterns in `app/_layout.tsx`.

### Library / Framework Requirements (Latest Versions)

**Required:**
- `i18next@25.7.2`
- `react-i18next@16.5.0`

**Optional (defer until locale detection/settings UI is needed):**
- `expo-localization@17.0.8`

**Rationale:** This is a minimal, widely adopted setup that works across Expo (native + web), enables `t('...')` from day one, and avoids introducing language-switch UI/state until the product actually ships additional locales.

### Project Structure Notes

**New files (suggested):**
- `lib/i18n/index.ts` (i18n init + exported `i18n` instance)
- `lib/i18n/en.ts` (English resource object; single namespace to start)

**Existing files to modify (expected):**
- `app/_layout.tsx` (initialize i18n early and/or provide i18n context)
- `app/(auth)/login.tsx` (use `t('...')` for UI chrome strings)
- `app/(auth)/signup.tsx` (use `t('...')` for UI chrome strings)
- `app/(auth)/onboarding.tsx` (use `t('...')` for UI chrome strings)

**No changes expected:**
- `supabase/*` (DB localization deferred)

### Testing Requirements

- Unit tests should continue asserting English strings while `lng` is hardcoded to `en`.
- Add at least one focused unit test verifying a representative key resolves to the expected English string (to catch “i18n not initialized” regressions).
- Preserve existing `data-testid` selectors in the auth screens; E2E selectors must remain stable.

### Previous Story Intelligence

- Auth screens already exist and contain hardcoded English UI copy that must be migrated (see `app/(auth)/*`).
- Root provider composition and auth guard logic live in `app/_layout.tsx`; i18n initialization should be added without breaking the current provider stack (`AppQueryProvider` → `TamaguiProvider` → `Theme` → `AuthGuard` → `Stack`).
- The codebase already uses the `@/*` path alias (see `tsconfig.json`), so new i18n modules can be imported as `@/lib/i18n/...` if desired.

### Git Intelligence Summary

- Branch includes recent documentation updates introducing Story 1.8 (`a64ebe1`).
- This story file is newly created in `docs/sprint-artifacts/` (untracked at time of creation).

### Latest Tech Information (Web Research)

- Latest stable versions (queried 2025-12-12):
  - `i18next@25.7.2`
  - `react-i18next@16.5.0`
  - `expo-localization@17.0.8` (optional; defer)
- Recommended baseline config for Expo/RN: set `react: { useSuspense: false }` to avoid Suspense-related runtime/test issues unless the app is explicitly using Suspense boundaries.

### Project Context Reference

- Keep UI primitives in `/components/ui` focused on UI only; prefer translating at screen/feature boundaries.
- Preserve existing `data-testid` values to avoid breaking E2E selectors and unit tests.

### References

- [Source: docs/epics.md#Story-1.8] Story definition and acceptance criteria
- [Source: docs/project-context.md#Critical-Implementation-Rules] `data-testid` conventions and implementation rules
- [Source: docs/project-context.md#Component-Placement] Component placement rules (`/components/ui`, `/lib`, `/stores`, `/hooks`)
- [Source: docs/architecture.md#Project-Structure] High-level folder structure and conventions
- [Source: docs/data/db-tech-decisions.md#TD-DB-003:-Localization-Strategy-for-DB-Backed-Content] DB localization decision (DB unchanged now; translation tables later; notes as-written)
- [Source: app/_layout.tsx] Root layout/provider initialization point
- [Source: app/(auth)/login.tsx] UI strings to migrate to `t('...')`
- [Source: app/(auth)/signup.tsx] UI strings to migrate to `t('...')`
- [Source: app/(auth)/onboarding.tsx] UI strings to migrate to `t('...')`

## Dev Agent Record

### Context Reference

<!-- Path(s) to story context XML will be added here by context workflow -->

### Agent Model Used

GPT-5.2 (Codex CLI)

### Debug Log References

- 2025-12-12: Story 1.8 created from `docs/sprint-artifacts/sprint-status.yaml` first backlog entry.
- 2025-12-12: Web research (package versions) via `pnpm view`: `i18next@25.7.2`, `react-i18next@16.5.0`, `expo-localization@17.0.8`.

### Completion Notes List

- Ultimate context engine analysis completed - comprehensive developer guide created.
- DB localization explicitly deferred per `TD-DB-003`; this story is UI i18n plumbing only.
- Successfully added i18next@25.7.2 and react-i18next@16.5.0 dependencies.
- Created i18n initialization module with English baseline (lng: 'en', fallbackLng: 'en', compatibilityJSON: 'v4').
- Migrated all auth screens (login, signup, onboarding) to use `t('...')` for UI chrome strings.
- Verified EmptyState and Spinner components remain UI-only with props-based strings.
- Added comprehensive unit tests for i18n (6 test cases, all passing).
- All existing tests pass (30 tests in 9 suites).
- TypeScript compilation successful with no errors.
- Standardized i18n imports and removed local `useTranslation` re-export.
- Mapped signup auth errors to translated strings (no raw Supabase messages).
- Added `accessibilityLabel` to interactive auth UI elements.
- Code formatted and linting passed.

### File List

- **New files:**
  - `lib/i18n/index.ts` - i18n initialization module
  - `lib/i18n/en.ts` - English translation resources
  - `lib/i18n/i18n.test.ts` - Unit tests for i18n functionality
- **Modified files:**
  - `app/_layout.tsx` - Added i18n initialization import
  - `app/(auth)/login.tsx` - Migrated UI strings to t()
  - `app/(auth)/signup.tsx` - Migrated UI strings to t()
  - `app/(auth)/onboarding.tsx` - Migrated UI strings to t()
  - `docs/sprint-artifacts/1-8-add-frontend-i18n-plumbing-english-only.md` - Updated story status and record
  - `docs/sprint-artifacts/sprint-status.yaml` - Marked story as done
  - `package.json` - Added i18next and react-i18next dependencies
  - `pnpm-lock.yaml` - Updated lockfile for new dependencies
