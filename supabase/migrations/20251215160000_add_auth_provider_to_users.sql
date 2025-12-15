-- Add auth_provider column to users table
-- This stores which OAuth provider the user signed up with (google, apple, etc.)

ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS auth_provider TEXT;

-- Backfill existing users with 'unknown' provider
-- (In production, you might want to inspect auth.identities to determine the actual provider)
UPDATE public.users
SET auth_provider = 'unknown'
WHERE auth_provider IS NULL;

-- Update the handle_new_user function to set auth_provider and last_login_at
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_provider TEXT;
BEGIN
  -- Extract the provider from raw_app_meta_data or raw_user_meta_data
  -- Supabase stores the provider in auth.identities table
  -- For simplicity, we'll try to get it from the first identity
  SELECT provider INTO v_provider
  FROM auth.identities
  WHERE user_id = NEW.id
  ORDER BY created_at ASC
  LIMIT 1;

  -- Insert user profile with auth_provider and last_login_at
  INSERT INTO public.users (id, email, display_name, auth_provider, last_login_at)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'display_name',
    COALESCE(v_provider, 'email'), -- default to 'email' if no provider found
    NOW()
  );

  -- Initialize user streaks
  INSERT INTO public.user_streaks (user_id) VALUES (NEW.id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- The trigger already exists from the initial schema, so no need to recreate it
