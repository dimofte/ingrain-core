-- Migration: Add fields for adaptive exercise repetition queue
-- Feature: Story 3.10 - Adaptive Exercise Repetition Queue
-- Adds: lesson_id, created_at, attempted_at
-- Note: screen_type and content are fetched fresh from screens table (not snapshotted)
-- Adds: UNIQUE constraint on (user_id, screen_id) for upsert pattern

-- ============================================
-- 1. ADD NEW COLUMNS
-- ============================================

-- lesson_id: Required for same-lesson retry and current-lesson exclusion
ALTER TABLE public.user_exercise_mistakes
ADD COLUMN IF NOT EXISTS lesson_id UUID REFERENCES public.lessons(id) ON DELETE CASCADE;

-- created_at: First failure timestamp (for FIFO ordering and same-day exclusion)
ALTER TABLE public.user_exercise_mistakes
ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- attempted_at: Last attempt timestamp (was removed in earlier migration, adding back)
ALTER TABLE public.user_exercise_mistakes
ADD COLUMN IF NOT EXISTS attempted_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- ============================================
-- 2. BACKFILL DATA FROM SCREENS TABLE
-- ============================================

-- Backfill lesson_id from screens table for existing rows
UPDATE public.user_exercise_mistakes m
SET lesson_id = s.lesson_id
FROM public.screens s
WHERE m.screen_id = s.id
  AND m.lesson_id IS NULL;

-- ============================================
-- 3. ADD CONSTRAINTS
-- ============================================

-- Make lesson_id NOT NULL after backfill
ALTER TABLE public.user_exercise_mistakes
ALTER COLUMN lesson_id SET NOT NULL;

-- Unique constraint: One entry per user per screen (upsert pattern)
ALTER TABLE public.user_exercise_mistakes
DROP CONSTRAINT IF EXISTS user_exercise_mistakes_user_screen_unique;

ALTER TABLE public.user_exercise_mistakes
ADD CONSTRAINT user_exercise_mistakes_user_screen_unique
UNIQUE (user_id, screen_id);

-- ============================================
-- 4. ADD INDEXES
-- ============================================

-- Index for lesson-based filtering (same-lesson retry exclusion)
CREATE INDEX IF NOT EXISTS idx_mistakes_lesson
ON public.user_exercise_mistakes(lesson_id);

-- Index for same-day exclusion queries (uses range comparison: created_at < today_start)
CREATE INDEX IF NOT EXISTS idx_mistakes_created_at
ON public.user_exercise_mistakes(created_at);

-- Index for cross-lesson review queries (user, not correct, ordered by created_at)
CREATE INDEX IF NOT EXISTS idx_mistakes_cross_lesson_review
ON public.user_exercise_mistakes(user_id, is_last_correct, created_at)
WHERE is_last_correct = FALSE;

-- ============================================
-- 5. ADD TRIGGER FOR attempted_at AND rep_count
-- ============================================

-- Trigger function to:
-- 1. Auto-update attempted_at on INSERT/UPDATE (server-side timestamp)
-- 2. Increment rep_count on UPDATE (subsequent failures)
CREATE OR REPLACE FUNCTION public.update_mistake_timestamps()
RETURNS TRIGGER AS $$
BEGIN
  -- Always set attempted_at to server time
  NEW.attempted_at = now();

  -- Increment rep_count on UPDATE (subsequent failure for same exercise)
  IF TG_OP = 'UPDATE' THEN
    NEW.rep_count = COALESCE(OLD.rep_count, 0) + 1;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing triggers if exist (for idempotency)
DROP TRIGGER IF EXISTS set_attempted_at_trigger ON public.user_exercise_mistakes;
DROP TRIGGER IF EXISTS update_mistake_timestamps_trigger ON public.user_exercise_mistakes;

-- Create trigger for INSERT and UPDATE OF selected_answer only
-- This allows other updates (e.g., is_last_correct for mastery) to skip timestamp/rep_count logic
CREATE TRIGGER update_mistake_timestamps_trigger
BEFORE INSERT OR UPDATE OF selected_answer ON public.user_exercise_mistakes
FOR EACH ROW
EXECUTE FUNCTION public.update_mistake_timestamps();

-- ============================================
-- 6. ADD UPDATE POLICY
-- ============================================

-- Add UPDATE policy for users to update their own mistakes (mark as mastered)
CREATE POLICY "Users update own mistakes"
ON public.user_exercise_mistakes
FOR UPDATE
USING (auth.uid() = user_id);

-- ============================================
-- 7. ADD COMMENTS
-- ============================================

COMMENT ON TABLE public.user_exercise_mistakes IS
'Tracks exercise failures for adaptive repetition. Exercises are reviewed in future lessons until is_last_correct = true. Screen content is fetched fresh from screens table during review (not snapshotted).';

COMMENT ON COLUMN public.user_exercise_mistakes.lesson_id IS
'Source lesson where mistake occurred. Used for current-lesson and same-lesson exclusion.';

COMMENT ON COLUMN public.user_exercise_mistakes.created_at IS
'First failure timestamp. Used for FIFO selection (older mistakes reviewed first) and same-day exclusion.';

COMMENT ON COLUMN public.user_exercise_mistakes.attempted_at IS
'Last attempt timestamp. Updated on each retry attempt.';
