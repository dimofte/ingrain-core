import { and, asc, count, eq, lt, ne, sql } from 'drizzle-orm';
import { screens, userExerciseMistakes as m } from '../../db/schema/index.js';
import type { Db } from '../db/client.js';
import { lockUser } from '../db/lockUser.js';
import { AppError } from '../http/errors.js';

const notFound = () => new AppError(404, 'MISTAKE_NOT_FOUND', 'Mistake not found');

/**
 * Upsert on (user, screen): sets lesson, answer and `is_last_correct=false`. A new row starts
 * at `rep_count=1`; an existing row gets `rep_count + 1` and a fresh `attempted_at`.
 * The screen must belong to `lessonId`.
 */
export async function recordMistake(
  db: Db,
  userId: string,
  screenId: string,
  lessonId: string,
  selectedAnswer: unknown
): Promise<void> {
  await db.transaction(async (tx) => {
    await lockUser(tx, userId);
    const [screen] = await tx
      .select({ lessonId: screens.lessonId })
      .from(screens)
      .where(eq(screens.id, screenId));
    if (!screen || screen.lessonId !== lessonId) {
      throw new AppError(400, 'VALIDATION', 'lessonId does not own screenId');
    }
    await tx
      .insert(m)
      .values({ userId, screenId, lessonId, selectedAnswer, isLastCorrect: false })
      .onConflictDoUpdate({
        target: [m.userId, m.screenId],
        set: {
          lessonId,
          selectedAnswer,
          isLastCorrect: false,
          attemptedAt: sql`now()`,
          repCount: sql`${m.repCount} + 1`,
        },
      });
  });
}

/** Retry on an existing mistake: new answer, `rep_count + 1`, fresh `attempted_at`. */
export async function updateMistakeAttempt(
  db: Db,
  userId: string,
  screenId: string,
  selectedAnswer: unknown
): Promise<void> {
  await db.transaction(async (tx) => {
    await lockUser(tx, userId);
    const rows = await tx
      .update(m)
      .set({ selectedAnswer, attemptedAt: sql`now()`, repCount: sql`${m.repCount} + 1` })
      .where(and(eq(m.userId, userId), eq(m.screenId, screenId)))
      .returning({ id: m.id });
    if (rows.length === 0) throw notFound();
  });
}

/** Only `is_last_correct=true`: no `attempted_at`, no `rep_count` change. */
export async function markMistakeMastered(db: Db, userId: string, screenId: string): Promise<void> {
  await db.transaction(async (tx) => {
    await lockUser(tx, userId);
    const rows = await tx
      .update(m)
      .set({ isLastCorrect: true })
      .where(and(eq(m.userId, userId), eq(m.screenId, screenId)))
      .returning({ id: m.id });
    if (rows.length === 0) throw notFound();
  });
}

/** Unmastered mistakes from other lessons created before `before`, oldest first. */
export async function eligibleMistakes(
  db: Db,
  userId: string,
  excludeLessonId: string,
  before: Date,
  limit: number
) {
  const where = and(
    eq(m.userId, userId),
    eq(m.isLastCorrect, false),
    ne(m.lessonId, excludeLessonId),
    lt(m.createdAt, before)
  );
  const [rows, [total]] = await Promise.all([
    db
      .select({
        id: m.id,
        user_id: m.userId,
        screen_id: m.screenId,
        lesson_id: m.lessonId,
        is_last_correct: m.isLastCorrect,
        selected_answer: m.selectedAnswer,
        rep_count: m.repCount,
        created_at: m.createdAt,
        attempted_at: m.attemptedAt,
        screens: { screen_type: screens.screenType, content: screens.content },
      })
      .from(m)
      .innerJoin(screens, eq(screens.id, m.screenId))
      .where(where)
      .orderBy(asc(m.createdAt), asc(m.id))
      .limit(limit),
    db.select({ n: count() }).from(m).innerJoin(screens, eq(screens.id, m.screenId)).where(where),
  ]);
  return { rows, total: total?.n ?? 0 };
}
