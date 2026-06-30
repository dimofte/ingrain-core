import type { UserQuestView, QuestStatus } from '@/types/quest';

/** Apply a +1/-1 rep change to a quest in a cached list (log / undo). */
export function applyRepDelta(
  list: UserQuestView[] | undefined,
  questId: string,
  delta: 1 | -1,
  nowIso: string
): UserQuestView[] {
  if (!list) return [];
  return list.map((q) => {
    if (q.questId !== questId) return q;
    const next = Math.max(0, q.progressReps + delta);
    const wasComplete = q.progressReps >= q.targetReps;
    const isComplete = next >= q.targetReps;
    let timesCompleted = q.timesCompleted;
    let completedAt = q.completedAt;
    if (!wasComplete && isComplete) {
      timesCompleted += 1;
      completedAt = nowIso;
    } else if (wasComplete && !isComplete) {
      timesCompleted = Math.max(0, timesCompleted - 1);
      completedAt = null;
    }
    return { ...q, progressReps: next, timesCompleted, completedAt };
  });
}

/** Apply a status change (add / pause / archive) to a cached list. */
export function applyStatusChange(
  list: UserQuestView[] | undefined,
  questId: string,
  status: QuestStatus,
  opts: { resetIfCompleted?: boolean } = {}
): UserQuestView[] {
  if (!list) return [];
  return list.map((q) => {
    if (q.questId !== questId) return q;
    const completed = q.completedAt !== null;
    const reset = opts.resetIfCompleted && status === 'active' && completed;
    return {
      ...q,
      status,
      progressReps: reset ? 0 : q.progressReps,
      completedAt: reset ? null : q.completedAt,
    };
  });
}

/** Reset a completed active quest's cycle in place (repeat). */
export function applyRepeat(
  list: UserQuestView[] | undefined,
  questId: string
): UserQuestView[] {
  if (!list) return [];
  return list.map((q) =>
    q.questId === questId ? { ...q, progressReps: 0, completedAt: null } : q
  );
}
