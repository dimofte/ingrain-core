-- Pin search_path on all public functions (security advisor: function_search_path_mutable).
-- Added manually: the diff tool (migra) does not detect changes to a function's SET clause.
-- All function bodies already schema-qualify their object references, so an empty search_path is safe.
alter function public.update_updated_at() set search_path = '';
alter function public.record_user_active_day(uuid, date) set search_path = '';
alter function public.handle_new_user() set search_path = '';
alter function public.update_last_login(uuid) set search_path = '';
alter function public.get_next_lesson_id(uuid) set search_path = '';
alter function public.complete_lesson(uuid, uuid, date) set search_path = '';
alter function public.on_lesson_completed() set search_path = '';
alter function public.mark_practice_completed(uuid, uuid, date) set search_path = '';
alter function public.complete_practice_session(uuid, uuid) set search_path = '';
alter function public.select_practice(uuid, uuid) set search_path = '';
alter function public.update_mistake_timestamps() set search_path = '';

drop policy "Users insert own activities" on "public"."user_activities";

drop policy "Users view own activities" on "public"."user_activities";

drop policy "Users update own course progress update" on "public"."user_course_progress";

drop policy "Users update own course progress" on "public"."user_course_progress";

drop policy "Users view own course progress" on "public"."user_course_progress";

drop policy "Users insert own mistakes" on "public"."user_exercise_mistakes";

drop policy "Users update own mistakes" on "public"."user_exercise_mistakes";

drop policy "Users view own mistakes" on "public"."user_exercise_mistakes";

drop policy "Users update own lesson progress update" on "public"."user_lesson_progress";

drop policy "Users update own lesson progress" on "public"."user_lesson_progress";

drop policy "Users view own lesson progress" on "public"."user_lesson_progress";

drop policy "Users insert own practice" on "public"."user_practice";

drop policy "Users update own practice" on "public"."user_practice";

drop policy "Users view own practice" on "public"."user_practice";

drop policy "Users insert own streaks" on "public"."user_streaks";

drop policy "Users update own streaks" on "public"."user_streaks";

drop policy "Users view own streaks" on "public"."user_streaks";

drop policy "Users can update own profile" on "public"."users";

drop policy "Users can view own profile" on "public"."users";

CREATE INDEX idx_sections_course_id ON public.sections USING btree (course_id);

CREATE INDEX idx_user_course_progress_course_id ON public.user_course_progress USING btree (course_id);

CREATE INDEX idx_user_course_progress_current_lesson_id ON public.user_course_progress USING btree (current_lesson_id);

CREATE INDEX idx_user_course_progress_current_section_id ON public.user_course_progress USING btree (current_section_id);

CREATE INDEX idx_user_course_progress_current_topic_id ON public.user_course_progress USING btree (current_topic_id);

CREATE INDEX idx_user_exercise_mistakes_lesson_id ON public.user_exercise_mistakes USING btree (lesson_id);

CREATE INDEX idx_user_exercise_mistakes_screen_id ON public.user_exercise_mistakes USING btree (screen_id);

CREATE INDEX idx_user_lesson_progress_lesson_id ON public.user_lesson_progress USING btree (lesson_id);

CREATE INDEX idx_user_practice_practice_id ON public.user_practice USING btree (practice_id);


  create policy "Users insert own activities"
  on "public"."user_activities"
  as permissive
  for insert
  to public
with check ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users view own activities"
  on "public"."user_activities"
  as permissive
  for select
  to public
using ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users update own course progress update"
  on "public"."user_course_progress"
  as permissive
  for update
  to public
using ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users update own course progress"
  on "public"."user_course_progress"
  as permissive
  for insert
  to public
with check ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users view own course progress"
  on "public"."user_course_progress"
  as permissive
  for select
  to public
using ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users insert own mistakes"
  on "public"."user_exercise_mistakes"
  as permissive
  for insert
  to public
with check ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users update own mistakes"
  on "public"."user_exercise_mistakes"
  as permissive
  for update
  to public
using ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users view own mistakes"
  on "public"."user_exercise_mistakes"
  as permissive
  for select
  to public
using ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users update own lesson progress update"
  on "public"."user_lesson_progress"
  as permissive
  for update
  to public
using ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users update own lesson progress"
  on "public"."user_lesson_progress"
  as permissive
  for insert
  to public
with check ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users view own lesson progress"
  on "public"."user_lesson_progress"
  as permissive
  for select
  to public
using ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users insert own practice"
  on "public"."user_practice"
  as permissive
  for insert
  to public
with check ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users update own practice"
  on "public"."user_practice"
  as permissive
  for update
  to public
using ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users view own practice"
  on "public"."user_practice"
  as permissive
  for select
  to public
using ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users insert own streaks"
  on "public"."user_streaks"
  as permissive
  for insert
  to public
with check ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users update own streaks"
  on "public"."user_streaks"
  as permissive
  for update
  to public
using ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users view own streaks"
  on "public"."user_streaks"
  as permissive
  for select
  to public
using ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users can update own profile"
  on "public"."users"
  as permissive
  for update
  to public
using ((( SELECT auth.uid() AS uid) = id));



  create policy "Users can view own profile"
  on "public"."users"
  as permissive
  for select
  to public
using ((( SELECT auth.uid() AS uid) = id));



