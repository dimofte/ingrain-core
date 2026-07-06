drop policy "Public content is viewable" on "public"."lesson_practice";

drop policy "Public content is viewable" on "public"."practice_options";

drop policy "Users insert own practice" on "public"."user_practice";

drop policy "Users update own practice" on "public"."user_practice";

drop policy "Users view own practice" on "public"."user_practice";

revoke delete on table "public"."lesson_practice" from "anon";

revoke insert on table "public"."lesson_practice" from "anon";

revoke references on table "public"."lesson_practice" from "anon";

revoke select on table "public"."lesson_practice" from "anon";

revoke trigger on table "public"."lesson_practice" from "anon";

revoke truncate on table "public"."lesson_practice" from "anon";

revoke update on table "public"."lesson_practice" from "anon";

revoke delete on table "public"."lesson_practice" from "authenticated";

revoke insert on table "public"."lesson_practice" from "authenticated";

revoke references on table "public"."lesson_practice" from "authenticated";

revoke select on table "public"."lesson_practice" from "authenticated";

revoke trigger on table "public"."lesson_practice" from "authenticated";

revoke truncate on table "public"."lesson_practice" from "authenticated";

revoke update on table "public"."lesson_practice" from "authenticated";

revoke delete on table "public"."lesson_practice" from "service_role";

revoke insert on table "public"."lesson_practice" from "service_role";

revoke references on table "public"."lesson_practice" from "service_role";

revoke select on table "public"."lesson_practice" from "service_role";

revoke trigger on table "public"."lesson_practice" from "service_role";

revoke truncate on table "public"."lesson_practice" from "service_role";

revoke update on table "public"."lesson_practice" from "service_role";

revoke delete on table "public"."practice_options" from "anon";

revoke insert on table "public"."practice_options" from "anon";

revoke references on table "public"."practice_options" from "anon";

revoke select on table "public"."practice_options" from "anon";

revoke trigger on table "public"."practice_options" from "anon";

revoke truncate on table "public"."practice_options" from "anon";

revoke update on table "public"."practice_options" from "anon";

revoke delete on table "public"."practice_options" from "authenticated";

revoke insert on table "public"."practice_options" from "authenticated";

revoke references on table "public"."practice_options" from "authenticated";

revoke select on table "public"."practice_options" from "authenticated";

revoke trigger on table "public"."practice_options" from "authenticated";

revoke truncate on table "public"."practice_options" from "authenticated";

revoke update on table "public"."practice_options" from "authenticated";

revoke delete on table "public"."practice_options" from "service_role";

revoke insert on table "public"."practice_options" from "service_role";

revoke references on table "public"."practice_options" from "service_role";

revoke select on table "public"."practice_options" from "service_role";

revoke trigger on table "public"."practice_options" from "service_role";

revoke truncate on table "public"."practice_options" from "service_role";

revoke update on table "public"."practice_options" from "service_role";

revoke delete on table "public"."user_practice" from "anon";

revoke insert on table "public"."user_practice" from "anon";

revoke references on table "public"."user_practice" from "anon";

revoke select on table "public"."user_practice" from "anon";

revoke trigger on table "public"."user_practice" from "anon";

revoke truncate on table "public"."user_practice" from "anon";

revoke update on table "public"."user_practice" from "anon";

revoke delete on table "public"."user_practice" from "authenticated";

revoke insert on table "public"."user_practice" from "authenticated";

revoke references on table "public"."user_practice" from "authenticated";

revoke select on table "public"."user_practice" from "authenticated";

revoke trigger on table "public"."user_practice" from "authenticated";

revoke truncate on table "public"."user_practice" from "authenticated";

revoke update on table "public"."user_practice" from "authenticated";

revoke delete on table "public"."user_practice" from "service_role";

revoke insert on table "public"."user_practice" from "service_role";

revoke references on table "public"."user_practice" from "service_role";

revoke select on table "public"."user_practice" from "service_role";

revoke trigger on table "public"."user_practice" from "service_role";

revoke truncate on table "public"."user_practice" from "service_role";

revoke update on table "public"."user_practice" from "service_role";

alter table "public"."lesson_practice" drop constraint "lesson_practice_lesson_id_fkey";

alter table "public"."lesson_practice" drop constraint "lesson_practice_practice_id_fkey";

alter table "public"."user_practice" drop constraint "user_practice_practice_id_fkey";

alter table "public"."user_practice" drop constraint "user_practice_user_id_fkey";

drop function if exists "public"."complete_practice_session"(p_user_id uuid, p_practice_id uuid);

