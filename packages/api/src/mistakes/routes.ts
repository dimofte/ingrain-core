import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  eligibleMistakes,
  markMistakeMastered,
  recordMistake,
  updateMistakeAttempt,
} from './service.js';

const params = z.object({ screenId: z.guid() });
// `selectedAnswer` is any JSON value but must be present.
const answer = z.unknown().refine((v) => v !== undefined, 'selectedAnswer is required');
const putBody = z.object({ lessonId: z.guid(), selectedAnswer: answer });
const patchBody = z.object({ selectedAnswer: answer });
const eligibleQuery = z.object({
  excludeLessonId: z.guid(),
  before: z.iso.datetime({ offset: true }),
  limit: z.coerce.number().int().min(1).max(20).default(2),
});

/** Authenticated: register through `registerV1`. Every query is scoped to `request.user`. */
export async function mistakeRoutes(app: FastifyInstance): Promise<void> {
  const { db } = app;

  app.get('/v1/me/mistakes/eligible', async (request, reply) => {
    const q = eligibleQuery.parse(request.query);
    const { rows, total } = await eligibleMistakes(
      db,
      request.user.id,
      q.excludeLessonId,
      new Date(q.before),
      q.limit
    );
    reply.header('X-Total-Count', String(total));
    return rows;
  });

  app.put('/v1/me/mistakes/:screenId', async (request, reply) => {
    const { screenId } = params.parse(request.params);
    const body = putBody.parse(request.body);
    await recordMistake(db, request.user.id, screenId, body.lessonId, body.selectedAnswer);
    return reply.status(204).send();
  });

  app.patch('/v1/me/mistakes/:screenId', async (request, reply) => {
    const { screenId } = params.parse(request.params);
    const body = patchBody.parse(request.body);
    await updateMistakeAttempt(db, request.user.id, screenId, body.selectedAnswer);
    return reply.status(204).send();
  });

  app.post('/v1/me/mistakes/:screenId/mastered', async (request, reply) => {
    const { screenId } = params.parse(request.params);
    await markMistakeMastered(db, request.user.id, screenId);
    return reply.status(204).send();
  });
}
