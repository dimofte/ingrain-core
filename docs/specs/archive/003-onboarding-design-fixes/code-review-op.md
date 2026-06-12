
# Code Review: Onboarding & Design Fixes

**Feature**: 003-onboarding-design-fixes
**Git Scope**: HEAD (`7d26fe68565de9c9f1a9aad3d2af9e9f05c1368c` - "fix onboarding (implementation)")
**Reviewed**: 2026-01-04
**Status**: NOT READY - CRITICAL and HIGH issues remain

---

## Step 1: Context Summary

### Requirements Sources
- `specs/003-onboarding-design-fixes/spec.md` - Primary specification
- `specs/003-onboarding-design-fixes/tasks.md` - Task completion claims
- `.specify/memory/constitution.md` - Non-negotiable principles

### Git Status
- Working tree: clean
- Branch: main

### Changed Files (18 total)
```
app/(auth)/onboarding.tsx (DELETED)
app/(tabs)/_layout.tsx
app/(tabs)/index.tsx
app/(tabs)/profile.tsx
app/_layout.tsx
app/settings.tsx
components/domain/dashboard/DashboardFooter.tsx (NEW)
components/domain/dashboard/DashboardHero.tsx
components/domain/dashboard/PracticeCard.tsx
components/domain/index.ts
hooks/useDashboard.ts
lib/auth/callback.ts
lib/i18n/en.ts
lib/i18n/i18n.test.ts
lib/queryKeys.ts
supabase/migrations/20260104000000_add_active_days_to_user_streaks.sql (NEW)
types/dashboard.ts
types/database.ts
```

### Git vs Docs Discrepancy
- **tasks.md claims T038-T048 incomplete** but commit message implies "implementation" is complete
- E2E tests (T038-T042) are marked `[ ]` (incomplete) - this is accurate
- Manual testing tasks (T046-T048) marked `[ ]` - also accurate

---

## Step 2/3: Attack Plan

1. **Constitution Violations**: Check Principle I (E2E tests), Principle III (offline-first)
2. **AC/FR Validation**: Validate all 13 functional requirements against code
3. **Task Audit**: Verify all `[x]` marked tasks are truly implemented
4. **Security/Correctness Deep Dive**: RLS policies, timezone handling, null safety
5. **Performance/Architecture**: Query patterns, cache invalidation, layer boundaries

---

## Step 4: AC/FR Validation Summary

| ID | Requirement | Status | Evidence |
|----|-------------|--------|----------|
| FR-001 | OAuth → dashboard direct | **IMPLEMENTED** | `lib/auth/callback.ts#L157` |
| FR-002 | First-time vs returning user detection | **IMPLEMENTED** | `hooks/useDashboard.ts#L151-L163` |
| FR-003 | Welcome variant for first-time | **IMPLEMENTED** | `components/domain/dashboard/DashboardHero.tsx#L21` |
| FR-004 | Empty state for practice | **IMPLEMENTED** | `components/domain/dashboard/PracticeCard.tsx#L41-L72` |
| FR-005 | Locked teaser practice | **IMPLEMENTED** | `components/domain/dashboard/PracticeCard.tsx#L75-L114` |
| FR-006 | Remove tab navigation | **IMPLEMENTED** | `app/(tabs)/_layout.tsx#L9-L11` |
| FR-007 | Settings via footer | **IMPLEMENTED** | `components/domain/dashboard/DashboardFooter.tsx#L41-L58` |
| FR-008 | /profile → /settings redirect | **IMPLEMENTED** | `app/(tabs)/profile.tsx#L5` |
| FR-009 | Track active days | **IMPLEMENTED** | `supabase/migrations/...#L16-L31` |
| FR-010 | Count each day once | **IMPLEMENTED** | `supabase/migrations/...#L25` |
| FR-011 | Display "Day X" | **IMPLEMENTED** | `components/domain/dashboard/DashboardFooter.tsx#L35` |
| FR-012 | Device local timezone | **PARTIAL** | Lesson trigger uses server time - see CRITICAL #1 |
| FR-013 | Offline-first persistence | **PARTIAL** | TanStack Query only, no explicit persistence - see HIGH #1 |