drop function if exists "public"."mark_practice_completed"(p_user_id uuid, p_practice_id uuid, p_local_date date);

drop function if exists "public"."select_practice"(p_user_id uuid, p_practice_id uuid);

alter table "public"."lesson_practice" drop constraint "lesson_practice_pkey";

alter table "public"."practice_options" drop constraint "practice_options_pkey";

alter table "public"."user_practice" drop constraint "user_practice_pkey";

drop index if exists "public"."idx_lesson_practice_lesson";

drop index if exists "public"."idx_lesson_practice_practice";

drop index if exists "public"."idx_user_practice_active";

drop index if exists "public"."idx_user_practice_practice_id";

drop index if exists "public"."idx_user_practice_suggestions";

drop index if exists "public"."lesson_practice_pkey";

drop index if exists "public"."practice_options_pkey";

drop index if exists "public"."user_practice_pkey";

drop table "public"."lesson_practice";

drop table "public"."practice_options";

drop table "public"."user_practice";


  create table "public"."quests" (
    "id" uuid not null default gen_random_uuid(),
    "lesson_id" uuid,
    "title" text not null,
    "description" text,
    "guidance" text,
    "tips" text[],
    "quest_type" text not null,
    "target_reps" smallint not null default 1,
    "display_order" smallint default 0,
    "is_published" boolean default false,
    "created_at" timestamp with time zone default now()
      );


alter table "public"."quests" enable row level security;


  create table "public"."user_quests" (
    "user_id" uuid not null,
    "quest_id" uuid not null,
    "status" text not null default 'available'::text,
    "progress_reps" integer default 0,
    "times_completed" integer default 0,
    "total_reps" integer default 0,
    "unlocked_at" timestamp with time zone,
    "first_added_at" timestamp with time zone,
    "current_added_at" timestamp with time zone,
    "completed_at" timestamp with time zone
      );


alter table "public"."user_quests" enable row level security;

CREATE INDEX idx_quests_lesson_id ON public.quests USING btree (lesson_id);

CREATE INDEX idx_user_quests_active ON public.user_quests USING btree (user_id) WHERE (status = 'active'::text);

CREATE INDEX idx_user_quests_quest_id ON public.user_quests USING btree (quest_id);

CREATE UNIQUE INDEX quests_pkey ON public.quests USING btree (id);

CREATE UNIQUE INDEX user_quests_pkey ON public.user_quests USING btree (user_id, quest_id);

alter table "public"."quests" add constraint "quests_pkey" PRIMARY KEY using index "quests_pkey";

alter table "public"."user_quests" add constraint "user_quests_pkey" PRIMARY KEY using index "user_quests_pkey";

alter table "public"."quests" add constraint "quests_lesson_id_fkey" FOREIGN KEY (lesson_id) REFERENCES public.lessons(id) ON DELETE CASCADE not valid;

alter table "public"."quests" validate constraint "quests_lesson_id_fkey";

alter table "public"."quests" add constraint "quests_quest_type_check" CHECK ((quest_type = ANY (ARRAY['one_time'::text, 'countable'::text]))) not valid;

alter table "public"."quests" validate constraint "quests_quest_type_check";

alter table "public"."quests" add constraint "quests_target_reps_check" CHECK (((target_reps >= 1) AND (target_reps <= 18))) not valid;

alter table "public"."quests" validate constraint "quests_target_reps_check";

alter table "public"."user_quests" add constraint "user_quests_quest_id_fkey" FOREIGN KEY (quest_id) REFERENCES public.quests(id) ON DELETE CASCADE not valid;

alter table "public"."user_quests" validate constraint "user_quests_quest_id_fkey";

alter table "public"."user_quests" add constraint "user_quests_status_check" CHECK ((status = ANY (ARRAY['available'::text, 'active'::text, 'archived'::text]))) not valid;

alter table "public"."user_quests" validate constraint "user_quests_status_check";

alter table "public"."user_quests" add constraint "user_quests_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE not valid;

alter table "public"."user_quests" validate constraint "user_quests_user_id_fkey";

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
  UPDATE public.user_quests SET status = 'archived'
  WHERE user_id = p_user_id AND quest_id = p_quest_id AND status <> 'archived';
  IF NOT FOUND THEN RAISE EXCEPTION 'quest not found or already archived'; END IF;
  INSERT INTO public.user_activities (user_id, activity_type, reference_id)
  VALUES (p_user_id, 'quest_archived', p_quest_id);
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

