-- Migration: Add active_days column to user_streaks
-- Tracks cumulative count of days user was active (survives missed days unlike streaks)

-- ============================================
-- 1. Add active_days column to user_streaks
-- ============================================
ALTER TABLE public.user_streaks
ADD COLUMN active_days INT NOT NULL DEFAULT 0;

-- ============================================
-- 2. Helper function to increment active_days
-- ============================================
-- Called by triggers when user completes a lesson or practice
-- Only increments if last_activity_date is not today (avoiding double-count)

CREATE OR REPLACE FUNCTION public.record_user_active_day(
  p_user_id UUID,
  p_date DATE
)
RETURNS VOID AS $$
BEGIN
  UPDATE public.user_streaks
  SET
    active_days = CASE
      WHEN last_activity_date IS NULL OR last_activity_date < p_date THEN active_days + 1
      ELSE active_days
    END,
    last_activity_date = p_date
  WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 3. Update mark_practice_completed to record active day
-- ============================================
CREATE OR REPLACE FUNCTION public.mark_practice_completed(
  p_user_id UUID,
  p_practice_id UUID,
  p_local_date DATE
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO public.user_practice (user_id, practice_id, total_practice, session_practice, today_practice, today_date)
  VALUES (
    p_user_id,
    p_practice_id,
    1, -- total
    1, -- session
    1, -- today
    p_local_date
  )
  ON CONFLICT (user_id, practice_id) DO UPDATE
  SET
    total_practice = user_practice.total_practice + 1,
    session_practice = user_practice.session_practice + 1,
    -- Reset today_practice if date changed, else increment
    today_practice = CASE
      WHEN user_practice.today_date = EXCLUDED.today_date THEN user_practice.today_practice + 1
      ELSE 1
    END,
    today_date = EXCLUDED.today_date,
    -- Decrement pending_ideal, floor at 0
    pending_ideal = GREATEST(user_practice.pending_ideal - 1, 0);

  -- Log activity
  INSERT INTO public.user_activities (user_id, activity_type, reference_id)
  VALUES (p_user_id, 'practice_logged', p_practice_id);

  -- Record active day (only increments if not already counted today)
  PERFORM public.record_user_active_day(p_user_id, p_local_date);
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 4. Update on_lesson_completed to record active day
-- ============================================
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

    -- Record active day (only increments if not already counted today)
    PERFORM public.record_user_active_day(NEW.user_id, CURRENT_DATE);

  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
