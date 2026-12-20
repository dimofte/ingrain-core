-- QA: wipe one user's learning progress back to a fresh account.
--
-- Usage: replace the email below, then run the whole file. Safe to re-run.
-- Leaves the account, its qa_mode flag, and user_streaks untouched.
--
-- Related:
--   server/db/scripts/qa-complete-course.sql  -- the inverse
--   docs/ops/qa-setup.md                         -- the runbook

begin;

with target as (
  select id as user_id from public.users where email = 'tester@example.com'
),
d1 as (delete from public.user_course_progress   where user_id in (select user_id from target) returning 1),
d2 as (delete from public.user_lesson_progress   where user_id in (select user_id from target) returning 1),
d3 as (delete from public.user_exercise_mistakes where user_id in (select user_id from target) returning 1),
d4 as (delete from public.user_quests            where user_id in (select user_id from target) returning 1),
d5 as (delete from public.user_activities        where user_id in (select user_id from target) returning 1)
select
  (select count(*) from d1) as course_progress_rows,
  (select count(*) from d2) as lesson_progress_rows,
  (select count(*) from d3) as mistake_rows,
  (select count(*) from d4) as quest_rows,
  (select count(*) from d5) as activity_rows;

commit;
