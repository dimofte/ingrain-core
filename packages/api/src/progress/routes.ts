import { and, asc, eq, gte, lt } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { userCourseProgress, userLessonProgress, userStreaks } from '../../db/schema/index.js';
import { columns } from '../db/columns.js';
import { completeLesson, upsertCurrentTopic } from './service.js';

// guid (not uuid): accepts any 8-4-4-4-12 hex id, including hand-written seed ids.
const id = z.guid();
const instant = z.iso.datetime({ offset: true });

const courseProgressQuery = z.object({ courseId: id.optional() });
const currentTopicBody = z.object({ courseId: id, topicId: id, sectionId: id });
const lessonProgressQuery = z.object({ completed: z.literal('true'), from: instant, to: instant });
const completeParams = z.object({ lessonId: id });
const completeBody = z.object({
  localDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'localDate must be YYYY-MM-DD')
    .pipe(z.iso.date()),
});

/** Authenticated: register through `registerV1`. Every query is scoped to `request.user`. */
export async function progressRoutes(app: FastifyInstance): Promise<void> {
  const { db } = app;

  app.get('/v1/me/course-progress', async (request) => {
    const { courseId } = courseProgressQuery.parse(request.query);
    return db
      .select(columns(userCourseProgress))
      .from(userCourseProgress)
      .where(
        and(
          eq(userCourseProgress.userId, request.user.id),
          courseId ? eq(userCourseProgress.courseId, courseId) : undefined
        )
      )
      .orderBy(asc(userCourseProgress.courseId));
  });

  app.put('/v1/me/course-progress/current-topic', async (request, reply) => {
    const body = currentTopicBody.parse(request.body);
    await upsertCurrentTopic(db, request.user.id, body);
    return reply.status(204).send();
  });

  // `from`/`to` bound the client's local day as UTC instants: [from, to).
  app.get('/v1/me/lesson-progress', async (request) => {
    const { from, to } = lessonProgressQuery.parse(request.query);
    return db
      .select({
        lesson_id: userLessonProgress.lessonId,
        completed_at: userLessonProgress.completedAt,
      })
      .from(userLessonProgress)
      .where(
        and(
          eq(userLessonProgress.userId, request.user.id),
          eq(userLessonProgress.isCompleted, true),
          gte(userLessonProgress.completedAt, new Date(from)),
          lt(userLessonProgress.completedAt, new Date(to))
        )
      )
      .orderBy(asc(userLessonProgress.completedAt));
  });

  app.get('/v1/me/streak', async (request) =>
    db.select(columns(userStreaks)).from(userStreaks).where(eq(userStreaks.userId, request.user.id))
  );

  app.post('/v1/me/lessons/:lessonId/complete', async (request, reply) => {
    const { lessonId } = completeParams.parse(request.params);
    const { localDate } = completeBody.parse(request.body);
    await completeLesson(db, request.user.id, lessonId, localDate);
    return reply.status(204).send();
  });
}
