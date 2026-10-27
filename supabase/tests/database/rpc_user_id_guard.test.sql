-- IDOR guard on SECURITY DEFINER RPCs that take a caller-supplied p_user_id.
-- These functions bypass RLS, so each must reject a p_user_id other than auth.uid().
-- Run: supabase test db
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;

SELECT plan(23);

-- Two users. The auth.users trigger creates their public.users rows.
INSERT INTO auth.users (id, email, aud, role)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'idor-a@test.local', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'idor-b@test.local', 'authenticated', 'authenticated');

-- Act as user A.
SET LOCAL role authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

-- 1-9: every guarded RPC refuses another user's id.
SELECT throws_ok(
  $$ SELECT public.update_last_login('22222222-2222-2222-2222-222222222222') $$,
  '42501', 'forbidden', 'update_last_login rejects another user');
SELECT throws_ok(
  $$ SELECT public.complete_lesson('22222222-2222-2222-2222-222222222222', gen_random_uuid(), CURRENT_DATE) $$,
  '42501', 'forbidden', 'complete_lesson rejects another user');
SELECT throws_ok(
  $$ SELECT public.add_quest('22222222-2222-2222-2222-222222222222', gen_random_uuid()) $$,
  '42501', 'forbidden', 'add_quest rejects another user');
SELECT throws_ok(
  $$ SELECT public.pause_quest('22222222-2222-2222-2222-222222222222', gen_random_uuid()) $$,
  '42501', 'forbidden', 'pause_quest rejects another user');
SELECT throws_ok(
  $$ SELECT public.archive_quest('22222222-2222-2222-2222-222222222222', gen_random_uuid()) $$,
  '42501', 'forbidden', 'archive_quest rejects another user');
SELECT throws_ok(
  $$ SELECT public.repeat_quest('22222222-2222-2222-2222-222222222222', gen_random_uuid()) $$,
  '42501', 'forbidden', 'repeat_quest rejects another user');
SELECT throws_ok(
  $$ SELECT public.log_quest_rep('22222222-2222-2222-2222-222222222222', gen_random_uuid()) $$,
  '42501', 'forbidden', 'log_quest_rep rejects another user');
SELECT throws_ok(
  $$ SELECT public.undo_last_rep('22222222-2222-2222-2222-222222222222', gen_random_uuid()) $$,
  '42501', 'forbidden', 'undo_last_rep rejects another user');
SELECT throws_ok(
  $$ SELECT public.unarchive_quest('22222222-2222-2222-2222-222222222222', gen_random_uuid()) $$,
  '42501', 'forbidden', 'unarchive_quest rejects another user');

-- 10-18: a NULL p_user_id is also refused (IS DISTINCT FROM, not <>).
SELECT throws_ok($$ SELECT public.update_last_login(NULL) $$, '42501', 'forbidden', 'update_last_login rejects NULL');
SELECT throws_ok($$ SELECT public.complete_lesson(NULL, gen_random_uuid(), CURRENT_DATE) $$, '42501', 'forbidden', 'complete_lesson rejects NULL');
SELECT throws_ok($$ SELECT public.add_quest(NULL, gen_random_uuid()) $$, '42501', 'forbidden', 'add_quest rejects NULL');
SELECT throws_ok($$ SELECT public.pause_quest(NULL, gen_random_uuid()) $$, '42501', 'forbidden', 'pause_quest rejects NULL');
SELECT throws_ok($$ SELECT public.archive_quest(NULL, gen_random_uuid()) $$, '42501', 'forbidden', 'archive_quest rejects NULL');
SELECT throws_ok($$ SELECT public.repeat_quest(NULL, gen_random_uuid()) $$, '42501', 'forbidden', 'repeat_quest rejects NULL');
SELECT throws_ok($$ SELECT public.log_quest_rep(NULL, gen_random_uuid()) $$, '42501', 'forbidden', 'log_quest_rep rejects NULL');
SELECT throws_ok($$ SELECT public.undo_last_rep(NULL, gen_random_uuid()) $$, '42501', 'forbidden', 'undo_last_rep rejects NULL');
SELECT throws_ok($$ SELECT public.unarchive_quest(NULL, gen_random_uuid()) $$, '42501', 'forbidden', 'unarchive_quest rejects NULL');

-- 19-20: the caller's own id passes the guard (and reaches the function's own logic).
SELECT lives_ok(
  $$ SELECT public.update_last_login('11111111-1111-1111-1111-111111111111') $$,
  'update_last_login accepts the caller');
SELECT throws_ok(
  $$ SELECT public.add_quest('11111111-1111-1111-1111-111111111111', gen_random_uuid()) $$,
  'P0001', 'quest not unlocked', 'add_quest passes the guard for the caller');

-- 21: the rejected call did not touch user B.
RESET role;
SELECT is(
  (SELECT count(*) FROM public.user_activities WHERE user_id = '22222222-2222-2222-2222-222222222222'),
  0::bigint, 'no activity written for user B');

-- 22-23: anon still cannot execute; authenticated still can (grants kept by CREATE OR REPLACE).
SELECT ok(NOT has_function_privilege('anon', 'public.complete_lesson(uuid,uuid,date)', 'execute'),
  'anon cannot execute complete_lesson');
SELECT ok(has_function_privilege('authenticated', 'public.log_quest_rep(uuid,uuid)', 'execute'),
  'authenticated can execute log_quest_rep');

SELECT * FROM finish();
ROLLBACK;
