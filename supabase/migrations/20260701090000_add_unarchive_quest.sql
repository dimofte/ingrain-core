-- Additive: unarchive_quest RPC (archived -> available). Hand-written to avoid a
-- full db reset (preserves local test data); mirrors schemas/functions.sql.
-- A completed cycle resets on unarchive; a partial quest keeps its progress.
CREATE OR REPLACE FUNCTION public.unarchive_quest(p_user_id UUID, p_quest_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.user_quests uq SET
    status = 'available',
    progress_reps = CASE WHEN uq.completed_at IS NOT NULL THEN 0 ELSE uq.progress_reps END,
    completed_at  = CASE WHEN uq.completed_at IS NOT NULL THEN NULL ELSE uq.completed_at END
  WHERE uq.user_id = p_user_id AND uq.quest_id = p_quest_id AND uq.status = 'archived';
  IF NOT FOUND THEN RAISE EXCEPTION 'quest not archived'; END IF;
  INSERT INTO public.user_activities (user_id, activity_type, reference_id)
  VALUES (p_user_id, 'quest_unarchived', p_quest_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

REVOKE EXECUTE ON FUNCTION public.unarchive_quest(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.unarchive_quest(UUID, UUID) TO authenticated;
