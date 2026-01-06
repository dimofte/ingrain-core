-- Schema-First Database: Functions and Triggers
-- Load order: 4 of 6 (controlled by schema_paths in config.toml)
-- This file is AUTHORITATIVE. Migrations are generated artifacts.
-- NOTE: Auth triggers are in auth-triggers.sql (CLI cannot diff those)

-- ============================================
-- UTILITY FUNCTIONS
-- ============================================

-- Reusable updated_at function
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Helper function to increment active_days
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
-- USER MANAGEMENT FUNCTIONS
-- ============================================

-- Function to handle new user creation from auth
-- NOTE: The trigger that calls this function is in auth-triggers.sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_provider TEXT;
BEGIN
  -- Extract provider from auth.users metadata.
  -- For OAuth users, Supabase populates raw_app_meta_data with `provider` and/or `providers`.
  v_provider := COALESCE(
    NULLIF(NEW.raw_app_meta_data->>'provider', ''),
    NULLIF(NEW.raw_app_meta_data->'providers'->>0, ''),
    'unknown'
  );

  -- Insert user profile with auth_provider and last_login_at
  INSERT INTO public.users (id, email, display_name, auth_provider, last_login_at)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'display_name',
    v_provider,
    NOW()
  );

  -- Initialize user streaks
  INSERT INTO public.user_streaks (user_id) VALUES (NEW.id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update last_login_at using server NOW()
CREATE OR REPLACE FUNCTION public.update_last_login(p_user_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.users
  SET last_login_at = NOW()
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.update_last_login(UUID) TO authenticated;

-- ============================================
-- LESSON COMPLETION FUNCTIONS
-- ============================================

-- RPC: Complete a lesson with client's local date for accurate active day tracking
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

-- Trigger function: on_lesson_completed
-- Handles user_practice population and activity logging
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

-- Trigger: trg_lesson_completed
CREATE TRIGGER trg_lesson_completed
  AFTER INSERT OR UPDATE ON public.user_lesson_progress
  FOR EACH ROW EXECUTE FUNCTION public.on_lesson_completed();

-- ============================================
-- PRACTICE FUNCTIONS
-- ============================================

-- Mark a practice as completed (single execution)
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

-- Complete a practice session
CREATE OR REPLACE FUNCTION public.complete_practice_session(
  p_user_id UUID,
  p_practice_id UUID
)
RETURNS VOID AS $$
BEGIN
  UPDATE public.user_practice
  SET
    is_active = FALSE,
    times_completed = COALESCE(times_completed, 0) + 1,
    session_practice = 0
  WHERE user_id = p_user_id AND practice_id = p_practice_id;

  -- Log activity
  INSERT INTO public.user_activities (user_id, activity_type, reference_id, metadata)
  VALUES (p_user_id, 'practice_completed', p_practice_id, '{"action": "session_complete"}'::jsonb);
END;
$$ LANGUAGE plpgsql;

-- Select (activate) a practice
CREATE OR REPLACE FUNCTION public.select_practice(
  p_user_id UUID,
  p_practice_id UUID
)
RETURNS VOID AS $$
BEGIN
  -- First deactivate any currently active practice for this user
  UPDATE public.user_practice
  SET is_active = FALSE
  WHERE user_id = p_user_id AND is_active = TRUE;

  -- Activate the selected practice
  UPDATE public.user_practice
  SET
    is_active = TRUE,
    current_selected_at = NOW(),
    first_selected_at = COALESCE(first_selected_at, NOW()),
    times_selected = COALESCE(times_selected, 0) + 1,
    session_practice = 0,
    today_practice = 0,
    today_date = NULL
  WHERE user_id = p_user_id AND practice_id = p_practice_id;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- EXERCISE MISTAKE FUNCTIONS
-- ============================================

-- Trigger function to auto-update attempted_at and increment rep_count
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

-- Trigger for INSERT and UPDATE OF selected_answer only
-- This allows other updates (e.g., is_last_correct for mastery) to skip timestamp/rep_count logic
CREATE TRIGGER update_mistake_timestamps_trigger
BEFORE INSERT OR UPDATE OF selected_answer ON public.user_exercise_mistakes
FOR EACH ROW
EXECUTE FUNCTION public.update_mistake_timestamps();

-- ============================================
-- SCREENS TRIGGERS
-- ============================================

-- Trigger for screens updated_at
CREATE TRIGGER trg_screens_updated_at
  BEFORE UPDATE ON public.screens
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
