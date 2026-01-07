# Implementation Plan: Onboarding & Design Fixes

**Branch**: `fix-registration` | **Date**: 2026-01-04 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/003-onboarding-design-fixes/spec.md`

---

## Summary

This feature addresses four related improvements to the onboarding and dashboard experience:

1. **Auth Bug Fix (P1)**: New users redirected to login after registration → fix to go directly to dashboard
2. **Unified Dashboard (P1)**: Replace separate onboarding screen with welcome variant of dashboard
3. **Navigation Restructure (P2)**: Remove tab bar, add settings link in footer, rename /profile → /settings
4. **Active Days Tracking (P2)**: Display "Day X" in footer, track days with lesson/practice activity

Technical approach: Modify auth callback flow, extend dashboard component with first-time detection, restructure navigation from tabs to stack, add new database table for active days with offline-first sync.

---

## Technical Context

**Language/Version**: TypeScript (strict mode)
**Primary Dependencies**: Expo SDK, React Native Web, Tamagui, Supabase Auth + DB, TanStack Query v5, Zustand v4, Expo Router
**Storage**: Supabase PostgreSQL + AsyncStorage (offline cache)
**Testing**: Playwright E2E (primary), Jest (utilities only)
**Target Platform**: iOS, Android, Web (via Expo)
**Project Type**: Mobile + Web app
**Performance Goals**: Dashboard load < 3 seconds
**Constraints**: Offline-first architecture, cross-platform visual parity

---

## Constitution Check

*GATE: Must pass before implementation. Re-checked after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| 0. Update existing code | PASS | Modifying existing components, minimal new files |
| I. E2E Testing First | PASS | E2E tests required for all user flows |
| II. Query Key Factory | PASS | New keys added to `queryKeys.ts` factory |
| III. Offline-First | PASS | Active days uses local cache + server sync |
| IV. Component Boundaries | PASS | Changes respect existing structure |
| V. Consistent Loading | PASS | Using standard LoadingSkeleton, Spinner |
| VI. Git Branching | PASS | Using existing branch, no auto-creation |

---

## Project Structure

### Documentation (this feature)

```text
specs/003-onboarding-design-fixes/
├── spec.md              # Feature specification
├── plan.md              # This file
├── research.md          # Phase 0 research output
├── data-model.md        # Database schema changes
├── quickstart.md        # Implementation guide
├── contracts/
│   └── api.md           # API/query contracts
└── checklists/
    └── requirements.md  # Quality checklist
```

### Source Code Changes

```text
# Auth (bug fix)
lib/auth/callback.ts          # Remove onboarding redirect

# Navigation restructure
app/(tabs)/_layout.tsx        # Remove tab bar or restructure
app/(tabs)/profile.tsx        # Move to /settings
app/settings.tsx              # New location (or redirect)

# Dashboard components
components/domain/dashboard/
├── DashboardHero.tsx         # Add isFirstTime prop
├── PracticeCard.tsx          # Add empty states
└── DashboardFooter.tsx       # New (replaces ProgressFooter)

# Dashboard screen
app/(tabs)/index.tsx          # Integrate new props + footer

# Hooks & State
hooks/useDashboard.ts         # Extend with isFirstTime, activeDays
hooks/useActiveDays.ts        # New hook for active days
lib/queryKeys.ts              # Add new query keys
stores/useActiveDaysStore.ts  # Optional offline cache

# Database
supabase/migrations/          # New migration for user_active_days

# To Delete
app/(auth)/onboarding.tsx     # No longer needed

