import { and, count, eq, sql } from 'drizzle-orm';
import { quests, userActivities, userQuests } from '../../db/schema/index.js';
import type { Db, Tx } from '../db/client.js';
import { lockUser } from '../db/lockUser.js';
import { AppError } from '../http/errors.js';

/** Most quests a user may have `active` at once. */
export const ACTIVE_QUEST_CAP = 5;
/** Highest `progress_reps` a cycle may reach (the `quests.target_reps` upper bound). */
export const MAX_REPS = 18;

const notUnlocked = () => new AppError(404, 'QUEST_NOT_UNLOCKED', 'quest not unlocked');
const notActive = () => new AppError(409, 'QUEST_NOT_ACTIVE', 'quest not active');

type QuestState = {
  status: string;
  progressReps: number;
  completedAt: Date | null;
  targetReps: number;
};

/**
 * The user's row for the quest, joined with `quests` for `target_reps`. Ignores
 * `is_published` on purpose: the old SECURITY DEFINER RPCs did too, so a user can still
 * act on (e.g. archive) a quest that content unpublished after unlock.
 */
async function readState(tx: Tx, userId: string, questId: string): Promise<QuestState | undefined> {
  const [row] = await tx
    .select({
      status: userQuests.status,
      progressReps: userQuests.progressReps,
      completedAt: userQuests.completedAt,
      targetReps: quests.targetReps,
    })
    .from(userQuests)
    .innerJoin(quests, eq(quests.id, userQuests.questId))
    .where(and(eq(userQuests.userId, userId), eq(userQuests.questId, questId)));
  return row ? { ...row, progressReps: row.progressReps ?? 0 } : undefined;
}

/** Reads the row and requires `status = 'active'` (a missing row is also "not active"). */
async function readActive(tx: Tx, userId: string, questId: string): Promise<QuestState> {
  const state = await readState(tx, userId, questId);
  if (!state || state.status !== 'active') throw notActive();
  return state;
}

const key = (userId: string, questId: string) =>
  and(eq(userQuests.userId, userId), eq(userQuests.questId, questId));

async function logActivity(tx: Tx, userId: string, questId: string, type: string) {
  await tx.insert(userActivities).values({ userId, activityType: type, referenceId: questId });
}

/** Runs `fn` in a transaction serialized per user (`lockUser` first). */
function perUser(db: Db, userId: string, fn: (tx: Tx) => Promise<void>): Promise<void> {
  return db.transaction(async (tx) => {
    await lockUser(tx, userId);
    await fn(tx);
  });
}

/**
 * available/archived → active. Already active: no-op. Enforces the active cap (the per-user
 * lock makes the count-then-update safe). Re-adding a completed cycle resets it.
 */
export function addQuest(db: Db, userId: string, questId: string): Promise<void> {
  return perUser(db, userId, async (tx) => {
    const state = await readState(tx, userId, questId);
    if (!state) throw notUnlocked();
    if (state.status === 'active') return;

    const [active] = await tx
      .select({ n: count() })
      .from(userQuests)
      .where(and(eq(userQuests.userId, userId), eq(userQuests.status, 'active')));
    if ((active?.n ?? 0) >= ACTIVE_QUEST_CAP) {
      throw new AppError(409, 'QUEST_CAP_REACHED', 'active quest cap reached');
    }

    const completed = state.completedAt !== null;
    await tx
      .update(userQuests)
      .set({
        status: 'active',
        currentAddedAt: sql`now()`,
        firstAddedAt: sql`coalesce(${userQuests.firstAddedAt}, now())`,
        ...(completed ? { progressReps: 0, completedAt: null } : {}),
      })
      .where(key(userId, questId));
    await logActivity(tx, userId, questId, 'quest_added');
  });
}