---

## Findings

### CRITICAL

#### 1. Timezone Inconsistency Violates FR-012

**What**: The `on_lesson_completed` trigger uses `CURRENT_DATE` (server timezone) while `mark_practice_completed` accepts `p_local_date` from the client.

**Evidence**:
- `supabase/migrations/20260104000000_add_active_days_to_user_streaks.sql#L97` - uses `CURRENT_DATE`
- `supabase/migrations/20260104000000_add_active_days_to_user_streaks.sql#L70` - uses `p_local_date`

**Why it matters**: A user completing a lesson at 11 PM local time but 2 AM server time would have the wrong day recorded. FR-012 explicitly requires device local timezone. This causes silent data corruption.

**Suggested fix**: Modify lesson completion to pass client's local date (like practice does), or create a function that accepts local date for lesson completion tracking.

---

#### 2. E2E Tests Missing - Constitution Principle I Violation

**What**: Tasks T038-T042 (E2E tests) are marked incomplete in tasks.md. Constitution Principle I states: "Every user-facing feature MUST have corresponding E2E tests before it can be considered complete."

**Evidence**:
- `specs/003-onboarding-design-fixes/tasks.md#L143-L147` - all E2E tasks marked `[ ]`
- `.specify/memory/constitution.md#L17` - "MUST have corresponding E2E tests"

**Why it matters**: The feature cannot be considered complete without E2E tests. This is a Constitution-level non-negotiable.

**Suggested fix**: Implement tests before merging:
- `e2e/tests/registration-flow.spec.ts`
- `e2e/tests/first-time-dashboard.spec.ts`
- `e2e/tests/settings-navigation.spec.ts`
- `e2e/tests/active-days.spec.ts`

---

### HIGH

#### 1. Offline-First Not Fully Implemented (FR-013 Partial)

**What**: FR-013 requires "data survives app restarts, re-logins, and device changes." The implementation uses TanStack Query with `staleTime: Infinity` but no explicit persistence configuration.

**Evidence**:
- `hooks/useDashboard.ts#L229` - `staleTime: Infinity` but no `gcTime` or persister
- No `@tanstack/query-persist-client-provider` or AsyncStorage persister visible

**Why it matters**: Query cache is memory-only by default. App restart clears cache, requiring network refetch - fails "survives app restarts" requirement.

**Suggested fix**: Add TanStack Query persistence with AsyncStorage persister, or implement separate Zustand store with persist middleware for activeDays.

---

#### 2. First Activity Not Counted - Day 1 Always Shows

**What**: A brand new user with zero activities sees "Day 1" before completing any activity due to fallback logic.

**Evidence**:
- `components/domain/dashboard/DashboardFooter.tsx#L35` - `Day {activeDays > 0 ? activeDays : 1}`

**Why it matters**: Spec AC US4.1 says "Given a new user on Day 1, When they view the dashboard footer, Then they see 'Day 1'". But "Day 1" should mean "first day of activity", not "registered but hasn't done anything." This creates incorrect expectations.

**Suggested fix**: Either:
1. Display "Day 0" or "Start your journey" for activeDays === 0
2. Or automatically count registration as first activity day

---

### MEDIUM

#### 1. No Error Handling for Missing user_streaks Row

**What**: `fetchActiveDaysCount` assumes the user_streaks row exists. If it doesn't (orphaned user, failed trigger), it returns 0 silently.

**Evidence**:
- `hooks/useDashboard.ts#L176` - `return data?.[0]?.active_days ?? 0`

**Why it matters**: A missing row should be distinguishable from "zero active days" for debugging. Silent failure hides data integrity issues.

**Suggested fix**: Check if `data` array is empty vs has a row with 0, log warning if no row exists.

---

#### 2. Hardcoded Colors in DashboardHero

