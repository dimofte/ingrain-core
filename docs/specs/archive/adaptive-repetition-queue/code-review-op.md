# Code Review: Story 3.10 - Adaptive Exercise Repetition Queue

**Reviewer**: Claude Opus 4.5
**Date**: 2026-01-01
**Commit**: 446c1b8 (mistake-repetition branch)
**Story**: specs/adaptive-repetition-queue/tasks.md
**Spec**: specs/adaptive-repetition-queue/spec.md

---

## Summary

**Issues Found**: 4 High, 4 Medium, 2 Low = 10 Total

The implementation covers the core functionality of the adaptive exercise repetition queue (same-lesson retry, cross-lesson review injection, same-day exclusion, short lesson skip). However, there are several issues that should be addressed before merging.

---

## CRITICAL ISSUES

### 1. [HIGH] T010/FR-005a NOT IMPLEMENTED: Review Mode Guard Missing

**Location**: `components/domain/lesson/LessonPlayer.tsx`
**Requirement**: FR-005a (spec.md:166) - "System MUST NOT record mistakes or update retry queue entries when a lesson is accessed in review mode"
**Task**: T010 (tasks.md:62) marked as incomplete `[ ]`

**Finding**: The LessonPlayer does not check for "review mode". There is no `reviewMode` query parameter, prop, or state that would prevent mistake recording during consequence-free practice (Story 4.10).

**Impact**: When review mode is eventually implemented, mistakes will incorrectly be recorded during consequence-free practice sessions.

**Fix**: Add guard check before `recordMistake.mutate()` call:
```typescript
// In handleScreenComplete:
if (result === 'incorrect' && userId && !isReviewMode) {
  recordMistake.mutate({...});
}
```

---

### 2. [HIGH] `rep_count` Not Incremented on Subsequent Failures

**Location**: `lib/api/exercise-mistakes.ts:36-54`
**Requirement**: FR-004 (spec.md:164) - "subsequent failures update the existing entry"
**Schema**: `rep_count SMALLINT NOT NULL DEFAULT 1` (migration 20251210142709)

**Finding**: The `recordMistake` upsert does NOT increment `rep_count`. When a user fails the same exercise multiple times, the count stays at 1.

```typescript
// Current code (line 37-51) - rep_count not mentioned
const { error } = await supabase.from('user_exercise_mistakes').upsert({
  user_id: params.userId,
  screen_id: params.screenId,
  lesson_id: params.lessonId,
  selected_answer: params.selectedAnswer,
  is_last_correct: false,
  attempted_at: new Date().toISOString(),
  // rep_count missing!
}, {...});
```

**Impact**: Analytics and spaced repetition algorithms cannot track how many times a user has failed an exercise.

**Fix**: Use PostgreSQL `COALESCE` in a raw SQL call or handle increment server-side, OR use optimistic update pattern with conditional increment.

---

### 3. [HIGH] Timezone Bug in Same-Day Exclusion Filter

**Location**: `lib/api/exercise-mistakes.ts:21-25`

**Finding**: `getTodayStart()` uses **local timezone** but database stores timestamps in **UTC**:

```typescript
function getTodayStart(): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);  // Local midnight, not UTC
  return today.toISOString();   // Converts to UTC
}
```

**Impact**: Users near UTC midnight boundaries may see incorrect same-day exclusion behavior. A mistake made at 11:59 PM local time might be excluded for >24 hours or included when it shouldn't be.

**Fix**: Use UTC consistently:
```typescript
function getTodayStart(): string {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);  // UTC midnight
  return today.toISOString();
}
```

---

### 4. [HIGH] E2E Test T038 (Mastery Update) NOT IMPLEMENTED

**Location**: `e2e/tests/mistake-repetition.spec.ts`
**Task**: T038 (tasks.md:151) - "Add E2E test: Mastery update (correct review → removed from queue)"

**Finding**: The E2E test file has 7 tests but T038 is missing. There is no test that verifies:
1. Answering a cross-lesson review correctly calls `markMistakeMastered`
2. The exercise is actually removed from the queue (not returned on next fetch)

**Existing tests**:
- Same-lesson retry (US1)
- Cross-lesson review injection (US2-US4)
- Same-day exclusion
- Short lesson skip (US7)
- Limit to 2 reviews (US6)

**Missing test**: Mastery update verification

**Impact**: The core mastery marking flow is not validated end-to-end.

---

## MEDIUM ISSUES

### 5. [MEDIUM] Database Types Out of Sync with Migration

**Location**: `types/database.ts:329-392`

**Finding**: The generated types still show `content` and `screen_type` columns:
```typescript
user_exercise_mistakes: {
  Row: {
    content: Json | null;  // Should be removed
    screen_type: string;   // Should be removed
    // ...
  }
}
```

But migration `20260101000000_add_mistake_repetition_fields.sql` removed these columns.

**Impact**: Type safety is compromised. Code using `Tables<'user_exercise_mistakes'>` gets incorrect types.

**Fix**: Regenerate types after migration is applied:
```bash
pnpm supabase gen types typescript --local > types/database.ts
```

---

### 6. [MEDIUM] RetryIndicator Missing Accessibility Label

**Location**: `components/domain/lesson/RetryIndicator.tsx:27-38`
**Requirement**: project-context.md:238 - "All interactive elements need `accessibilityLabel`"

**Finding**: The `RetryIndicator` component has no `accessibilityLabel`:
```tsx
<Stack alignItems="center" marginBottom="$3" paddingVertical="$2" data-testid="retry-indicator">
  <Text fontSize={13} fontWeight="500" color="$primary">
    {label}
  </Text>
</Stack>
```