/** active, incomplete → available (keeps progress). */
export function pauseQuest(db: Db, userId: string, questId: string): Promise<void> {
  return perUser(db, userId, async (tx) => {
    const state = await readActive(tx, userId, questId);
    if (state.progressReps >= state.targetReps) {
      throw new AppError(409, 'QUEST_COMPLETED', 'cannot pause a completed quest');
    }
    await tx.update(userQuests).set({ status: 'available' }).where(key(userId, questId));
    await logActivity(tx, userId, questId, 'quest_paused');
  });
}

/** Any status except archived → archived (keeps progress). */
export function archiveQuest(db: Db, userId: string, questId: string): Promise<void> {
  return perUser(db, userId, async (tx) => {
    const state = await readState(tx, userId, questId);
    if (!state || state.status === 'archived') {
      throw new AppError(409, 'QUEST_NOT_ARCHIVABLE', 'quest not found or already archived');
    }
    await tx.update(userQuests).set({ status: 'archived' }).where(key(userId, questId));
    await logActivity(tx, userId, questId, 'quest_archived');
  });
}

/** archived → available. A completed cycle resets; a partial one keeps its progress. */
export function unarchiveQuest(db: Db, userId: string, questId: string): Promise<void> {
  return perUser(db, userId, async (tx) => {
    const state = await readState(tx, userId, questId);
    if (!state || state.status !== 'archived') {
      throw new AppError(409, 'QUEST_NOT_ARCHIVED', 'quest not archived');
    }
    const completed = state.completedAt !== null;
    await tx
      .update(userQuests)
      .set({
        status: 'available',
        ...(completed ? { progressReps: 0, completedAt: null } : {}),
      })
      .where(key(userId, questId));
    await logActivity(tx, userId, questId, 'quest_unarchived');
  });
}

/** Completed active quest → a fresh cycle in place. */
export function repeatQuest(db: Db, userId: string, questId: string): Promise<void> {
  return perUser(db, userId, async (tx) => {
    const state = await readActive(tx, userId, questId);
    if (state.progressReps < state.targetReps) {
      throw new AppError(409, 'QUEST_NOT_COMPLETE', 'quest not complete');
    }
    await tx
      .update(userQuests)
      .set({ progressReps: 0, completedAt: null })
      .where(key(userId, questId));
    await logActivity(tx, userId, questId, 'quest_repeated');
  });
}

/** One rep. Reaching `target_reps` completes the cycle once. Capped at `MAX_REPS`. */
export function logQuestRep(db: Db, userId: string, questId: string): Promise<void> {
  return perUser(db, userId, async (tx) => {
    const state = await readActive(tx, userId, questId);
    if (state.progressReps >= MAX_REPS) {
      throw new AppError(409, 'REP_CAP_REACHED', 'rep cap reached');
    }
    const completes = state.progressReps + 1 === state.targetReps;
    await tx
      .update(userQuests)
      .set({
        progressReps: sql`${userQuests.progressReps} + 1`,
        totalReps: sql`${userQuests.totalReps} + 1`,
        ...(completes
          ? { timesCompleted: sql`${userQuests.timesCompleted} + 1`, completedAt: sql`now()` }
          : {}),
      })
      .where(key(userId, questId));
    await logActivity(tx, userId, questId, completes ? 'quest_completed' : 'quest_logged');
  });
}

/** Undo one rep (no-op at 0). Leaving `target_reps` clears the completion. */
export function undoLastRep(db: Db, userId: string, questId: string): Promise<void> {
  return perUser(db, userId, async (tx) => {
    const state = await readActive(tx, userId, questId);
    if (state.progressReps <= 0) return;
    const uncompletes = state.progressReps === state.targetReps;
    await tx
      .update(userQuests)
      .set({
        progressReps: sql`greatest(${userQuests.progressReps} - 1, 0)`,
        totalReps: sql`greatest(${userQuests.totalReps} - 1, 0)`,
        ...(uncompletes
          ? {
              timesCompleted: sql`greatest(${userQuests.timesCompleted} - 1, 0)`,
              completedAt: null,
            }
          : {}),
      })
      .where(key(userId, questId));
    await logActivity(tx, userId, questId, 'quest_undo');
  });
}
