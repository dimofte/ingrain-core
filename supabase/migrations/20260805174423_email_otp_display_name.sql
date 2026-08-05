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
  -- display_name is CLIENT-SUPPLIED and unvalidated (signInWithOtp options.data), so it is
  -- length-capped rather than trusted.
  -- ON CONFLICT DO NOTHING keeps signup from ever failing if a profile row already
  -- exists (e.g. seeded users, or a re-fired trigger), which would otherwise abort
  -- auth user creation and leave the account unusable.
  INSERT INTO public.users (id, email, display_name, auth_provider, last_login_at)
  VALUES (
    NEW.id,
    NEW.email,
    LEFT(NULLIF(NEW.raw_user_meta_data->>'display_name', ''), 80),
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


-- MANUAL: `db diff` omits function grants. handle_new_user is invoked only by the trigger on
-- auth.users; triggers fire regardless of EXECUTE grants, so keep the default PUBLIC grant
-- revoked to stop this SECURITY DEFINER function being callable as an RPC (advisor 0028/0029).
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
