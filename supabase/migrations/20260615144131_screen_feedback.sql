
  create table "public"."screen_feedback" (
    "id" uuid not null default gen_random_uuid(),
    "user_id" uuid not null,
    "screen_id" uuid not null,
    "lesson_id" uuid not null,
    "course_id" uuid not null,
    "screen_order" integer not null,
    "category" text not null,
    "comment" text,
    "created_at" timestamp with time zone not null default now()
      );


alter table "public"."screen_feedback" enable row level security;

alter table "public"."users" add column "can_report" boolean not null default true;

CREATE INDEX idx_screen_feedback_created_at ON public.screen_feedback USING btree (created_at DESC);

CREATE INDEX idx_screen_feedback_lesson_id ON public.screen_feedback USING btree (lesson_id);

CREATE INDEX idx_screen_feedback_screen_id ON public.screen_feedback USING btree (screen_id);

CREATE INDEX idx_screen_feedback_user_id ON public.screen_feedback USING btree (user_id);

CREATE UNIQUE INDEX screen_feedback_pkey ON public.screen_feedback USING btree (id);

alter table "public"."screen_feedback" add constraint "screen_feedback_pkey" PRIMARY KEY using index "screen_feedback_pkey";

alter table "public"."screen_feedback" add constraint "screen_feedback_lesson_id_fkey" FOREIGN KEY (lesson_id) REFERENCES public.lessons(id) ON DELETE CASCADE not valid;

alter table "public"."screen_feedback" validate constraint "screen_feedback_lesson_id_fkey";

alter table "public"."screen_feedback" add constraint "screen_feedback_screen_id_fkey" FOREIGN KEY (screen_id) REFERENCES public.screens(id) ON DELETE CASCADE not valid;

alter table "public"."screen_feedback" validate constraint "screen_feedback_screen_id_fkey";

alter table "public"."screen_feedback" add constraint "screen_feedback_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE not valid;

alter table "public"."screen_feedback" validate constraint "screen_feedback_user_id_fkey";

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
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
$function$
;

grant delete on table "public"."screen_feedback" to "anon";

grant insert on table "public"."screen_feedback" to "anon";

grant references on table "public"."screen_feedback" to "anon";

grant select on table "public"."screen_feedback" to "anon";

grant trigger on table "public"."screen_feedback" to "anon";

grant truncate on table "public"."screen_feedback" to "anon";

grant update on table "public"."screen_feedback" to "anon";

grant delete on table "public"."screen_feedback" to "authenticated";

grant insert on table "public"."screen_feedback" to "authenticated";

grant references on table "public"."screen_feedback" to "authenticated";

grant select on table "public"."screen_feedback" to "authenticated";

grant trigger on table "public"."screen_feedback" to "authenticated";

grant truncate on table "public"."screen_feedback" to "authenticated";

grant update on table "public"."screen_feedback" to "authenticated";

grant delete on table "public"."screen_feedback" to "service_role";

grant insert on table "public"."screen_feedback" to "service_role";

grant references on table "public"."screen_feedback" to "service_role";

grant select on table "public"."screen_feedback" to "service_role";

grant trigger on table "public"."screen_feedback" to "service_role";

grant truncate on table "public"."screen_feedback" to "service_role";

grant update on table "public"."screen_feedback" to "service_role";


  create policy "Users insert own screen feedback"
  on "public"."screen_feedback"
  as permissive
  for insert
  to public
with check ((( SELECT auth.uid() AS uid) = user_id));



