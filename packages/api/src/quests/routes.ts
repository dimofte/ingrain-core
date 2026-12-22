import { and, desc, eq, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { lessons, quests, userQuests } from '../../db/schema/index.js';
import {
  addQuest,
  archiveQuest,
  logQuestRep,
  pauseQuest,
  perUser,
  type QuestAction,
  repeatQuest,
  undoLastRep,
  unarchiveQuest,
} from './service.js';

// guid (not uuid): accepts any 8-4-4-4-12 hex id, including hand-written seed ids.
const params = z.object({ questId: z.guid() });
const listQuery = z.object({ status: z.literal('active').optional() });
/** Optional: older clients send none. A UUID when present. */
const actionHeaders = z.object({ 'idempotency-key': z.uuid().optional() });

const ACTIONS: Record<string, QuestAction> = {
  add: addQuest,
  pause: pauseQuest,
  archive: archiveQuest,
  unarchive: unarchiveQuest,
  repeat: repeatQuest,
  'log-rep': logQuestRep,
  'undo-rep': undoLastRep,
};

/** Authenticated: register through `registerV1`. Every query is scoped to `request.user`. */
export async function questRoutes(app: FastifyInstance): Promise<void> {
  const { db } = app;

  // Only published quests are listed (parity with the old RLS on `quests`). A quest whose
  // lesson is gone keeps `lesson: null`.
  app.get('/v1/me/quests', async (request) => {
    const { status } = listQuery.parse(request.query);
    const active = status === 'active';
    const rows = await db
      .select({
        quest_id: userQuests.questId,
        status: userQuests.status,
        progress_reps: userQuests.progressReps,
        times_completed: userQuests.timesCompleted,
        unlocked_at: userQuests.unlockedAt,
        current_added_at: userQuests.currentAddedAt,
        completed_at: userQuests.completedAt,
        quest: {
          lesson_id: quests.lessonId,
          title: quests.title,
          description: quests.description,
          guidance: quests.guidance,
          tips: quests.tips,
          quest_type: quests.questType,
          target_reps: quests.targetReps,
          display_order: quests.displayOrder,
        },
        // lessons.id (not name) tells a missing lesson apart; Drizzle does not null nested objects.
        joined_lesson_id: lessons.id,
        lesson_name: lessons.name,
      })
      .from(userQuests)
      .innerJoin(quests, and(eq(quests.id, userQuests.questId), eq(quests.isPublished, true)))
      .leftJoin(lessons, eq(lessons.id, quests.lessonId))
      .where(
        and(
          eq(userQuests.userId, request.user.id),
          active ? eq(userQuests.status, 'active') : undefined
        )
      )
      // desc NULLS FIRST is PostgREST's (and Postgres') default for desc; quest_id breaks ties.
      .orderBy(
        sql`${active ? userQuests.currentAddedAt : userQuests.unlockedAt} desc nulls first`,
        desc(userQuests.questId)
      );
    return rows.map(({ joined_lesson_id, lesson_name, quest, ...row }) => ({
      ...row,
      quest: { ...quest, lesson: joined_lesson_id === null ? null : { name: lesson_name } },
    }));
  });

  for (const [action, run] of Object.entries(ACTIONS)) {
    app.post(`/v1/me/quests/:questId/${action}`, async (request, reply) => {
      const { questId } = params.parse(request.params);
      const requestKey = actionHeaders.parse(request.headers)['idempotency-key'] ?? null;
      const userId = request.user.id;
      await perUser(db, userId, requestKey, (tx) => run(tx, userId, questId));
      return reply.status(204).send();
    });
  }
}
