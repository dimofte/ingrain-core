# Code Review Report: 003-onboarding-design-fixes

- **Feature/Story**: Onboarding & Design Fixes (003-onboarding-design-fixes)
- **Commit Reviewed**: 7d26fe6 (HEAD) "fix onboarding (implementation)"

## Step 1 Summary

- **Spec sources**: `specs/003-onboarding-design-fixes/spec.md`, `specs/003-onboarding-design-fixes/tasks.md`, `specs/003-onboarding-design-fixes/data-model.md`
- **Git status**: `?? specs/003-onboarding-design-fixes/code-review.md`
- **Changed files**:
  - `app/(auth)/onboarding.tsx`
  - `app/(tabs)/_layout.tsx`
  - `app/(tabs)/index.tsx`
  - `app/(tabs)/profile.tsx`
  - `app/_layout.tsx`
  - `app/settings.tsx`
  - `components/domain/dashboard/DashboardFooter.tsx`
  - `components/domain/dashboard/DashboardHero.tsx`
  - `components/domain/dashboard/PracticeCard.tsx`
  - `components/domain/index.ts`
  - `hooks/useDashboard.ts`
  - `lib/auth/callback.ts`
  - `lib/i18n/en.ts`
  - `lib/i18n/i18n.test.ts`
  - `lib/queryKeys.ts`
  - `supabase/migrations/20260104000000_add_active_days_to_user_streaks.sql`
  - `types/dashboard.ts`
  - `types/database.ts`
- **Git-vs-doc discrepancies**:
  - Tasks claim a new `user_active_days` table migration and trigger updates, but the commit adds an `active_days` column to `user_streaks` instead and never creates `user_active_days`. (`specs/003-onboarding-design-fixes/tasks.md#L44`, `supabase/migrations/20260104000000_add_active_days_to_user_streaks.sql#L1`)
  - Tasks mark `hooks/useActiveDays.ts`, `stores/useActiveDaysStore.ts`, and `lib/date.ts` as done, but those files do not exist in the repo. (`specs/003-onboarding-design-fixes/tasks.md#L124`)

## Step 2 Plan

- Validate FR-001..FR-013 against the implementation.
- Audit tasks marked complete for US4 (active days) and confirm schema + hooks match the spec.
- Review DB migration logic for timezone, idempotency, and offline-first requirements.
- Check for E2E coverage per Constitution and spec Phase 7.

## Step 3 Findings

### AC/FR Validation

| FR | Status | Notes |
| --- | --- | --- |
| FR-001 | IMPLEMENTED | OAuth callback always redirects to dashboard. `lib/auth/callback.ts#L156` |
| FR-002 | IMPLEMENTED | First-time detection via completed lesson count. `hooks/useDashboard.ts#L151` |
| FR-003 | PARTIAL | "First Lesson" label present, but no explicit welcome greeting. `components/domain/dashboard/DashboardHero.tsx#L19` |
| FR-004 | PARTIAL | Empty state only renders for first-time users; other no-practice states render nothing. `components/domain/dashboard/PracticeCard.tsx#L124` |
| FR-005 | PARTIAL | Teaser only shown in first-time variant. `components/domain/dashboard/PracticeCard.tsx#L137` |
| FR-006 | PARTIAL | Tabs are hidden, but tab-based navigation still exists. `app/(tabs)/_layout.tsx#L1` |
| FR-007 | IMPLEMENTED | Footer settings link exists and is wired. `components/domain/dashboard/DashboardFooter.tsx#L41` |
| FR-008 | IMPLEMENTED | `/profile` redirects to `/settings`. `app/(tabs)/profile.tsx#L5` |
| FR-009 | PARTIAL | Active days tracked as a counter on `user_streaks`, not per-day records. `supabase/migrations/20260104000000_add_active_days_to_user_streaks.sql#L7` |
| FR-010 | PARTIAL | Daily de-dup uses `last_activity_date`; depends on correct local date. `supabase/migrations/20260104000000_add_active_days_to_user_streaks.sql#L24` |
| FR-011 | IMPLEMENTED | "Day X" rendered in footer. `components/domain/dashboard/DashboardFooter.tsx#L34` |
| FR-012 | MISSING | Lesson completion uses `CURRENT_DATE` (server timezone). `supabase/migrations/20260104000000_add_active_days_to_user_streaks.sql#L97` |
| FR-013 | MISSING | No local cache/sync for active days; server-only fetch. `hooks/useDashboard.ts#L165` |

### CRITICAL

- **Active-days data model is not implemented per spec, while tasks are marked complete.** The tasks require a `user_active_days` table with RLS, triggers, and per-day records, but the migration only adds a counter column to `user_streaks`, so there is no per-day data to sync or audit. This violates the spec/data model and is explicitly marked as complete in tasks. **Why it matters**: active day tracking is a core P2 story and the per-day schema is required for offline sync and correctness guarantees. **Suggested fix**: implement the `user_active_days` table + RLS + trigger inserts as specified (or update the spec/tasks if the design intentionally changed). **Proof**: `specs/003-onboarding-design-fixes/tasks.md#L44`, `supabase/migrations/20260104000000_add_active_days_to_user_streaks.sql#L7`.

### HIGH

- **Timezone requirement is violated for lesson completions.** Active day recording for lessons uses `CURRENT_DATE` in the trigger, which is server timezone, not device local timezone. This breaks edge cases like 11:59 PM vs 12:01 AM locally. **Why it matters**: users in different timezones will see incorrect day counts and duplicates/misses across midnight. **Suggested fix**: record local date on the client (or in `user_lesson_progress`) and use that value in the trigger instead of `CURRENT_DATE`. **Proof**: `supabase/migrations/20260104000000_add_active_days_to_user_streaks.sql#L97`.

- **Offline-first sync for active days is missing.** The dashboard fetches `active_days` directly from the server and there is no local cache or sync queue for activity done offline. This fails FR-013 and the data-model guidance. **Why it matters**: offline usage will lose active day increments and users will see counters reset/lag until online. **Suggested fix**: implement `useActiveDays` with local AsyncStorage persistence and sync-on-reconnect, or integrate with React Query persistence as specified. **Proof**: `hooks/useDashboard.ts#L165`, `specs/003-onboarding-design-fixes/tasks.md#L124`.

- **E2E tests for new onboarding and navigation flows are missing.** The spec and Constitution require Playwright coverage for OAuth registration → dashboard, first-time dashboard, settings redirect, and active days. None were added in the commit. **Why it matters**: critical onboarding regressions are likely without end-to-end coverage. **Suggested fix**: add the Playwright tests listed in Phase 7. **Proof**: `specs/003-onboarding-design-fixes/tasks.md#L137`.

### MEDIUM

- **Practice empty state only renders for first-time users.** Returning users with no unlocked practice will see no explanatory empty state, which conflicts with FR-004's requirement for users with no unlocked practices. **Why it matters**: users can land on a blank section with no guidance. **Suggested fix**: render the empty state whenever `practice` is null, and gate the teaser separately if you still want the first-time-only variant. **Proof**: `components/domain/dashboard/PracticeCard.tsx#L124`.

## Close-out Question

Would you like me to (1) fix these issues automatically, (2) create action items, or (3) deep dive on a specific issue?

## Status

Not done.
