-- Migration: Add complete_lesson RPC function
-- Fixes timezone handling by accepting client's local date for active day tracking

-- ============================================
-- 1. Create complete_lesson RPC function
-- ============================================
-- Called by client when user finishes all screens in a lesson
-- Accepts client's local date for accurate active day tracking (FR-012)

CREATE OR REPLACE FUNCTION public.complete_lesson(
  p_user_id UUID,
  p_lesson_id UUID,
  p_local_date DATE
)
RETURNS VOID AS $$
BEGIN
  -- Insert or update lesson progress
  INSERT INTO public.user_lesson_progress (user_id, lesson_id, is_completed, completed_at)
  VALUES (p_user_id, p_lesson_id, TRUE, NOW())
  ON CONFLICT (user_id, lesson_id) DO UPDATE
  SET is_completed = TRUE, completed_at = NOW()
  WHERE user_lesson_progress.is_completed = FALSE;

  -- Record active day using client's local date (only increments if not already counted today)
  PERFORM public.record_user_active_day(p_user_id, p_local_date);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.complete_lesson(UUID, UUID, DATE) TO authenticated;

-- ============================================
-- 2. Update on_lesson_completed trigger
-- ============================================
-- Remove active day recording from trigger since RPC handles it with correct timezone
-- Trigger still handles: user_practice population and activity logging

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

    -- NOTE: Active day recording moved to complete_lesson RPC for correct timezone handling
    -- Direct inserts to user_lesson_progress (e.g., from admin/migrations) won't track active days

  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
