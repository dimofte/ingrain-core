# Research: Adaptive Exercise Repetition Queue

**Date**: 2026-01-01
**Feature**: Story 3.10 - Adaptive Exercise Repetition Queue

## Research Summary

### 1. Existing Database Schema

**Decision**: Leverage existing `user_exercise_mistakes` table
**Rationale**: The table already exists with the required structure (user_id, screen_id, is_last_correct, selected_answer, attempted_at). Adding lesson_id column will enable same-lesson exclusion.
**Alternatives Considered**:
- Creating new table → rejected (DRY principle, table exists)
- Separate queues for same-lesson vs cross-lesson → rejected (single source of truth)

**Current Schema** (from `supabase/migrations/20251209182146_initial_schema.sql`):
```sql
CREATE TABLE user_exercise_mistakes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  screen_id UUID NOT NULL REFERENCES screens(id) ON DELETE CASCADE,
  is_last_correct BOOLEAN NOT NULL DEFAULT FALSE,
  selected_answer JSONB,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_mistakes_user_pending ON user_exercise_mistakes(user_id, is_last_correct) WHERE is_last_correct = FALSE;
```

**Required Additions**:
- `lesson_id UUID REFERENCES lessons(id)` - for same-lesson and current-lesson exclusion
- `content JSONB` - snapshot of exercise for cross-lesson review (original may change)
- `screen_type TEXT` - to render correct component type during review

### 2. Lesson Player Architecture

**Decision**: Extend existing LessonPlayer component with retry and injection logic
**Rationale**: LessonPlayer already manages screen navigation and progress. Adding retry queue and injection as extensions maintains separation of concerns.
**Alternatives Considered**:
- New separate ReviewLessonPlayer → rejected (code duplication, inconsistent UX)
- Higher-order component wrapper → rejected (complexity without benefit)

**Key Integration Points**:
- `LessonPlayer.tsx` - Add same-lesson retry queue state
- `useLessonScreens.ts` - Inject cross-lesson reviews into screens array
- `handleScreenComplete()` - Record mistakes and update retry queue
- New component: `RetryIndicator` - Shows "Let's try this again" / "Recap past mistake"

### 3. Cross-Lesson Injection Strategy

**Decision**: Inject reviews during screen fetch, before lesson starts
**Rationale**: Pre-computing positions avoids mid-lesson re-renders. Positions at ~1/3 and ~2/3 are deterministic based on original screen count.
**Alternatives Considered**:
- Inject during navigation → rejected (would require re-rendering progress bar)
- Server-side injection via Edge Function → rejected (adds latency, unnecessary for MVP)

**Position Calculation**:
```typescript
// For lesson with N screens, 2 reviews:
// position1 = Math.floor(N / 3)      // ~33%
// position2 = Math.floor(2 * N / 3)  // ~66%
// After injection, total = N + 2
```

### 4. Same-Lesson Retry Flow

**Decision**: Append failed exercises to runtime queue, require completion before lesson end
**Rationale**: Duolingo-style immediate retry reinforces learning. Not persisting retry success maintains spaced repetition integrity.
**Alternatives Considered**:
- Allow skip with penalty → rejected (reduces learning effectiveness)
- Single retry only → rejected (user might guess wrong again)

**State Model**:
```typescript
interface LessonPlayerState {
  // Existing
  currentIndex: number
  screenResults: (ScreenResult | null)[]

  // New
  sameSessionRetryQueue: ScreenWithContent[]  // Exercises to retry
  retryPhase: boolean                          // Are we in retry phase?
  currentRetryIndex: number                    // Index within retry queue
}
```

### 5. Mastery Tracking Logic

**Decision**: Single correct answer in cross-lesson review grants mastery
**Rationale**: MVP simplicity. Multi-attempt thresholds add complexity without proven benefit.
**Alternatives Considered**:
- 2-3 correct answers required → deferred to post-MVP
- Weighted by difficulty → deferred to post-MVP

**State Transitions**:
```
[Initial Mistake] → is_last_correct = false
[Same-lesson retry correct] → is_last_correct = false (unchanged)
[Cross-lesson review correct] → is_last_correct = true (mastered)
[Cross-lesson review incorrect] → is_last_correct = false (stays in queue)
```

### 6. Same-Day Exclusion Implementation

**Decision**: Filter by `created_at::date = CURRENT_DATE` in query
**Rationale**: Simple date comparison, handles timezone via Supabase's server time.
**Alternatives Considered**:
- Client-side filtering → rejected (less efficient, timezone complexity)
- Separate "available_at" column → over-engineering for MVP

**Query Pattern**:
```sql
SELECT * FROM user_exercise_mistakes
WHERE user_id = $1
  AND is_last_correct = FALSE
  AND lesson_id != $2  -- not current lesson
  AND created_at::date < CURRENT_DATE  -- not today
ORDER BY created_at ASC  -- FIFO
LIMIT 2;
```

### 7. Visual Indicator Component

**Decision**: Single `RetryIndicator` component with type prop
**Rationale**: Both indicators share styling, differ only in text. Single component maintains consistency.

**Design Specs** (from epics.md):
```css
.retry-indicator {
  font-size: 0.8125rem;  /* 13px */
  color: var(--color-accent);  /* terracotta/accent */
  margin-top: -12px;
  margin-bottom: 8px;
}
```

**Props**:
```typescript
interface RetryIndicatorProps {
  type: 'same-lesson' | 'cross-lesson'
}
// same-lesson → "Let's try this again"
// cross-lesson → "Recap past mistake"
```

### 8. Offline Considerations

**Decision**: Mistake recording uses optimistic updates with offline queue
**Rationale**: Constitution requires offline-first. Users should be able to complete lessons offline; mistakes sync when online.
**Implementation**:
- Zustand store for pending mistake mutations
- TanStack Query mutation with `onMutate` optimistic update
- `onError` queues for retry via existing offline sync pattern

### 9. Testing Strategy

**Decision**: E2E tests primary (per constitution), unit tests for injection logic
**Rationale**: Constitution Principle I mandates Playwright E2E. Injection algorithm has complex edge cases worth unit testing.

**E2E Test Scenarios**:
1. Fail exercise → appears at lesson end with "Let's try this again"
2. Complete same-lesson retry → lesson can finish
3. Next day, start new lesson → see "Recap past mistake"
4. Answer cross-lesson review correctly → removed from queue
5. Multiple failures same day → no reviews in same-day lessons

**Unit Test Scenarios**:
- `injectReviewExercises()` positioning logic
- `filterEligibleMistakes()` same-day/current-lesson exclusion
- `calculateInjectionPositions()` for various screen counts

## Dependencies Identified

| Dependency | Status | Notes |
|------------|--------|-------|
| `user_exercise_mistakes` table | EXISTS | Need migration to add lesson_id, content, screen_type |
| LessonPlayer component | EXISTS | Extend with retry logic |
| useLessonScreens hook | EXISTS | Extend to inject reviews |
| TanStack Query | EXISTS | Use for fetching eligible mistakes |
| Zustand | EXISTS | Extend useProgressStore for retry queue |
| queryKeys factory | EXISTS | Add keys for mistakes |

## Open Questions Resolved

All clarifications from spec session have been incorporated:
- Mastery threshold: single correct answer ✓
- Review mode: no impact on retry queue ✓
- Selection priority: FIFO ✓
- Same-lesson retry: at lesson end, "Let's try this again", no mastery ✓
- Same-day exclusion: exercises failed today not injected ✓
- Dual labels: "Let's try this again" vs "Recap past mistake" ✓