CREATE OR REPLACE FUNCTION public.undo_last_rep(p_user_id uuid, p_quest_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE v_progress INT; v_target SMALLINT;
BEGIN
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

CREATE OR REPLACE FUNCTION public.on_lesson_completed()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
  -- Only fire on FIRST completion (when switching from false to true)
  IF (TG_OP = 'INSERT' AND NEW.is_completed = TRUE) OR
     (TG_OP = 'UPDATE' AND OLD.is_completed = FALSE AND NEW.is_completed = TRUE) THEN

    -- Unlock published quests linked to the just-completed lesson
    INSERT INTO public.user_quests (user_id, quest_id, status, unlocked_at)
    SELECT NEW.user_id, q.id, 'available', NOW()
    FROM public.quests q
    WHERE q.lesson_id = NEW.lesson_id AND q.is_published = TRUE
    ON CONFLICT (user_id, quest_id) DO NOTHING;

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

grant delete on table "public"."quests" to "anon";

grant insert on table "public"."quests" to "anon";

grant references on table "public"."quests" to "anon";

grant select on table "public"."quests" to "anon";

grant trigger on table "public"."quests" to "anon";

grant truncate on table "public"."quests" to "anon";

grant update on table "public"."quests" to "anon";

grant delete on table "public"."quests" to "authenticated";

grant insert on table "public"."quests" to "authenticated";

grant references on table "public"."quests" to "authenticated";

grant select on table "public"."quests" to "authenticated";

grant trigger on table "public"."quests" to "authenticated";

grant truncate on table "public"."quests" to "authenticated";

grant update on table "public"."quests" to "authenticated";

grant delete on table "public"."quests" to "service_role";

grant insert on table "public"."quests" to "service_role";

grant references on table "public"."quests" to "service_role";

grant select on table "public"."quests" to "service_role";

grant trigger on table "public"."quests" to "service_role";

grant truncate on table "public"."quests" to "service_role";

grant update on table "public"."quests" to "service_role";

grant delete on table "public"."user_quests" to "anon";

grant insert on table "public"."user_quests" to "anon";

grant references on table "public"."user_quests" to "anon";

grant select on table "public"."user_quests" to "anon";

grant trigger on table "public"."user_quests" to "anon";

grant truncate on table "public"."user_quests" to "anon";

grant update on table "public"."user_quests" to "anon";

grant delete on table "public"."user_quests" to "authenticated";

grant insert on table "public"."user_quests" to "authenticated";

grant references on table "public"."user_quests" to "authenticated";

grant select on table "public"."user_quests" to "authenticated";

grant trigger on table "public"."user_quests" to "authenticated";

grant truncate on table "public"."user_quests" to "authenticated";

grant update on table "public"."user_quests" to "authenticated";

grant delete on table "public"."user_quests" to "service_role";

grant insert on table "public"."user_quests" to "service_role";

grant references on table "public"."user_quests" to "service_role";

grant select on table "public"."user_quests" to "service_role";

grant trigger on table "public"."user_quests" to "service_role";

grant truncate on table "public"."user_quests" to "service_role";

grant update on table "public"."user_quests" to "service_role";


  create policy "Published quests are viewable"
  on "public"."quests"
  as permissive
  for select
  to public
using ((is_published = true));



  create policy "Users insert own quests"
  on "public"."user_quests"
  as permissive
  for insert
  to public
with check ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users update own quests"
  on "public"."user_quests"
  as permissive
  for update
  to public
using ((( SELECT auth.uid() AS uid) = user_id));



  create policy "Users view own quests"
  on "public"."user_quests"
  as permissive
  for select
  to public
using ((( SELECT auth.uid() AS uid) = user_id));

-- MANUAL: function EXECUTE grants are not captured by `db diff`. These SECURITY
-- DEFINER RPCs bypass RLS, so these grants are the only access gate — keep them.
revoke execute on function public.add_quest(uuid, uuid) from public, anon;
grant execute on function public.add_quest(uuid, uuid) to authenticated;
revoke execute on function public.pause_quest(uuid, uuid) from public, anon;
grant execute on function public.pause_quest(uuid, uuid) to authenticated;
revoke execute on function public.archive_quest(uuid, uuid) from public, anon;
grant execute on function public.archive_quest(uuid, uuid) to authenticated;
revoke execute on function public.repeat_quest(uuid, uuid) from public, anon;
grant execute on function public.repeat_quest(uuid, uuid) to authenticated;
revoke execute on function public.log_quest_rep(uuid, uuid) from public, anon;
grant execute on function public.log_quest_rep(uuid, uuid) to authenticated;
revoke execute on function public.undo_last_rep(uuid, uuid) from public, anon;
grant execute on function public.undo_last_rep(uuid, uuid) to authenticated;



