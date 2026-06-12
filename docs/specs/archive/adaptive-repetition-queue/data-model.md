# Data Model: Adaptive Exercise Repetition Queue

**Date**: 2026-01-01
**Feature**: Story 3.10 - Adaptive Exercise Repetition Queue

## Entity Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    user_exercise_mistakes                        │
│  (Extended from existing table)                                  │
├─────────────────────────────────────────────────────────────────┤
│  id                UUID          PK                              │
│  user_id           UUID          FK → auth.users                 │
│  screen_id         UUID          FK → screens                    │
│  lesson_id         UUID          FK → lessons (NEW)              │
│  screen_type       TEXT          (NEW) - for rendering           │
│  content           JSONB         (NEW) - exercise snapshot        │
│  is_last_correct   BOOLEAN       default FALSE                   │
│  selected_answer   JSONB         user's last answer              │
│  attempted_at      TIMESTAMPTZ   last attempt timestamp          │
│  created_at        TIMESTAMPTZ   (NEW) first failure timestamp   │
├─────────────────────────────────────────────────────────────────┤
│  INDEXES:                                                        │
│  - idx_mistakes_user_pending (user_id, is_last_correct)          │
│    WHERE is_last_correct = FALSE                                 │
│  - idx_mistakes_lesson (lesson_id) (NEW)                         │
│  UNIQUE: (user_id, screen_id) - prevents duplicates              │
└─────────────────────────────────────────────────────────────────┘
```

## Database Migration

**File**: `supabase/migrations/YYYYMMDD_add_mistake_repetition_fields.sql`

```sql
-- Add new columns to user_exercise_mistakes for adaptive repetition

-- lesson_id: Required for same-lesson and current-lesson exclusion
ALTER TABLE user_exercise_mistakes
ADD COLUMN IF NOT EXISTS lesson_id UUID REFERENCES lessons(id) ON DELETE CASCADE;

-- screen_type: Required to render correct component during cross-lesson review
ALTER TABLE user_exercise_mistakes
ADD COLUMN IF NOT EXISTS screen_type TEXT NOT NULL DEFAULT 'multiple_choice_single';

-- content: Snapshot of exercise for cross-lesson review (original may change)
ALTER TABLE user_exercise_mistakes
ADD COLUMN IF NOT EXISTS content JSONB;

-- created_at: First failure timestamp (for FIFO ordering and same-day exclusion)
-- attempted_at tracks last attempt; created_at tracks first failure
ALTER TABLE user_exercise_mistakes
ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Unique constraint: One entry per user per screen (upsert pattern)
ALTER TABLE user_exercise_mistakes
DROP CONSTRAINT IF EXISTS user_exercise_mistakes_user_screen_unique;

ALTER TABLE user_exercise_mistakes
ADD CONSTRAINT user_exercise_mistakes_user_screen_unique
UNIQUE (user_id, screen_id);

-- Index for lesson-based filtering
CREATE INDEX IF NOT EXISTS idx_mistakes_lesson
ON user_exercise_mistakes(lesson_id);

-- Index for same-day exclusion queries (date extraction)
CREATE INDEX IF NOT EXISTS idx_mistakes_created_date
ON user_exercise_mistakes((created_at::date));

-- Update existing rows to have lesson_id from their screen's lesson
UPDATE user_exercise_mistakes m
SET lesson_id = s.lesson_id
FROM screens s
WHERE m.screen_id = s.id
  AND m.lesson_id IS NULL;

-- Make lesson_id NOT NULL after backfill
ALTER TABLE user_exercise_mistakes
ALTER COLUMN lesson_id SET NOT NULL;

-- Comment for documentation
COMMENT ON TABLE user_exercise_mistakes IS
'Tracks exercise failures for adaptive repetition. Exercises are reviewed in future lessons until is_last_correct = true.';

COMMENT ON COLUMN user_exercise_mistakes.lesson_id IS
'Source lesson where mistake occurred. Used for current-lesson and same-lesson exclusion.';

COMMENT ON COLUMN user_exercise_mistakes.content IS
'JSONB snapshot of exercise content at time of failure. Ensures review shows original question even if content changes.';

COMMENT ON COLUMN user_exercise_mistakes.created_at IS
'First failure timestamp. Used for FIFO selection (older mistakes reviewed first) and same-day exclusion.';
```

## TypeScript Types

**File**: `types/exercise-mistakes.ts`

```typescript
import type { Tables } from './database'
import type { AnyScreenContent, ScreenType } from './screen-content'

/**
 * Raw database row from user_exercise_mistakes table
 */
export type ExerciseMistakeRow = Tables<'user_exercise_mistakes'>

/**
 * Typed exercise mistake with parsed content
 */
export interface ExerciseMistake {
  id: string
  userId: string
  screenId: string
  lessonId: string
  screenType: ScreenType
  content: AnyScreenContent
  isLastCorrect: boolean
  selectedAnswer: unknown
  attemptedAt: string
  createdAt: string
}

/**
 * Review exercise injected into lesson flow
 */
export interface ReviewExercise {
  /** Original mistake record ID */
  mistakeId: string
  /** Screen type for component rendering */
  screenType: ScreenType
  /** Snapshotted exercise content */
  content: AnyScreenContent
  /** Type of review for visual indicator */
  reviewType: 'same-lesson' | 'cross-lesson'
  /** Position in lesson flow (after injection) */
  position: number
}

/**
 * Same-lesson retry queue item
 */
