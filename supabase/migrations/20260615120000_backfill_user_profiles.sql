-- Backfill missing public.users / public.user_streaks rows and harden handle_new_user.
--
-- Root cause: auth users that signed up while the on_auth_user_created trigger was
-- not yet creating profile rows have no public.users row. Because user_lesson_progress
-- (and other write paths) FK-reference public.users(id), the first complete_lesson RPC
-- fails with a 23503 foreign-key violation ("Key (user_id)=... is not present in table
-- users") and the lesson can never be completed.
--
-- This migration is authored manually: it changes a function (CREATE OR REPLACE, kept in
-- sync with supabase/schemas/functions.sql) and performs a data backfill, which the
-- schema-diff workflow cannot generate.

-- 1. Make the new-user trigger idempotent so a pre-existing profile row never aborts signup.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_provider TEXT;
BEGIN
  v_provider := COALESCE(
    NULLIF(NEW.raw_app_meta_data->>'provider', ''),
    NULLIF(NEW.raw_app_meta_data->'providers'->>0, ''),
    'unknown'
  );

  INSERT INTO public.users (id, email, display_name, auth_provider, last_login_at)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'display_name',
    v_provider,
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_streaks (user_id) VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- 2. Backfill profile rows for any existing auth user that is missing one.
--    public.users must be populated before user_streaks (FK: user_streaks.user_id -> users.id).
INSERT INTO public.users (id, email, display_name, auth_provider, last_login_at)
SELECT
  au.id,
  au.email,
  au.raw_user_meta_data->>'display_name',
  COALESCE(
    NULLIF(au.raw_app_meta_data->>'provider', ''),
    NULLIF(au.raw_app_meta_data->'providers'->>0, ''),
    'unknown'
  ),
  NOW()
FROM auth.users au
LEFT JOIN public.users pu ON pu.id = au.id
WHERE pu.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- 3. Backfill user_streaks for any user missing one.
INSERT INTO public.user_streaks (user_id)
SELECT au.id
FROM auth.users au
LEFT JOIN public.user_streaks us ON us.user_id = au.id
WHERE us.user_id IS NULL
ON CONFLICT (user_id) DO NOTHING;
