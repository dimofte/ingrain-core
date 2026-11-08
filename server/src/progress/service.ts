import { and, asc, eq, gt, sql } from 'drizzle-orm';
import {
  lessons,
  quests,
  sections,
  topics,
  userActivities,
  userCourseProgress,
  userLessonProgress,
  userQuests,
  userStreaks,
} from '../../db/schema/index.js';
import type { Db, Executor, Tx } from '../db/client.js';
import { lockUser } from '../db/lockUser.js';
import { AppError } from '../http/errors.js';

/** Course order of a lesson: (section_order, topic order, lesson order). */
type Pos = readonly [number, number, number];

type LessonPlace = {
  lessonId: string;
  topicId: string;
  sectionId: string;
  courseId: string;
  pos: Pos;
};

/** `a` before `b` → negative, same → 0, after → positive. */
function comparePos(a: Pos, b: Pos): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/** Where a lesson sits in its course; `undefined` if it is unknown or not attached to a course. */
async function lessonPlace(ex: Executor, lessonId: string): Promise<LessonPlace | undefined> {
  const [row] = await ex
    .select({
      topicId: lessons.topicId,
      sectionId: topics.sectionId,
      courseId: sections.courseId,
      sectionOrder: sections.sectionOrder,
      topicOrder: topics.order,
      lessonOrder: lessons.order,
    })
    .from(lessons)
    .innerJoin(topics, eq(topics.id, lessons.topicId))
    .innerJoin(sections, eq(sections.id, topics.sectionId))
    .where(eq(lessons.id, lessonId));
  if (!row?.topicId || !row.sectionId || !row.courseId) return undefined;
  return {
    lessonId,
    topicId: row.topicId,
    sectionId: row.sectionId,
    courseId: row.courseId,
    pos: [row.sectionOrder, row.topicOrder, row.lessonOrder],
  };
}

async function nextLessonAfter(ex: Executor, place: LessonPlace): Promise<string | null> {
  const [sectionOrder, topicOrder, lessonOrder] = place.pos;

  // Next lesson in the same topic.
  const [inTopic] = await ex
    .select({ id: lessons.id })
    .from(lessons)
    .where(and(eq(lessons.topicId, place.topicId), gt(lessons.order, lessonOrder)))
    .orderBy(asc(lessons.order))
    .limit(1);
  if (inTopic) return inTopic.id;

  // First lesson of the next topic in the same section.
  const [inSection] = await ex
    .select({ id: lessons.id })
    .from(topics)
    .innerJoin(lessons, eq(lessons.topicId, topics.id))
    .where(and(eq(topics.sectionId, place.sectionId), gt(topics.order, topicOrder)))
    .orderBy(asc(topics.order), asc(lessons.order))
    .limit(1);
  if (inSection) return inSection.id;

  // First lesson of the next section in the course.
  const [inCourse] = await ex
    .select({ id: lessons.id })
    .from(sections)
    .innerJoin(topics, eq(topics.sectionId, sections.id))
    .innerJoin(lessons, eq(lessons.topicId, topics.id))
    .where(and(eq(sections.courseId, place.courseId), gt(sections.sectionOrder, sectionOrder)))
    .orderBy(asc(sections.sectionOrder), asc(topics.order), asc(lessons.order))
    .limit(1);
  return inCourse?.id ?? null;
}

/**
 * The lesson after `lessonId` in course order (ports `get_next_lesson_id`): next lesson in
 * the topic, else the first lesson of the next topic in the section, else the first lesson
 * of the next section in the course, else `null` (last lesson, or unknown lesson).
 */
export async function getNextLessonId(ex: Executor, lessonId: string): Promise<string | null> {
  const place = await lessonPlace(ex, lessonId);
  return place ? nextLessonAfter(ex, place) : null;
}

/**
 * Counts `localDate` (the client's own calendar day) as an active day once: `active_days + 1`
 * only when the last recorded day is earlier or unset; the last day is always set.
 * No streak row → no-op (ports `record_user_active_day`).
 */
export async function recordActiveDay(
  ex: Executor,
  userId: string,
  localDate: string
): Promise<void> {
  await ex
    .update(userStreaks)
    .set({
      activeDays: sql`CASE
        WHEN ${userStreaks.lastActivityDate} IS NULL OR ${userStreaks.lastActivityDate} < ${localDate}::date
        THEN ${userStreaks.activeDays} + 1
        ELSE ${userStreaks.activeDays}
      END`,
      lastActivityDate: localDate,
    })
    .where(eq(userStreaks.userId, userId));
}

/**
 * Moves the user's course pointer (the most advanced lesson) forward after a first
 * completion of `place`. It never moves back, and a completed course stays completed.
 */
