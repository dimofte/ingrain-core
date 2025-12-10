-- Migration: Implement feedback changes from Story 1-4 review
-- Feedback: BD's feedback (2025-12-10)
-- Changes:
-- 1. lesson_practice: rename ideal_executions to ideal_rep_count
-- 2. user_course_progress: add started_at column
-- 3. user_exercise_mistakes: remove attempted_at, add rep_count

-- ============================================
-- 1. RENAME COLUMN: ideal_executions → ideal_rep_count
-- ============================================
ALTER TABLE public.lesson_practice
RENAME COLUMN ideal_executions TO ideal_rep_count;

-- Update trigger function to use new column name
CREATE OR REPLACE FUNCTION public.on_lesson_completed()
RETURNS TRIGGER AS $$
BEGIN
  -- Only fire on FIRST completion (when switching from false to true)
  IF (TG_OP = 'INSERT' AND NEW.is_completed = TRUE) OR
     (TG_OP = 'UPDATE' AND OLD.is_completed = FALSE AND NEW.is_completed = TRUE) THEN

    -- Create/Update user_practice rows for linked practice
    INSERT INTO public.user_practice (user_id, practice_id, pending_ideal)
    SELECT NEW.user_id, lp.practice_id, lp.ideal_rep_count
    FROM public.lesson_practice lp
    WHERE lp.lesson_id = NEW.lesson_id
    ON CONFLICT (user_id, practice_id) DO UPDATE
    SET pending_ideal = user_practice.pending_ideal + EXCLUDED.pending_ideal;

    -- Log activity
    INSERT INTO public.user_activities (user_id, activity_type, reference_id)
    VALUES (NEW.user_id, 'lesson_completed', NEW.lesson_id);

  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 2. ADD COLUMN: started_at to user_course_progress
-- ============================================
ALTER TABLE public.user_course_progress
ADD COLUMN started_at TIMESTAMPTZ;

-- ============================================
-- 3. MODIFY TABLE: user_exercise_mistakes
-- ============================================
-- Remove attempted_at column (note: column name is attempted_at, not attempted_ad)
ALTER TABLE public.user_exercise_mistakes
DROP COLUMN attempted_at;

-- Add rep_count column (short positive number, default 1)
ALTER TABLE public.user_exercise_mistakes
ADD COLUMN rep_count SMALLINT NOT NULL DEFAULT 1;

-- Update index: idx_attempts_user_incorrect still valid (no column reference changes)
-- No need to recreate index.

-- ============================================
-- 4. UPDATE DATABASE DOCUMENTATION (db.md) - manually
-- ============================================
-- Documentation should be updated to reflect these changes:
-- - lesson_practice column renamed
-- - user_course_progress.started_at added
-- - user_exercise_mistakes: attempted_at removed, rep_count added