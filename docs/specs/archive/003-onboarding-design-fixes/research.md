# Research: Onboarding & Design Fixes

**Date**: 2026-01-04
**Feature**: 003-onboarding-design-fixes

## Summary

Research completed for implementing onboarding improvements, navigation restructure, and active days tracking.

---

## Research Item 1: Auth Registration Redirect Bug

**Question**: Why are new users redirected to login after registration?

**Finding**: The OAuth callback handler in [lib/auth/callback.ts:162-168](lib/auth/callback.ts#L162-L168) currently:
1. Detects new users by checking if `created_at` is within 60 seconds
2. Redirects new users to `/(auth)/onboarding` screen
3. Onboarding screen requires user to tap "Start Learning" button, which then redirects to `/(tabs)`

**Root Cause**: The separate onboarding screen creates an extra step. When users close the app or navigate away before completing onboarding, they end up needing to re-authenticate.

**Decision**: Remove the onboarding redirect entirely. Send all successfully authenticated users directly to `/(tabs)` (dashboard). The dashboard will detect first-time users and show the welcome variant.

**Rationale**:
- Reduces friction (one less screen/tap)
- First-time state is better handled in the dashboard itself
- Matches design mockup showing unified dashboard approach

**Alternatives Considered**:
- Keep onboarding but auto-dismiss after delay: Adds complexity, still delays user
- Background onboarding data sync: Over-engineered for current needs

---

## Research Item 2: Navigation Architecture Without Tabs

**Question**: How to restructure navigation from tabs to single-screen dashboard?

**Finding**: Current structure in [app/(tabs)/_layout.tsx](app/(tabs)/_layout.tsx):
- 4 visible tabs: Home, Course, Practice, Profile
- 1 hidden route: lessons (accessed via navigation)

**Decision**: Convert from tab-based to stack-based navigation:
1. Remove `(tabs)` group wrapper with tab bar
2. Keep screens as direct routes under `app/`:
   - `/` (dashboard - main hub)
   - `/settings` (renamed from profile)
   - `/lessons/[id]` (lesson player)
   - `/course/[courseId]` (lesson list)
3. Add footer with settings link to dashboard
4. Set up redirect from `/profile` to `/settings`

**Rationale**:
- Matches design specification (footer-based settings access)
- Simplifies navigation mental model
- Dashboard becomes the single entry point

**Alternatives Considered**:
- Keep tabs but hide tab bar: Creates invisible navigation, confusing
- Drawer navigation: Over-complicated for current needs

---

## Research Item 3: First-Time User Detection

**Question**: How to reliably detect first-time users for dashboard variant?

**Finding**: Multiple signals available:
1. `user_lesson_progress` table - check if any lessons completed
2. `user_course_progress` table - check `current_lesson_id`
3. `users.onboarding_completed` boolean (currently not reliably set)
4. `user_streaks.last_activity_date` - null for new users

**Decision**: Use lesson completion as the primary signal:
- Query: `SELECT COUNT(*) FROM user_lesson_progress WHERE user_id = ? AND is_completed = true`
- If count = 0 → show welcome variant
- If count > 0 → show regular dashboard

**Rationale**:
- Directly correlates with spec requirement ("no completed lessons")
- Already tracked in database
- Works across devices/sessions

**Alternatives Considered**:
- Use `onboarding_completed` flag: Not reliably set currently
- Use account creation date: Doesn't account for users who registered but never started

---

## Research Item 4: Active Days Data Model

**Question**: How to track active days (offline-first with server sync)?

**Finding**:
- Existing `user_streaks` table tracks consecutive days (streak) via `last_activity_date`
- Existing `user_activities` table logs individual activities but not by day
- Need cumulative count that survives missed days (unlike streak)

**Decision**: Create new `user_active_days` table:
```sql
CREATE TABLE public.user_active_days (
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  active_date DATE NOT NULL,
  activity_type TEXT NOT NULL, -- 'lesson' or 'practice'
  first_activity_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, active_date)
);
```

**Sync Strategy**:
1. Local: Store in AsyncStorage as `{ date: string, synced: boolean }[]`
2. On activity: Check local cache for today's date, add if missing
3. On connectivity: Sync unsynced dates to server
4. On app launch: Reconcile local + server (merge, dedupe by date)

**Rationale**:
- Matches offline-first architecture requirement
- Simple deduplication via primary key (user_id, date)
- Efficient count query: `SELECT COUNT(*) FROM user_active_days WHERE user_id = ?`

**Alternatives Considered**:
- Extend user_streaks: Different semantics (cumulative vs consecutive)
- Use user_activities with date grouping: Complex query, not designed for this

---

## Research Item 5: Footer Design Implementation

**Question**: How to implement the new footer design with Day X and Settings link?

**Finding**: Current [ProgressFooter](components/domain/dashboard/ProgressFooter.tsx) displays:
- Streak (if > 0)
- Completion percentage

Design mockup shows:
- Sun icon + "Day X" on left
- Settings gear + "Settings" link on right

**Decision**: Replace ProgressFooter with new DashboardFooter component:
- Props: `activeDays: number`, `onSettingsPress: () => void`
- Layout: `<XStack justifyContent="space-between">`
- Left: Sun icon + "Day X"
- Right: Gear icon + "Settings" (pressable)

**Rationale**:
- Matches approved design exactly
- Clean separation of concerns
- Settings becomes primary navigation action

**Alternatives Considered**:
- Extend existing ProgressFooter: Would mix concerns (progress + navigation)
- Inline in dashboard: Reduces reusability

---

## Research Item 6: Practice Empty States

**Question**: What to show in practice section for first-time users?

**Finding**: Current [PracticeCard](components/domain/dashboard/PracticeCard.tsx):
- Shows practice item if `practice` prop is present
- Shows "Add Practice" button always

Design mockup for first-time users shows:
1. Explanatory empty state: "Complete lessons to unlock practice exercises..."
2. Locked/teaser practice item: Semi-transparent, showing upcoming content

**Decision**: Extend PracticeCard to handle three states:
1. `practice !== null` → current behavior (show practice + buttons)
2. `practice === null && isFirstTime` → show explanatory empty state + teaser
3. `practice === null && !isFirstTime` → show "Add Practice" only

**Rationale**:
- Reuses existing component
- Single source of truth for practice display
- Matches design specification

---

## Technical Context Summary

| Aspect | Value |
|--------|-------|
| Language/Version | TypeScript (strict mode) |
| Primary Dependencies | Expo SDK, React Native Web, Tamagui, Supabase, TanStack Query v5, Zustand v4 |
| Storage | Supabase PostgreSQL + AsyncStorage (offline cache) |
| Testing | Playwright E2E (primary), Jest (utilities only) |
| Target Platform | iOS, Android, Web (via Expo) |
| Project Type | Mobile + Web app |
| Performance Goals | Dashboard load < 3 seconds |
| Constraints | Offline-first, cross-platform visual parity |

---

## Files to Modify

### High Priority (Auth Bug Fix)
- `lib/auth/callback.ts` - Remove onboarding redirect

### Navigation Restructure
- `app/(tabs)/_layout.tsx` - Remove or convert to stack
- `app/(tabs)/profile.tsx` → `app/settings.tsx` - Rename/move
- `app/_layout.tsx` - Add redirect for /profile → /settings
- New: `app/settings.tsx` (if using stack approach)

### Dashboard Updates
- `components/domain/dashboard/DashboardHero.tsx` - Add isFirstTime prop for label
- `components/domain/dashboard/PracticeCard.tsx` - Add empty states
- `components/domain/dashboard/ProgressFooter.tsx` - Replace with DashboardFooter
- `app/(tabs)/index.tsx` - Integrate first-time detection + new footer

### Active Days
- New migration: `supabase/migrations/XXXXXX_add_user_active_days.sql`
- `lib/queryKeys.ts` - Add activeDays keys
- New: `hooks/useActiveDays.ts` - Query + local sync
- New: `stores/useActiveDaysStore.ts` - Local offline cache

### Deprecated (to remove)
- `app/(auth)/onboarding.tsx` - No longer needed
