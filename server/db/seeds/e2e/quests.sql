-- E2E-only quest fixture, linked to the first lesson in course order. Fixed UUIDs, so
-- re-seeding is idempotent and the specs can find the quests by id. Runs after the content
-- seeds and after the local profile exists.
BEGIN;

INSERT INTO public.quests
  (id, lesson_id, title, description, guidance, tips, quest_type, target_reps, display_order, is_published)
SELECT q.id::uuid, l.id, q.title, q.description, q.guidance, q.tips, q.quest_type, q.target_reps, q.display_order, TRUE
FROM (
  SELECT l.id
  FROM public.lessons l
  JOIN public.topics t ON t.id = l.topic_id
  JOIN public.sections s ON s.id = t.section_id
  ORDER BY s.section_order, t."order", l."order"
  LIMIT 1
) l
CROSS JOIN (VALUES
  ('11111111-1111-4111-8111-111111111111', 'Turn a plant towards the light',
   'Give one plant a quarter turn, so that all sides get light.', 'Pick the same direction each time.',
   ARRAY['Do it when you water, and you will not forget.', 'A mark on the pot shows where you started.'],
   'countable', 3, 0),
  ('22222222-2222-4222-8222-222222222222', 'Dust the leaves of one plant',
   'Wipe the leaves with a damp cloth. Dust takes away light.', NULL,
   ARRAY['Hold the leaf from below while you wipe.'], 'one_time', 1, 1)
) AS q(id, title, description, guidance, tips, quest_type, target_reps, display_order)
ON CONFLICT (id) DO UPDATE SET
  lesson_id = EXCLUDED.lesson_id, title = EXCLUDED.title, description = EXCLUDED.description,
  guidance = EXCLUDED.guidance, tips = EXCLUDED.tips, quest_type = EXCLUDED.quest_type,
  target_reps = EXCLUDED.target_reps, display_order = EXCLUDED.display_order,
  is_published = EXCLUDED.is_published;

INSERT INTO public.user_quests (user_id, quest_id, status, unlocked_at)
VALUES
  ('00000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'available', NOW()),
  ('00000000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'available', NOW())
ON CONFLICT (user_id, quest_id) DO NOTHING;

COMMIT;