# Tests
e2e/tests/
├── onboarding-flow.spec.ts   # New E2E tests
└── dashboard-*.spec.ts       # May need updates
```

**Structure Decision**: Keeping existing Expo Router structure with `(tabs)` group, but removing the visible tab bar. Navigation becomes stack-based with dashboard as hub.

---

## Complexity Tracking

No constitution violations requiring justification. All changes follow existing patterns.

---

## Implementation Phases

### Phase 1: Auth Bug Fix (Critical Path)

**Goal**: Users go directly to dashboard after registration

**Changes**:
1. `lib/auth/callback.ts`: Remove lines 162-166 (isNewUser check and onboarding redirect)
2. Delete `app/(auth)/onboarding.tsx`
3. Update any tests referencing onboarding route

**Validation**: New OAuth registration → lands on dashboard

---

### Phase 2: First-Time User Detection

**Goal**: Dashboard can determine if user is first-time

**Changes**:
1. `lib/queryKeys.ts`: Add `progress.isFirstTime(userId)` key
2. `hooks/useDashboard.ts`: Add query for completed lesson count
3. Expose `isFirstTimeUser` boolean in dashboard data

**Validation**: Console log shows correct first-time status

---

### Phase 3: Dashboard Welcome Variant

**Goal**: First-time users see welcome version of dashboard

**Changes**:
1. `components/domain/dashboard/DashboardHero.tsx`:
   - Add `isFirstTime?: boolean` prop
   - Conditional label: "First Lesson" vs "Continue Learning"

2. `components/domain/dashboard/PracticeCard.tsx`:
   - Add `isFirstTime?: boolean` prop
   - Add empty state variant with explanation text
   - Add locked teaser variant

3. `app/(tabs)/index.tsx`:
   - Pass `isFirstTime` to components

**Validation**: New user sees "First Lesson" and practice explanation

---

### Phase 4: Navigation Restructure

**Goal**: Remove tabs, add footer settings link

**Changes**:
1. `app/(tabs)/_layout.tsx`:
   - Remove `<Tabs>` wrapper or hide tab bar
   - Keep routes accessible via stack navigation

2. Move/redirect profile to settings:
   - Option A: Rename file `profile.tsx` → create `settings.tsx`
   - Option B: Add redirect at `/profile` route

3. New `DashboardFooter.tsx` component:
   - Day X display (left)
   - Settings link with gear icon (right)

4. Wire footer in dashboard:
   - Replace ProgressFooter with DashboardFooter
   - Add onSettingsPress handler

**Validation**: Settings accessible via footer, no tab bar visible

---

### Phase 5: Active Days Database & Backend

**Goal**: Track and persist active days

**Changes**:
1. Create migration `supabase/migrations/YYYYMMDDHHMMSS_add_user_active_days.sql`:
   - Create `user_active_days` table
   - Add RLS policies
   - Add trigger on lesson completion

2. Modify `mark_practice_completed` function:
   - Also insert into `user_active_days`

**Validation**: Complete lesson → row appears in user_active_days

---

### Phase 6: Active Days Frontend

**Goal**: Display Day X in footer with offline support

**Changes**:
1. `lib/queryKeys.ts`: Add `progress.activeDays(userId)` key

2. New `hooks/useActiveDays.ts`:
   - Query active days count from server
   - Cache locally for offline
   - Sync on connectivity restore

3. `app/(tabs)/index.tsx`:
   - Fetch active days
   - Pass to DashboardFooter

**Validation**: Footer shows "Day 1" for new user, increments on activity

---

### Phase 7: E2E Tests

**Goal**: Verify all user flows work correctly

**Tests**:
1. Registration → dashboard (no intermediate screens)
2. First-time user sees welcome variant
3. Settings accessible via footer
4. Active days updates on lesson completion
5. Active days updates on practice completion

---

## Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Auth flow regression | Medium | High | Thorough E2E testing before merge |
| Navigation breaks existing flows | Medium | Medium | Incremental changes, test each route |
| Active days sync issues offline | Low | Low | Fallback to local-only if sync fails |
| Tab bar still visible somewhere | Low | Medium | Check all layouts, test on all platforms |

---

## Dependencies

- Supabase local instance must be running for migration testing
- Design mockup (`docs/design/design.html`) is source of truth for visuals

---

## Next Steps

After plan approval, run `/speckit.tasks` to generate detailed implementation tasks.