export interface RetryQueueItem {
  /** Original screen ID */
  screenId: string
  /** Screen type for rendering */
  screenType: ScreenType
  /** Exercise content */
  content: AnyScreenContent
  /** Position in original lesson (for tracking) */
  originalPosition: number
}

/**
 * Query parameters for fetching eligible mistakes
 */
export interface EligibleMistakesQuery {
  userId: string
  currentLessonId: string
  limit?: number  // default 2
}

/**
 * Result of mistake eligibility check
 */
export interface EligibleMistakesResult {
  mistakes: ExerciseMistake[]
  hasMore: boolean  // True if more than limit available
}
```

## Query Patterns

### 1. Record New Mistake (Upsert)

```typescript
// lib/api/exercise-mistakes.ts
export async function recordMistake(params: {
  userId: string
  screenId: string
  lessonId: string
  screenType: ScreenType
  content: AnyScreenContent
  selectedAnswer: unknown
}): Promise<void> {
  const { error } = await supabase
    .from('user_exercise_mistakes')
    .upsert({
      user_id: params.userId,
      screen_id: params.screenId,
      lesson_id: params.lessonId,
      screen_type: params.screenType,
      content: params.content,
      selected_answer: params.selectedAnswer,
      is_last_correct: false,
      attempted_at: new Date().toISOString(),
      // created_at only set on insert (default), not updated on subsequent failures
    }, {
      onConflict: 'user_id,screen_id',
      ignoreDuplicates: false,
    })

  if (error) throw error
}
```

### 2. Fetch Eligible Mistakes for Cross-Lesson Review

```typescript
// lib/api/exercise-mistakes.ts
export async function fetchEligibleMistakes(
  params: EligibleMistakesQuery
): Promise<EligibleMistakesResult> {
  const { data, error, count } = await supabase
    .from('user_exercise_mistakes')
    .select('*', { count: 'exact' })
    .eq('user_id', params.userId)
    .eq('is_last_correct', false)
    .neq('lesson_id', params.currentLessonId)  // Not from current lesson
    .lt('created_at', getTodayStart())          // Not from today
    .order('created_at', { ascending: true })   // FIFO
    .limit(params.limit ?? 2)

  if (error) throw error

  return {
    mistakes: (data ?? []).map(parseMistakeRow),
    hasMore: (count ?? 0) > (params.limit ?? 2),
  }
}

function getTodayStart(): string {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return today.toISOString()
}
```

### 3. Mark Mistake as Mastered

```typescript
// lib/api/exercise-mistakes.ts
export async function markMistakeMastered(
  userId: string,
  screenId: string
): Promise<void> {
  const { error } = await supabase
    .from('user_exercise_mistakes')
    .update({
      is_last_correct: true,
      attempted_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('screen_id', screenId)

  if (error) throw error
}
```

### 4. Update Mistake on Incorrect Cross-Lesson Review

```typescript
// lib/api/exercise-mistakes.ts
export async function updateMistakeAttempt(
  userId: string,
  screenId: string,
  selectedAnswer: unknown
): Promise<void> {
  const { error } = await supabase
    .from('user_exercise_mistakes')
    .update({
      selected_answer: selectedAnswer,
      attempted_at: new Date().toISOString(),
      // is_last_correct remains false
    })
    .eq('user_id', userId)
    .eq('screen_id', screenId)

  if (error) throw error
}
```

## State Model

### LessonPlayer Extended State

```typescript
// In LessonPlayer.tsx
interface LessonPlayerState {
  // Existing
  currentIndex: number
  screenResults: (ScreenResult | null)[]
  showExitSheet: boolean

  // New: Combined screens (original + injected reviews)
  allScreens: ScreenWithReviewInfo[]

  // New: Same-lesson retry
  retryQueue: RetryQueueItem[]
  isRetryPhase: boolean
  currentRetryIndex: number
}

interface ScreenWithReviewInfo {
  screen: TypedScreen | null  // null for review exercises
  reviewExercise: ReviewExercise | null  // null for original screens
  isReview: boolean
}
```

## Validation Rules

| Rule | Implementation |
|------|----------------|
| One entry per user per screen | UNIQUE(user_id, screen_id) constraint |
| lesson_id required | NOT NULL after migration |
| content snapshot required for reviews | Check in recordMistake before insert |
| Same-day exclusion | `created_at::date < CURRENT_DATE` filter |
| Current lesson exclusion | `lesson_id != $currentLessonId` filter |
| Max 2 reviews per lesson | `LIMIT 2` in query |
| FIFO ordering | `ORDER BY created_at ASC` |

## RLS Policies

The existing RLS policies on `user_exercise_mistakes` should be sufficient:

```sql
-- Users can only access their own mistakes
CREATE POLICY "Users can view own mistakes"
  ON user_exercise_mistakes FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own mistakes"
  ON user_exercise_mistakes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own mistakes"
  ON user_exercise_mistakes FOR UPDATE
  USING (auth.uid() = user_id);
```

## Query Keys (Constitution Requirement)

Add to `lib/queryKeys.ts`:

```typescript
export const queryKeys = {
  // ... existing keys

  mistakes: {
    all: ['mistakes'] as const,
    eligible: (userId: string, lessonId: string) =>
      [...queryKeys.mistakes.all, 'eligible', userId, lessonId] as const,
    byUser: (userId: string) =>
      [...queryKeys.mistakes.all, 'user', userId] as const,
  },
}
```