async function advanceCoursePointer(tx: Tx, userId: string, place: LessonPlace): Promise<void> {
  const next = await nextLessonAfter(tx, place);
  const nextPlace = next ? await lessonPlace(tx, next) : undefined;
  const key = and(
    eq(userCourseProgress.userId, userId),
    eq(userCourseProgress.courseId, place.courseId)
  );
  const [row] = await tx
    .select({
      currentLessonId: userCourseProgress.currentLessonId,
      completedAt: userCourseProgress.completedAt,
    })
    .from(userCourseProgress)
    .where(key);

  if (!row) {
    await tx.insert(userCourseProgress).values(
      nextPlace
        ? {
            userId,
            courseId: place.courseId,
            currentLessonId: nextPlace.lessonId,
            currentTopicId: nextPlace.topicId,
            currentSectionId: nextPlace.sectionId,
          }
        : {
            userId,
            courseId: place.courseId,
            currentLessonId: null,
            currentTopicId: place.topicId,
            currentSectionId: place.sectionId,
            completedAt: sql`now()`,
          }
    );
    return;
  }
  if (row.completedAt) return;

  // A pointer set but no longer placeable in this course (content reseed removed or moved
  // its lesson) is "unresolved": we cannot tell forward from backward, so we only move it
  // to a resolvable next lesson and never end the course from it.
  const resolved = row.currentLessonId ? await lessonPlace(tx, row.currentLessonId) : undefined;
  const current = resolved?.courseId === place.courseId ? resolved : undefined;
  const unresolved = row.currentLessonId !== null && !current;

  if (nextPlace) {
    if (current && comparePos(nextPlace.pos, current.pos) <= 0) return;
    await tx
      .update(userCourseProgress)
      .set({
        currentLessonId: nextPlace.lessonId,
        currentTopicId: nextPlace.topicId,
        currentSectionId: nextPlace.sectionId,
      })
      .where(key);
    return;
  }

  // Last lesson: end the course only if no earlier lesson is still ahead of the pointer.
  if (unresolved || (current && comparePos(current.pos, place.pos) < 0)) return;
  await tx
    .update(userCourseProgress)
    .set({ completedAt: sql`now()`, currentLessonId: null })
    .where(key);
}

/**
 * Completes a lesson for the user (ports `complete_lesson` + the `on_lesson_completed`
 * trigger). Serialized per user. A replay (lesson already completed) writes nothing.
 * Only a first completion unlocks the lesson's published quests, logs one
 * `lesson_completed` activity, moves the course pointer forward and records the active day.
 */
export async function completeLesson(
  db: Db,
  userId: string,
  lessonId: string,
  localDate: string
): Promise<void> {
  await db.transaction(async (tx) => {
    await lockUser(tx, userId);

    const place = await lessonPlace(tx, lessonId);
    if (!place) throw new AppError(404, 'LESSON_NOT_FOUND', 'Lesson not found');

    const firstCompletion = await tx
      .insert(userLessonProgress)
      .values({ userId, lessonId, isCompleted: true, completedAt: sql`now()` })
      .onConflictDoUpdate({
        target: [userLessonProgress.userId, userLessonProgress.lessonId],
        set: { isCompleted: true, completedAt: sql`now()` },
        setWhere: eq(userLessonProgress.isCompleted, false),
      })
      .returning({ lessonId: userLessonProgress.lessonId });
    if (firstCompletion.length === 0) return;

    const published = await tx
      .select({ id: quests.id })
      .from(quests)
      .where(and(eq(quests.lessonId, lessonId), eq(quests.isPublished, true)));
    if (published.length > 0) {
      await tx
        .insert(userQuests)
        .values(
          published.map((q) => ({
            userId,
            questId: q.id,
            status: 'available',
            unlockedAt: sql`now()`,
          }))
        )
        .onConflictDoNothing();
    }

    await tx
      .insert(userActivities)
      .values({ userId, activityType: 'lesson_completed', referenceId: lessonId });
    await advanceCoursePointer(tx, userId, place);
    await recordActiveDay(tx, userId, localDate);
  });
}

/**
 * Sets the user's current topic/section for a course, creating the row if needed. Leaves
 * `current_lesson_id` and `completed_at` untouched. `topicId` must belong to `sectionId` and
 * `sectionId` to `courseId` (400 `VALIDATION` otherwise).
 */
export async function upsertCurrentTopic(
  db: Db,
  userId: string,
  input: { courseId: string; topicId: string; sectionId: string }
): Promise<void> {
  const { courseId, topicId, sectionId } = input;
  await db.transaction(async (tx) => {
    // Same lock as completeLesson: both may create the (user, course) row.
    await lockUser(tx, userId);
    const [match] = await tx
      .select({ id: topics.id })
      .from(topics)
      .innerJoin(sections, eq(sections.id, topics.sectionId))
      .where(
        and(eq(topics.id, topicId), eq(sections.id, sectionId), eq(sections.courseId, courseId))
      );
    if (!match) {
      throw new AppError(
        400,
        'VALIDATION',
        'topicId must belong to sectionId, and sectionId to courseId'
      );
    }
    await tx
      .insert(userCourseProgress)
      .values({ userId, courseId, currentTopicId: topicId, currentSectionId: sectionId })
      .onConflictDoUpdate({
        target: [userCourseProgress.userId, userCourseProgress.courseId],
        set: { currentTopicId: topicId, currentSectionId: sectionId },
      });
  });
}
