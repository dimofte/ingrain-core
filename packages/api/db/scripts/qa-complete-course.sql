-- QA: push one user's course progress to 100%.
--
-- Usage: run the whole file. For another user or course, change `params`
-- (`psql -f`; see docs/qa/qa-setup.md for the local connection string). Safe to re-run.
--
-- Related:
--   packages/api/db/scripts/qa-reset-progress.sql  -- the inverse
--   docs/qa/qa-setup.md                        -- the runbook
--
-- To grant a tester the in-app QA affordances (skip-lesson):
--   update public.users set qa_mode = true where id = '…';

begin;

with params as (
  select
    '00000000-0000-4000-8000-000000000001'::uuid as user_id, -- the local profile
    '92bac5fc-a126-52cb-bdc3-5a71b8b1205d'::uuid as course_id -- Houseplant Basics
),
target as (
  select u.id as user_id, p.course_id
  from params p
  join public.users u on u.id = p.user_id
),
course_lessons as (
  select t.user_id, t.course_id, l.id as lesson_id,
         s.section_order, tp."order" as topic_order, l."order" as lesson_order
  from target t
  join public.sections s on s.course_id = t.course_id
  join public.topics tp on tp.section_id = s.id
  join public.lessons l on l.topic_id = tp.id
),
-- 1. Backfill lesson progress. The API does the following on a lesson's FIRST
--    completion (packages/api/src/progress/service.ts), and so does this script (there is no
--    database trigger): unlock every published quest linked to the lesson and log a
--    `lesson_completed` activity. Only rows that flip false -> true are returned, so
--    re-running is idempotent.
completed as (
  insert into public.user_lesson_progress (user_id, lesson_id, is_completed, completed_at)
  select user_id, lesson_id, true, now() from course_lessons
  on conflict (user_id, lesson_id) do update
    set is_completed = true,
        completed_at = now()
    where user_lesson_progress.is_completed = false
  returning user_id, lesson_id
),
unlocked as (
  insert into public.user_quests (user_id, quest_id, status, unlocked_at)
  select c.user_id, q.id, 'available', now()
  from completed c
  join public.quests q on q.lesson_id = c.lesson_id and q.is_published
  on conflict do nothing
  returning 1
),
logged as (
  insert into public.user_activities (user_id, activity_type, reference_id)
  select user_id, 'lesson_completed', lesson_id from completed
  returning 1
),
last_lesson as (
  select user_id, course_id, lesson_id
  from course_lessons
  order by section_order desc, topic_order desc, lesson_order desc
  limit 1
)
-- 2. Mark the course complete. This is what the UI actually reads:
--    completed_at drives both the 100% dashboard figure and the
--    "everything is complete" status computation.
insert into public.user_course_progress (
  user_id, course_id, current_lesson_id, current_topic_id, current_section_id, completed_at
)
select ll.user_id, ll.course_id, ll.lesson_id, l.topic_id, tp.section_id, now()
from last_lesson ll
join public.lessons l on l.id = ll.lesson_id
join public.topics tp on tp.id = l.topic_id
on conflict (user_id, course_id) do update
  set current_lesson_id  = excluded.current_lesson_id,
      current_topic_id   = excluded.current_topic_id,
      current_section_id = excluded.current_section_id,
      completed_at       = coalesce(user_course_progress.completed_at, excluded.completed_at);

commit;
