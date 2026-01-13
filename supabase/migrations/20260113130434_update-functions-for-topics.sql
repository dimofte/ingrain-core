set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.complete_lesson(p_user_id uuid, p_lesson_id uuid, p_local_date date)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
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

CREATE OR REPLACE FUNCTION public.get_next_lesson_id(p_lesson_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
AS $function$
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
$function$
;


