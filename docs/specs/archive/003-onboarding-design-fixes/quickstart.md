# Quickstart: Onboarding & Design Fixes

**Date**: 2026-01-04
**Feature**: 003-onboarding-design-fixes

---

## Prerequisites

1. Local Supabase running (`pnpm supabase start`)
2. Test user account (`test@eql.com` / `test`)
3. Design mockup reference: `docs/design/design.html`

---

## Implementation Order

Execute in this sequence to minimize integration issues:

### Phase 1: Auth Bug Fix (P1)
1. **Modify** `lib/auth/callback.ts`
   - Remove the new user detection (lines 162-165)
   - All successful auth → `/(tabs)` directly

2. **Delete** `app/(auth)/onboarding.tsx`
   - No longer needed

3. **Test**: Register new account via OAuth → should land on dashboard

### Phase 2: Database Migration
1. **Create** `supabase/migrations/YYYYMMDDHHMMSS_add_user_active_days.sql`
   - Copy from `data-model.md`
   - Run: `pnpm supabase db reset` or `pnpm supabase migration up`

2. **Test**: Check table exists via Supabase Studio

### Phase 3: Navigation Restructure (P2)
1. **Convert** tab layout to stack layout
   - Modify `app/(tabs)/_layout.tsx` → remove tab bar
   - Or restructure to `app/(main)/` group with Stack navigator

2. **Move** `app/(tabs)/profile.tsx` → `app/settings.tsx`

3. **Add redirect** for `/profile` → `/settings`

4. **Test**: Navigate to /settings, verify /profile redirects

### Phase 4: Dashboard Updates (P1)
1. **Extend** `hooks/useDashboard.ts`
   - Add `isFirstTimeUser` query (count completed lessons)
   - Add `activeDays` query (count from new table)

2. **Update** `lib/queryKeys.ts`
   - Add `progress.activeDays()` and `progress.isFirstTime()`

3. **Modify** `components/domain/dashboard/DashboardHero.tsx`
   - Add `isFirstTime` prop
   - Show "First Lesson" vs "Continue Learning" based on prop

4. **Modify** `components/domain/dashboard/PracticeCard.tsx`
   - Add `isFirstTime` prop
   - Add empty state variant with explanation
   - Add locked teaser variant

5. **Replace** `components/domain/dashboard/ProgressFooter.tsx`
   - Create new `DashboardFooter.tsx` with Day X + Settings link
   - Or modify existing to match new design

6. **Update** `app/(tabs)/index.tsx` (or new location)
   - Integrate first-time detection
   - Pass new props to components
   - Wire settings navigation

### Phase 5: Active Days Tracking (P2)
1. **Create** `hooks/useActiveDays.ts`
   - Query server for count
   - Handle offline cache sync

2. **Create** `stores/useActiveDaysStore.ts` (if needed for offline)
   - Local cache with sync status

3. **Modify** `mark_practice_completed` function
   - Also insert into `user_active_days`

4. **Test**: Complete lesson/practice → verify day count updates

### Phase 6: E2E Tests
1. **Create** `e2e/tests/onboarding-flow.spec.ts`
   - Test registration → dashboard flow
   - Test first-time user variant
   - Test settings navigation

---

## Quick Verification Checklist

- [ ] New registration → goes directly to dashboard
- [ ] First-time dashboard shows "First Lesson" label
- [ ] First-time dashboard shows practice empty state
- [ ] Settings accessible via footer link
- [ ] /profile redirects to /settings
- [ ] No tab bar visible
- [ ] Footer shows "Day 1" for new user
- [ ] Completing lesson increments day count (next day)
- [ ] Completing practice increments day count (next day)

---

## Key Files Changed

| File | Change Type | Priority |
|------|-------------|----------|
| `lib/auth/callback.ts` | Modify | P1 |
| `app/(auth)/onboarding.tsx` | Delete | P1 |
| `app/(tabs)/_layout.tsx` | Major modify | P2 |
| `app/(tabs)/profile.tsx` | Move/rename | P2 |
| `components/domain/dashboard/DashboardHero.tsx` | Modify | P1 |
| `components/domain/dashboard/PracticeCard.tsx` | Modify | P1 |
| `components/domain/dashboard/ProgressFooter.tsx` | Replace | P2 |
| `app/(tabs)/index.tsx` | Modify | P1 |
| `hooks/useDashboard.ts` | Extend | P1 |
| `lib/queryKeys.ts` | Extend | P1 |
| New migration | Create | P2 |
| `hooks/useActiveDays.ts` | Create | P2 |

---

## Rollback Plan

If issues arise:
1. Revert `lib/auth/callback.ts` to restore onboarding redirect
2. Keep onboarding.tsx until fully tested
3. Migration is additive (new table), safe to keep even if feature rolled back
