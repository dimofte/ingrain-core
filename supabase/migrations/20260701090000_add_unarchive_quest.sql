-- Additive: unarchive_quest RPC (archived -> available). Hand-written to avoid a
-- full db reset (preserves local test data); mirrors schemas/functions.sql.
CREATE OR REPLACE FUNCTION public.unarchive_quest(p_user_id UUID, p_quest_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.user_quests SET status = 'available'
  WHERE user_id = p_user_id AND quest_id = p_quest_id AND status = 'archived';
  IF NOT FOUND THEN RAISE EXCEPTION 'quest not archived'; END IF;
  INSERT INTO public.user_activities (user_id, activity_type, reference_id)
  VALUES (p_user_id, 'quest_unarchived', p_quest_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

REVOKE EXECUTE ON FUNCTION public.unarchive_quest(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.unarchive_quest(UUID, UUID) TO authenticated;
