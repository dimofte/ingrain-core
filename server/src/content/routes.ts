import { and, asc, count, eq, getTableColumns, inArray } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { lessons, quests, screens, sections, topics } from '../../db/schema/index.js';

const MAX_IDS = 200;

// guid (not uuid): accepts any 8-4-4-4-12 hex id, including hand-written seed ids.
const id = z.guid();
const csv = z
  .string()
  .transform((s) => (s === '' ? [] : s.split(',')))
  .pipe(z.array(id).max(MAX_IDS));

const sectionsQuery = z.object({ courseId: id });
const topicsQuery = z.object({
  sectionId: id.optional(),
  sectionIds: csv.optional(),
  id: id.optional(),
});
const lessonsQuery = z.object({
  topicId: id.optional(),
  topicIds: csv.optional(),
  id: id.optional(),
});
const lessonQuery = z.object({ lessonId: id });

const exactlyOne = (q: Record<string, unknown>, keys: string[]) => {
  if (keys.filter((k) => q[k] !== undefined).length !== 1) {
    throw new z.ZodError([
      { code: 'custom', path: [], message: `Provide exactly one of: ${keys.join(', ')}`, input: q },
    ]);
  }
};

const snake = (s: string) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

/** Select aliases mapping Drizzle's camelCase keys to the snake_case column names clients expect. */
function columns<T extends PgTable>(table: T) {
  const cols = getTableColumns(table) as Record<string, PgColumn>;
  return Object.fromEntries(Object.entries(cols).map(([k, c]) => [snake(k), c])) as Record<
    string,
    PgColumn
  >;
}

/** Authenticated: register through `registerV1`. */
export async function contentRoutes(app: FastifyInstance): Promise<void> {
  const { db } = app;

  app.get('/v1/sections', async (request) => {
    const { courseId } = sectionsQuery.parse(request.query);
    return db
      .select(columns(sections))
      .from(sections)
      .where(eq(sections.courseId, courseId))
      .orderBy(asc(sections.sectionOrder));
  });

  app.get('/v1/topics', async (request) => {
    const q = topicsQuery.parse(request.query);
    exactlyOne(q, ['sectionId', 'sectionIds', 'id']);
    const where = q.sectionId
      ? eq(topics.sectionId, q.sectionId)
      : q.id
        ? eq(topics.id, q.id)
        : undefined;
    if (!where && !q.sectionIds?.length) return [];
    return db
      .select(columns(topics))
      .from(topics)
      .where(where ?? inArray(topics.sectionId, q.sectionIds ?? []))
      .orderBy(asc(topics.order));
  });

  app.get('/v1/lessons', async (request) => {
    const q = lessonsQuery.parse(request.query);
    exactlyOne(q, ['topicId', 'topicIds', 'id']);
    const where = q.topicId
      ? eq(lessons.topicId, q.topicId)
      : q.id
        ? eq(lessons.id, q.id)
        : undefined;
    if (!where && !q.topicIds?.length) return [];
    return db
      .select(columns(lessons))
      .from(lessons)
      .where(where ?? inArray(lessons.topicId, q.topicIds ?? []))
      .orderBy(asc(lessons.order));
  });

  app.get('/v1/screens', async (request) => {
    const { lessonId } = lessonQuery.parse(request.query);
    return db
      .select(columns(screens))
      .from(screens)
      .where(eq(screens.lessonId, lessonId))
      .orderBy(asc(screens.screenOrder));
  });

  app.get('/v1/quests/count', async (request) => {
    const { lessonId } = lessonQuery.parse(request.query);
    const [row] = await db
      .select({ count: count() })
      .from(quests)
      .where(and(eq(quests.lessonId, lessonId), eq(quests.isPublished, true)));
    return { count: row?.count ?? 0 };
  });
}
