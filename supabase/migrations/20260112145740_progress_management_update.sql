set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.get_next_lesson_id(p_lesson_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
AS $function$
DECLARE
  v_section_id UUID;
  v_course_id UUID;
  v_lesson_order SMALLINT;
  v_section_order SMALLINT;
  v_next_lesson_id UUID;
BEGIN
  -- Get current lesson's section and order
  SELECT l.section_id, l.lesson_order, s.course_id, s.section_order
  INTO v_section_id, v_lesson_order, v_course_id, v_section_order
  FROM public.lessons l
  JOIN public.sections s ON s.id = l.section_id
  WHERE l.id = p_lesson_id;

  IF v_section_id IS NULL THEN
    RETURN NULL;
  END IF;

  -- Try to find next lesson in same section
  SELECT l.id INTO v_next_lesson_id
  FROM public.lessons l
  WHERE l.section_id = v_section_id
    AND l.lesson_order > v_lesson_order
  ORDER BY l.lesson_order ASC
  LIMIT 1;

  IF v_next_lesson_id IS NOT NULL THEN
    RETURN v_next_lesson_id;
  END IF;

  -- No more lessons in current section, find first lesson of next section
  SELECT l.id INTO v_next_lesson_id
  FROM public.sections s
  JOIN public.lessons l ON l.section_id = s.id
  WHERE s.course_id = v_course_id
    AND s.section_order > v_section_order
  ORDER BY s.section_order ASC, l.lesson_order ASC
  LIMIT 1;

  RETURN v_next_lesson_id;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.complete_lesson(p_user_id uuid, p_lesson_id uuid, p_local_date date)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  v_course_id UUID;
  v_section_id UUID;
  v_next_lesson_id UUID;
  v_is_course_complete BOOLEAN;
BEGIN
  -- Insert or update lesson progress (analytics)
  INSERT INTO public.user_lesson_progress (user_id, lesson_id, is_completed, completed_at)
  VALUES (p_user_id, p_lesson_id, TRUE, NOW())
  ON CONFLICT (user_id, lesson_id) DO UPDATE
  SET is_completed = TRUE, completed_at = NOW()
  WHERE user_lesson_progress.is_completed = FALSE;

  -- Get course_id and section_id from the completed lesson
  SELECT s.course_id, l.section_id
  INTO v_course_id, v_section_id
  FROM public.lessons l
  JOIN public.sections s ON s.id = l.section_id
  WHERE l.id = p_lesson_id;

  -- Get the next lesson in course order
  v_next_lesson_id := public.get_next_lesson_id(p_lesson_id);
  v_is_course_complete := v_next_lesson_id IS NULL;

  -- Upsert user_course_progress
  INSERT INTO public.user_course_progress (
    user_id,
    course_id,
    current_lesson_id,
    current_section_id,
    completed_at
  )
  VALUES (
    p_user_id,
    v_course_id,
    v_next_lesson_id,
    CASE WHEN v_is_course_complete THEN v_section_id
         ELSE (SELECT section_id FROM public.lessons WHERE id = v_next_lesson_id)
    END,
    CASE WHEN v_is_course_complete THEN NOW() ELSE NULL END
  )
  ON CONFLICT (user_id, course_id) DO UPDATE
  SET
    current_lesson_id = EXCLUDED.current_lesson_id,
    current_section_id = EXCLUDED.current_section_id,
    completed_at = CASE
      WHEN EXCLUDED.completed_at IS NOT NULL THEN EXCLUDED.completed_at
      ELSE user_course_progress.completed_at
    END;

  -- Record active day using client's local date (only increments if not already counted today)
  PERFORM public.record_user_active_day(p_user_id, p_local_date);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.complete_practice_session(p_user_id uuid, p_practice_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.mark_practice_completed(p_user_id uuid, p_practice_id uuid, p_local_date date)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.on_lesson_completed()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.select_practice(p_user_id uuid, p_practice_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.update_mistake_timestamps()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  -- Always set attempted_at to server time
  NEW.attempted_at = now();

  -- Increment rep_count on UPDATE (subsequent failure for same exercise)
  IF TG_OP = 'UPDATE' THEN
    NEW.rep_count = COALESCE(OLD.rep_count, 0) + 1;
  END IF;

  RETURN NEW;
END;
$function$
;


