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
$$ LANGUAGE plpgsql SET search_path = '';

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
$$ LANGUAGE plpgsql SET search_path = '';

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

  -- Insert user profile with auth_provider and last_login_at.
  -- ON CONFLICT DO NOTHING keeps signup from ever failing if a profile row already
  -- exists (e.g. seeded users, or a re-fired trigger), which would otherwise abort
  -- auth user creation and leave the account unusable.
  INSERT INTO public.users (id, email, display_name, auth_provider, last_login_at)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'display_name',
    v_provider,
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;

  -- Initialize user streaks
  INSERT INTO public.user_streaks (user_id) VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- handle_new_user is invoked only by the trigger on auth.users (see auth-triggers.sql).
-- Triggers fire regardless of EXECUTE grants, so revoke the default PUBLIC grant to keep
-- this SECURITY DEFINER function from being callable as an RPC (security advisor 0028/0029).
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Update last_login_at using server NOW()
CREATE OR REPLACE FUNCTION public.update_last_login(p_user_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.users
  SET last_login_at = NOW()
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- SECURITY DEFINER: restrict to signed-in users. Revoke the default PUBLIC grant
-- (which is how anon could call it) before granting to authenticated (advisor 0028/0029).
REVOKE EXECUTE ON FUNCTION public.update_last_login(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_last_login(UUID) TO authenticated;

-- ============================================
-- LESSON COMPLETION FUNCTIONS
-- ============================================

-- Helper: Get the next lesson ID in course order after the given lesson
-- Returns NULL if the given lesson is the last one in the course
-- Updated for topic hierarchy: Course → Section → Topic → Lesson
CREATE OR REPLACE FUNCTION public.get_next_lesson_id(p_lesson_id UUID)
RETURNS UUID AS $$
DECLARE
  v_topic_id UUID;
  v_section_id UUID;
  v_course_id UUID;
  v_lesson_order SMALLINT;
  v_topic_order SMALLINT;
  v_section_order SMALLINT;
  v_next_lesson_id UUID;
BEGIN
  -- Get current lesson's topic, section, and order info
  SELECT l.topic_id, l."order", t.section_id, t."order", s.course_id, s.section_order
  INTO v_topic_id, v_lesson_order, v_section_id, v_topic_order, v_course_id, v_section_order
  FROM public.lessons l
  JOIN public.topics t ON t.id = l.topic_id
  JOIN public.sections s ON s.id = t.section_id
  WHERE l.id = p_lesson_id;

  IF v_topic_id IS NULL THEN
    RETURN NULL;
  END IF;

  -- Try to find next lesson in same topic
  SELECT l.id INTO v_next_lesson_id
  FROM public.lessons l
  WHERE l.topic_id = v_topic_id
    AND l."order" > v_lesson_order
  ORDER BY l."order" ASC
  LIMIT 1;

  IF v_next_lesson_id IS NOT NULL THEN
    RETURN v_next_lesson_id;
  END IF;

  -- No more lessons in current topic, find first lesson of next topic in same section
  SELECT l.id INTO v_next_lesson_id
  FROM public.topics t
  JOIN public.lessons l ON l.topic_id = t.id
  WHERE t.section_id = v_section_id
    AND t."order" > v_topic_order
  ORDER BY t."order" ASC, l."order" ASC
  LIMIT 1;

  IF v_next_lesson_id IS NOT NULL THEN
    RETURN v_next_lesson_id;
  END IF;

  -- No more topics in current section, find first lesson of first topic in next section
  SELECT l.id INTO v_next_lesson_id
  FROM public.sections s
  JOIN public.topics t ON t.section_id = s.id
  JOIN public.lessons l ON l.topic_id = t.id
  WHERE s.course_id = v_course_id
    AND s.section_order > v_section_order
  ORDER BY s.section_order ASC, t."order" ASC, l."order" ASC
  LIMIT 1;

  RETURN v_next_lesson_id;
END;
$$ LANGUAGE plpgsql SET search_path = '';

-- RPC: Complete a lesson with client's local date for accurate active day tracking
-- Updates both user_lesson_progress (for analytics) and user_course_progress (for UI)
-- Updated for topic hierarchy: Course → Section → Topic → Lesson
CREATE OR REPLACE FUNCTION public.complete_lesson(
  p_user_id UUID,
  p_lesson_id UUID,
  p_local_date DATE
)
RETURNS VOID AS $$
DECLARE
  v_course_id UUID;
  v_topic_id UUID;
  v_section_id UUID;
  v_next_lesson_id UUID;
  v_next_topic_id UUID;
  v_next_section_id UUID;
  v_is_course_complete BOOLEAN;
BEGIN
  -- Insert or update lesson progress (analytics)
  INSERT INTO public.user_lesson_progress (user_id, lesson_id, is_completed, completed_at)
  VALUES (p_user_id, p_lesson_id, TRUE, NOW())
  ON CONFLICT (user_id, lesson_id) DO UPDATE
  SET is_completed = TRUE, completed_at = NOW()
  WHERE user_lesson_progress.is_completed = FALSE;

  -- Get course_id, topic_id, and section_id from the completed lesson
  SELECT s.course_id, l.topic_id, t.section_id
  INTO v_course_id, v_topic_id, v_section_id
  FROM public.lessons l
  JOIN public.topics t ON t.id = l.topic_id
  JOIN public.sections s ON s.id = t.section_id
  WHERE l.id = p_lesson_id;

  -- Get the next lesson in course order
  v_next_lesson_id := public.get_next_lesson_id(p_lesson_id);
  v_is_course_complete := v_next_lesson_id IS NULL;

  -- Get the topic and section of the next lesson (if any)
  IF v_next_lesson_id IS NOT NULL THEN
    SELECT l.topic_id, t.section_id
    INTO v_next_topic_id, v_next_section_id
    FROM public.lessons l
    JOIN public.topics t ON t.id = l.topic_id
    WHERE l.id = v_next_lesson_id;
  ELSE
    v_next_topic_id := v_topic_id;
    v_next_section_id := v_section_id;
  END IF;

  -- Upsert user_course_progress (includes current_topic_id for topic hierarchy)
  INSERT INTO public.user_course_progress (
    user_id,
    course_id,
    current_lesson_id,
    current_topic_id,
    current_section_id,
    completed_at
  )
  VALUES (
    p_user_id,
    v_course_id,
    v_next_lesson_id,
    v_next_topic_id,
    v_next_section_id,
    CASE WHEN v_is_course_complete THEN NOW() ELSE NULL END
  )
  ON CONFLICT (user_id, course_id) DO UPDATE
  SET
    current_lesson_id = EXCLUDED.current_lesson_id,
    current_topic_id = EXCLUDED.current_topic_id,
    current_section_id = EXCLUDED.current_section_id,
    completed_at = CASE
      WHEN EXCLUDED.completed_at IS NOT NULL THEN EXCLUDED.completed_at
      ELSE user_course_progress.completed_at
    END;

  -- Record active day using client's local date (only increments if not already counted today)
  PERFORM public.record_user_active_day(p_user_id, p_local_date);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- SECURITY DEFINER: restrict to signed-in users. Revoke the default PUBLIC grant
-- (which is how anon could call it) before granting to authenticated (advisor 0028/0029).
REVOKE EXECUTE ON FUNCTION public.complete_lesson(UUID, UUID, DATE) FROM PUBLIC, anon;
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
$$ LANGUAGE plpgsql SET search_path = '';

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
$$ LANGUAGE plpgsql SET search_path = '';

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
$$ LANGUAGE plpgsql SET search_path = '';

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
$$ LANGUAGE plpgsql SET search_path = '';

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
$$ LANGUAGE plpgsql SET search_path = '';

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
