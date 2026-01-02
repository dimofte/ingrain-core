# Quickstart: Adaptive Exercise Repetition Queue

**Feature**: Story 3.10 - Adaptive Exercise Repetition Queue
**Branch**: `mistake-repetition`

## Prerequisites

- [ ] Supabase local dev running (`pnpm supabase start`)
- [ ] Web dev server (`pnpm dev`)
- [ ] Existing lesson with exercises to test

## Implementation Order

### Phase 1: Database & Types (Foundation)

1. **Create migration file**
   - Path: `supabase/migrations/YYYYMMDD_add_mistake_repetition_fields.sql`
   - Adds: `lesson_id`, `screen_type`, `content`, `created_at` columns
   - Adds: `UNIQUE(user_id, screen_id)` constraint
   - Run: `pnpm supabase db push`

2. **Generate updated types**
   - Run: `pnpm supabase gen types typescript --local > types/database.ts`

3. **Add TypeScript types**
   - Path: `types/exercise-mistakes.ts`
   - Types: `ExerciseMistake`, `ReviewExercise`, `RetryQueueItem`

4. **Add query keys**
   - Path: `lib/queryKeys.ts`
   - Add: `mistakes.eligible()`, `mistakes.byUser()`

### Phase 2: API Layer

5. **Create mistake API functions**
   - Path: `lib/api/exercise-mistakes.ts`
   - Functions:
     - `recordMistake()` - upsert on incorrect answer
     - `fetchEligibleMistakes()` - get cross-lesson reviews
     - `markMistakeMastered()` - set is_last_correct = true
     - `updateMistakeAttempt()` - update on incorrect review

6. **Create hooks**
   - Path: `hooks/useExerciseMistakes.ts`
   - Hook: `useEligibleMistakes(userId, lessonId)` - TanStack Query
   - Hook: `useRecordMistake()` - mutation with optimistic update
   - Hook: `useMarkMastered()` - mutation

### Phase 3: UI Components

7. **Create RetryIndicator component**
   - Path: `components/domain/lesson/RetryIndicator.tsx`
   - Props: `type: 'same-lesson' | 'cross-lesson'`
   - Text: "Let's try this again" / "Recap past mistake"
   - Styling: accent color, 0.8125rem, positioned below progress bar

8. **Update LessonProgressHeader**
   - Path: `components/domain/lesson/LessonProgressHeader.tsx`
   - Add slot for RetryIndicator below progress dots

### Phase 4: Same-Lesson Retry Logic

9. **Add retry state to LessonPlayer**
   - Path: `components/domain/lesson/LessonPlayer.tsx`
   - State: `retryQueue`, `isRetryPhase`, `currentRetryIndex`
   - Logic: Append failed exercises to queue on incorrect answer

10. **Implement retry phase navigation**
    - After last regular screen, check if retryQueue has items
    - Enter retry phase if queue not empty
    - Loop retry exercise until correct
    - Remove from queue on correct, move to next
    - Lesson complete only when queue empty

11. **Record mistakes on incorrect answer**
    - Call `recordMistake()` when `onComplete(false)` triggered
    - Add to local retry queue simultaneously

### Phase 5: Cross-Lesson Review Injection

12. **Create injection utility**
    - Path: `lib/lesson-utils.ts`
    - Function: `injectReviewExercises(screens, reviews)` → `ScreenWithReviewInfo[]`
    - Positions: ~1/3 and ~2/3 through lesson
    - Never back-to-back

13. **Extend useLessonScreens hook**
    - Path: `hooks/useLessonScreens.ts`
    - Fetch eligible mistakes alongside screens
    - Combine using injection utility
    - Return combined screen list with review metadata

14. **Update LessonPlayer to handle reviews**
    - Detect if current screen is review exercise
    - Show appropriate indicator
    - On correct: call `markMistakeMastered()`
    - On incorrect: call `updateMistakeAttempt()`

### Phase 6: Edge Cases & Polish

15. **Handle short lessons**
    - Skip injection if < 6 screens
    - Check in `injectReviewExercises()`

16. **Handle review mode**
    - Check if lesson in review mode
    - Skip all mistake recording in review mode (FR-005a)

17. **Handle empty retry queue**
    - No changes needed if queue empty
    - Ensure UI doesn't break

### Phase 7: E2E Tests

18. **Create E2E test file**
    - Path: `e2e/tests/mistake-repetition.spec.ts`
    - Tests:
      - Same-lesson retry flow
      - Cross-lesson review injection
      - Same-day exclusion
      - Mastery update

## File Checklist

| File | Action | Status |
|------|--------|--------|
| `supabase/migrations/YYYYMMDD_add_mistake_repetition_fields.sql` | Create | ⬜ |
| `types/database.ts` | Regenerate | ⬜ |
| `types/exercise-mistakes.ts` | Create | ⬜ |
| `lib/queryKeys.ts` | Update | ⬜ |
| `lib/api/exercise-mistakes.ts` | Create | ⬜ |
| `lib/lesson-utils.ts` | Create | ⬜ |
| `hooks/useExerciseMistakes.ts` | Create | ⬜ |
| `hooks/useLessonScreens.ts` | Update | ⬜ |
| `components/domain/lesson/RetryIndicator.tsx` | Create | ⬜ |
| `components/domain/lesson/LessonProgressHeader.tsx` | Update | ⬜ |
| `components/domain/lesson/LessonPlayer.tsx` | Update | ⬜ |
| `e2e/tests/mistake-repetition.spec.ts` | Create | ⬜ |

## Testing Checklist

### Manual Testing

- [ ] Fail an exercise → appears at lesson end
- [ ] Retry exercise incorrectly → repeats
- [ ] Retry exercise correctly → can finish lesson
- [ ] Next day, new lesson → see review with "Recap past mistake"
- [ ] Answer review correctly → removed from queue
- [ ] Answer review incorrectly → stays in queue
- [ ] Same day, new lesson → no reviews from today's failures
- [ ] Lesson with < 6 screens → no reviews injected
- [ ] Review mode lesson → no mistakes recorded

### E2E Tests

```bash
pnpm test:e2e --grep "mistake-repetition"
```

## Rollback Plan

If issues arise:
1. Disable feature flag (if implemented)
2. Revert migration: `pnpm supabase db reset` (dev only)
3. Remove new columns won't break existing functionality

## Performance Considerations

- Query eligible mistakes: ~10ms (indexed)
- Injection calculation: O(n) where n = screen count
- No additional network requests during lesson navigation
- Optimistic updates for mistake recording

## Dependencies

- Existing: `user_exercise_mistakes` table
- Existing: `LessonPlayer` component
- Existing: `useLessonScreens` hook
- Existing: `queryKeys` factory