**Impact**: Screen reader users won't understand the retry context.

**Fix**:
```tsx
<Stack
  alignItems="center"
  accessibilityLabel={label}
  accessibilityRole="text"
  // ...
>
```

---

### 7. [MEDIUM] `useLessonScreensWithReviews` Returns Unused `originalScreens`

**Location**: `hooks/useLessonScreens.ts:32-33, 91`

**Finding**: The hook returns `originalScreens` in its result, but LessonPlayer doesn't use it:
```typescript
return {
  screens,
  originalScreens,  // Unused in LessonPlayer
  eligibleMistakes,
  // ...
};
```

**Impact**: Minor - increases object size and is potentially confusing.

**Fix**: Remove from return value or document why it's exposed (for testing?).

---

### 8. [MEDIUM] One E2E Test Skipped Without Resolution

**Location**: `e2e/tests/lesson-practice.spec.ts:287-290`

**Finding**: A test is skipped with TODO comment:
```typescript
// TODO: This test is flaky after adding retry logic - needs investigation
test.skip('matching screen always shows green dot on completion', async ({ page }) => {
```

**Impact**: Test coverage gap. The flaky behavior should be investigated and fixed.

**Fix**: Investigate the timing issue mentioned in the comment and fix the race condition.

---

## LOW ISSUES

### 9. [LOW] Magic Number for MIN_SCREENS_FOR_REVIEW

**Location**: `lib/lesson-utils.ts:30`

**Finding**: The constant is defined inline without linking to the spec requirement:
```typescript
const MIN_SCREENS_FOR_REVIEW = 6;
```

**Impact**: Future maintainers may not know why 6 was chosen.

**Fix**: Already has spec reference comment (good). Consider moving to a shared constants file if used elsewhere.

---

### 10. [LOW] TODO Comment Left in Production Code

**Location**: `lib/api/exercise-mistakes.ts:44`

**Finding**:
```typescript
attempted_at: new Date().toISOString(), // TODO: should be created on the server
```

**Impact**: Minor - indicates incomplete implementation of server-side timestamp handling.

**Fix**: Either implement server-side timestamp (recommended for consistency) or remove TODO if client-side is acceptable.

---

## Task Completion Audit

### Phase 1: Setup
- [x] T001 Migration created
- [x] T002 Types regenerated (but out of sync - see Issue #5)
- [x] T003 TypeScript types created
- [x] T004 Query keys added

### Phase 2: Foundational
- [x] T005 API module created
- [x] T006 Hooks created
- [x] T007 RetryIndicator created (missing a11y - see Issue #6)
- [x] T008 Injection utility created

### Phase 3: User Story 5
- [x] T009 recordMistake called on incorrect
- [ ] T010 Review mode check **NOT IMPLEMENTED** (see Issue #1)
- [x] T011 Upsert prevents duplicates (but rep_count issue - see Issue #2)

### Phase 4: User Story 1
- [x] T012-T018 Same-lesson retry implemented

### Phase 5: Cross-Lesson Review
- [x] T019-T028 Cross-lesson review implemented

### Phase 6: Limit Reviews
- [x] T029-T031 Limit enforced

### Phase 7: Short Lesson
- [x] T032-T033 Short lesson handling

### Phase 8: E2E Tests
- [x] T034 Test file created
- [x] T035 Same-lesson retry test
- [x] T036 Cross-lesson review test
- [x] T037 Same-day exclusion test
- [ ] T038 Mastery update test **NOT IMPLEMENTED** (see Issue #4)
- [x] T039 Short lesson test

### Phase 9: Polish
- [x] T040 TypeScript passes
- [x] T041 Lint passes
- [ ] T042 Offline mutation queue not verified
- [x] T043 E2E suite passes (83 passed, 1 skipped)
- [ ] T044 Checklist not fully updated

---

## Acceptance Criteria Validation

| AC | Status | Evidence |
|----|--------|----------|
| US1: Same-lesson retry at end | PASS | LessonPlayer.tsx:121-137, 179-188 |
| US1: "Let's try this again" label | PASS | RetryIndicator.tsx with type='same-lesson' |
| US1: Loops until correct | PASS | retryAttempt state forces re-render |
| US2: Cross-lesson review injection | PASS | useLessonScreensWithReviews.ts, lesson-utils.ts |
| US2: "Recap past mistake" label | PASS | RetryIndicator.tsx with type='cross-lesson' |
| US2: Correct marks mastered | PASS | markMastered mutation called |
| US3: Same-day exclusion | PASS | getTodayStart() filter (but timezone bug) |
| US4: ~1/3 and ~2/3 positions | PASS | calculateInjectionPositions() |
| US5: Record mistakes to DB | PASS | recordMistake API |
| US5: Review mode exclusion | **FAIL** | Not implemented (FR-005a) |
| US6: Limit 2 reviews | PASS | .limit(2) in query |
| US7: Skip for < 6 screens | PASS | MIN_SCREENS_FOR_REVIEW check |

---

## Recommendation

**Status**: NEEDS FIXES before merge

**Required before merge**:
1. Fix Issue #1 (FR-005a review mode guard) - Add placeholder guard that can be wired later
2. Fix Issue #3 (timezone bug) - Use UTC consistently
3. Add Issue #4 (T038 E2E test for mastery)

**Should fix before merge**:
4. Fix Issue #2 (rep_count increment) - Important for analytics
5. Fix Issue #5 (regenerate database types)
6. Fix Issue #6 (accessibility label)

**Can fix later**:
7-10: Low priority items

---

*Review generated by Claude Opus 4.5 | Adversarial Code Review Mode*