**What**: LinearGradient uses hardcoded hex colors instead of theme tokens.

**Evidence**:
- `components/domain/dashboard/DashboardHero.tsx#L39` - `colors={['#e85d4c', '#f4978e']}`

**Why it matters**: Violates theme consistency - won't adapt if theme colors change. Constitution Principle V requires visual parity across themes.

**Suggested fix**: Use `useTheme()` hook to get theme-aware colors, or define gradient colors in tamagui.config.ts.

---

#### 3. Accessibility Label Mismatch in DashboardHero

**What**: `accessibilityLabel` is hardcoded to "Continue Learning" but visible label can be "First Lesson".

**Evidence**:
- `components/domain/dashboard/DashboardHero.tsx#L35` - `accessibilityLabel="Continue Learning"`
- `components/domain/dashboard/DashboardHero.tsx#L21` - `label` varies based on `isFirstTime`

**Why it matters**: Screen reader users get inconsistent information vs visual users.

**Suggested fix**: `accessibilityLabel={label}` to match visible text.

---

#### 4. Type Definition Inconsistency

**What**: `types/database.ts` was manually updated with `active_days` but should be regenerated from Supabase.

**Evidence**:
- `types/database.ts#L494` - manually added `active_days: number`

**Why it matters**: Manual edits to generated types can drift from actual schema. Should regenerate after migration.

**Suggested fix**: Run `pnpm supabase gen types` after applying migration to keep types in sync with schema.

---

### LOW

#### 1. Unused isLoading Prop in DashboardFooter

**What**: `isLoading` prop exists but is never passed from parent component.

**Evidence**:
- `components/domain/dashboard/DashboardFooter.tsx#L7` - `isLoading?: boolean`
- `app/(tabs)/index.tsx#L88-L91` - no `isLoading` prop passed

**Why it matters**: Dead code path, Spinner never shows during active days loading.

**Suggested fix**: Either pass `isPending` from useDashboard, or remove the prop if skeleton is sufficient.

---

#### 2. Missing i18n for New UI Strings

**What**: New UI strings added without translation keys.

**Evidence**:
- `components/domain/dashboard/DashboardFooter.tsx#L35` - hardcoded "Day"
- `components/domain/dashboard/DashboardFooter.tsx#L56` - hardcoded "Settings"
- `components/domain/dashboard/PracticeCard.tsx#L64-L68` - hardcoded practice explanation

**Why it matters**: When localization is implemented, these will need hunting down.

**Suggested fix**: Use `useTranslation()` hook and add keys to `lib/i18n/en.ts`.

---

#### 3. Inconsistent testID Patterns

**What**: Some components use both `testID` and `data-testid`, others only one.

**Evidence**:
- `components/domain/dashboard/DashboardFooter.tsx#L27` - both attributes
- `components/domain/dashboard/DashboardHero.tsx#L36-L37` - both attributes (good)

**Why it matters**: Minor inconsistency, but E2E tests need predictable selectors.

**Suggested fix**: Standardize on pattern: always use both for cross-platform compatibility (native + web).

---

## Close-out

### Options

1. **Fix automatically** - I can create fixes for all issues in a follow-up (except E2E tests which require more context)
2. **Convert to tasks/issues** - Convert findings to GitHub issues or append to tasks.md
3. **Deep dive** - Investigate specific issues further (e.g., timezone handling strategy)

### Recommended Action

Before merge:
1. **MUST**: Fix CRITICAL #1 (timezone inconsistency)
2. **MUST**: Implement E2E tests (CRITICAL #2) per Constitution
3. **SHOULD**: Address HIGH #1 (offline persistence) if FR-013 is mandatory for this release

---

## Status: NOT READY

**Blockers**:
- 2 CRITICAL issues (timezone, E2E tests)
- 2 HIGH issues (offline-first, Day 1 logic)

Feature implementation is functionally complete but does not meet acceptance criteria for FR-012, FR-013, and Constitution Principle I.
