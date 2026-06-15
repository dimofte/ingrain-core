-- Restrict SECURITY DEFINER functions so the anon role cannot invoke them as RPCs
-- (security advisors 0028/0029). Added manually: migra does not diff GRANT/REVOKE changes.
-- Source of truth: supabase/schemas/functions.sql
--
-- Triggers fire regardless of EXECUTE grants, so handle_new_user (called only by the
-- on_auth_user_created trigger) loses all execute access. complete_lesson and
-- update_last_login keep the authenticated grant — the app calls them as the signed-in user.

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.update_last_login(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_last_login(UUID) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.complete_lesson(UUID, UUID, DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_lesson(UUID, UUID, DATE) TO authenticated;
