-- Add auth_provider column to users table
-- This stores which OAuth provider the user signed up with (google, apple, etc.)

ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS auth_provider TEXT;

-- Backfill existing users from auth.users metadata when possible.
-- Prefer provider values from `raw_app_meta_data` (present for OAuth sign-ins).
UPDATE public.users u
SET auth_provider = COALESCE(
  au.raw_app_meta_data->>'provider',
  au.raw_app_meta_data->'providers'->>0,
  'unknown'
)
FROM auth.users au
WHERE au.id = u.id
  AND (u.auth_provider IS NULL OR u.auth_provider IN ('', 'unknown', 'email'));

-- Ensure any remaining NULLs are set.
UPDATE public.users
SET auth_provider = 'unknown'
WHERE auth_provider IS NULL OR auth_provider = '';

-- Update the handle_new_user function to set auth_provider and last_login_at
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- The trigger already exists from the initial schema, so no need to recreate it
