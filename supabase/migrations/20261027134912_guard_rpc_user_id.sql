set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.add_quest(p_user_id uuid, p_quest_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_status TEXT;
  v_active_count INT;
BEGIN
  -- IDOR guard: SECURITY DEFINER bypasses RLS, so the caller may only act on themselves.
  IF p_user_id IS DISTINCT FROM (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  SELECT status INTO v_status
  FROM public.user_quests
  WHERE user_id = p_user_id AND quest_id = p_quest_id;

  IF v_status IS NULL THEN RAISE EXCEPTION 'quest not unlocked'; END IF;
  IF v_status = 'active' THEN RETURN; END IF; -- idempotent

  SELECT count(*) INTO v_active_count
  FROM public.user_quests WHERE user_id = p_user_id AND status = 'active';
  IF v_active_count >= 5 THEN RAISE EXCEPTION 'active quest cap reached'; END IF;

  UPDATE public.user_quests uq SET
    status = 'active',
    current_added_at = NOW(),
    first_added_at = COALESCE(uq.first_added_at, NOW()),
    progress_reps = CASE WHEN uq.completed_at IS NOT NULL THEN 0 ELSE uq.progress_reps END,
    completed_at  = CASE WHEN uq.completed_at IS NOT NULL THEN NULL ELSE uq.completed_at END
  WHERE uq.user_id = p_user_id AND uq.quest_id = p_quest_id;

  INSERT INTO public.user_activities (user_id, activity_type, reference_id)
  VALUES (p_user_id, 'quest_added', p_quest_id);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.archive_quest(p_user_id uuid, p_quest_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  -- IDOR guard: SECURITY DEFINER bypasses RLS, so the caller may only act on themselves.
  IF p_user_id IS DISTINCT FROM (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  UPDATE public.user_quests SET status = 'archived'
  WHERE user_id = p_user_id AND quest_id = p_quest_id AND status <> 'archived';
  IF NOT FOUND THEN RAISE EXCEPTION 'quest not found or already archived'; END IF;
  INSERT INTO public.user_activities (user_id, activity_type, reference_id)
  VALUES (p_user_id, 'quest_archived', p_quest_id);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.complete_lesson(p_user_id uuid, p_lesson_id uuid, p_local_date date)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_course_id UUID;
  v_topic_id UUID;
  v_section_id UUID;
  v_next_lesson_id UUID;
  v_next_topic_id UUID;
  v_next_section_id UUID;
  v_is_course_complete BOOLEAN;
BEGIN
  -- IDOR guard: SECURITY DEFINER bypasses RLS, so the caller may only act on themselves.
  IF p_user_id IS DISTINCT FROM (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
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
$function$
;

CREATE OR REPLACE FUNCTION public.log_quest_rep(p_user_id uuid, p_quest_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE v_progress INT; v_target SMALLINT;
BEGIN
  -- IDOR guard: SECURITY DEFINER bypasses RLS, so the caller may only act on themselves.
  IF p_user_id IS DISTINCT FROM (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  SELECT uq.progress_reps, q.target_reps INTO v_progress, v_target
  FROM public.user_quests uq JOIN public.quests q ON q.id = uq.quest_id
  WHERE uq.user_id = p_user_id AND uq.quest_id = p_quest_id AND uq.status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'quest not active'; END IF;
  IF v_progress >= 18 THEN RAISE EXCEPTION 'rep cap reached'; END IF;

  UPDATE public.user_quests uq SET
    progress_reps   = uq.progress_reps + 1,
    total_reps      = uq.total_reps + 1,
    times_completed = CASE WHEN uq.progress_reps + 1 = v_target THEN uq.times_completed + 1 ELSE uq.times_completed END,
    completed_at    = CASE WHEN uq.progress_reps + 1 = v_target THEN NOW() ELSE uq.completed_at END
  WHERE uq.user_id = p_user_id AND uq.quest_id = p_quest_id;

  INSERT INTO public.user_activities (user_id, activity_type, reference_id)
  VALUES (p_user_id,
          CASE WHEN v_progress + 1 = v_target THEN 'quest_completed' ELSE 'quest_logged' END,
          p_quest_id);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.pause_quest(p_user_id uuid, p_quest_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE v_progress INT; v_target SMALLINT;
BEGIN
  -- IDOR guard: SECURITY DEFINER bypasses RLS, so the caller may only act on themselves.
  IF p_user_id IS DISTINCT FROM (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  SELECT uq.progress_reps, q.target_reps INTO v_progress, v_target
  FROM public.user_quests uq JOIN public.quests q ON q.id = uq.quest_id
  WHERE uq.user_id = p_user_id AND uq.quest_id = p_quest_id AND uq.status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'quest not active'; END IF;
  IF v_progress >= v_target THEN RAISE EXCEPTION 'cannot pause a completed quest'; END IF;

  UPDATE public.user_quests SET status = 'available'
  WHERE user_id = p_user_id AND quest_id = p_quest_id;
  INSERT INTO public.user_activities (user_id, activity_type, reference_id)
  VALUES (p_user_id, 'quest_paused', p_quest_id);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.repeat_quest(p_user_id uuid, p_quest_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE v_progress INT; v_target SMALLINT;
BEGIN
  -- IDOR guard: SECURITY DEFINER bypasses RLS, so the caller may only act on themselves.
  IF p_user_id IS DISTINCT FROM (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  SELECT uq.progress_reps, q.target_reps INTO v_progress, v_target
  FROM public.user_quests uq JOIN public.quests q ON q.id = uq.quest_id
  WHERE uq.user_id = p_user_id AND uq.quest_id = p_quest_id AND uq.status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'quest not active'; END IF;
  IF v_progress < v_target THEN RAISE EXCEPTION 'quest not complete'; END IF;

  UPDATE public.user_quests SET progress_reps = 0, completed_at = NULL
  WHERE user_id = p_user_id AND quest_id = p_quest_id;
  INSERT INTO public.user_activities (user_id, activity_type, reference_id)
  VALUES (p_user_id, 'quest_repeated', p_quest_id);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.unarchive_quest(p_user_id uuid, p_quest_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  -- IDOR guard: SECURITY DEFINER bypasses RLS, so the caller may only act on themselves.
  IF p_user_id IS DISTINCT FROM (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  UPDATE public.user_quests uq SET
    status = 'available',
    progress_reps = CASE WHEN uq.completed_at IS NOT NULL THEN 0 ELSE uq.progress_reps END,
    completed_at  = CASE WHEN uq.completed_at IS NOT NULL THEN NULL ELSE uq.completed_at END
  WHERE uq.user_id = p_user_id AND uq.quest_id = p_quest_id AND uq.status = 'archived';
  IF NOT FOUND THEN RAISE EXCEPTION 'quest not archived'; END IF;
  INSERT INTO public.user_activities (user_id, activity_type, reference_id)
  VALUES (p_user_id, 'quest_unarchived', p_quest_id);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.undo_last_rep(p_user_id uuid, p_quest_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE v_progress INT; v_target SMALLINT;
BEGIN
  -- IDOR guard: SECURITY DEFINER bypasses RLS, so the caller may only act on themselves.
  IF p_user_id IS DISTINCT FROM (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  SELECT uq.progress_reps, q.target_reps INTO v_progress, v_target
  FROM public.user_quests uq JOIN public.quests q ON q.id = uq.quest_id
  WHERE uq.user_id = p_user_id AND uq.quest_id = p_quest_id AND uq.status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'quest not active'; END IF;
  IF v_progress <= 0 THEN RETURN; END IF;

  UPDATE public.user_quests uq SET
    progress_reps   = GREATEST(uq.progress_reps - 1, 0),
    total_reps      = GREATEST(uq.total_reps - 1, 0),
    times_completed = CASE WHEN uq.progress_reps = v_target THEN GREATEST(uq.times_completed - 1, 0) ELSE uq.times_completed END,
    completed_at    = CASE WHEN uq.progress_reps = v_target THEN NULL ELSE uq.completed_at END
  WHERE uq.user_id = p_user_id AND uq.quest_id = p_quest_id;

  INSERT INTO public.user_activities (user_id, activity_type, reference_id)
  VALUES (p_user_id, 'quest_undo', p_quest_id);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.update_last_login(p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  -- IDOR guard: SECURITY DEFINER bypasses RLS, so the caller may only act on themselves.
  IF p_user_id IS DISTINCT FROM (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  UPDATE public.users
  SET last_login_at = NOW()
  WHERE id = p_user_id;
END;
$function$
;


