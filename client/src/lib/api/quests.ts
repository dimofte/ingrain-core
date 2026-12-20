import { apiFetch } from '@/lib/api/http';
import type { UserQuestView, QuestType, QuestStatus } from '@/types/quest';

interface QuestJoinRow {
  quest_id: string;
  status: QuestStatus;
  progress_reps: number;
  times_completed: number;
  unlocked_at: string | null;
  current_added_at: string | null;
  completed_at: string | null;
  quest: {
    lesson_id: string | null;
    title: string;
    description: string | null;
    guidance: string | null;
    tips: string[] | null;
    quest_type: QuestType;
    target_reps: number;
    display_order: number | null;
    lesson: { name: string } | null;
  } | null;
}

function toView(row: QuestJoinRow): UserQuestView | null {
  if (!row.quest) return null;
  return {
    questId: row.quest_id,
    lessonId: row.quest.lesson_id,
    lessonName: row.quest.lesson?.name ?? null,
    title: row.quest.title,
    description: row.quest.description,
    guidance: row.quest.guidance,
    tips: row.quest.tips ?? [],
    questType: row.quest.quest_type,
    targetReps: row.quest.target_reps,
    displayOrder: row.quest.display_order ?? 0,
    status: row.status,
    progressReps: row.progress_reps,
    timesCompleted: row.times_completed,
    unlockedAt: row.unlocked_at,
    currentAddedAt: row.current_added_at,
    completedAt: row.completed_at,
  };
}

/** Active quests for the dashboard (cheap; partial index). */
export async function fetchActiveQuests(_userId: string): Promise<UserQuestView[]> {
  const { data } = await apiFetch<QuestJoinRow[]>('/v1/me/quests', {
    query: { status: 'active' },
  });
  return (data ?? []).map(toView).filter((v): v is UserQuestView => v !== null);
}

/** All of the user's quests for the catalog (split by status client-side). */
export async function fetchAllUserQuests(_userId: string): Promise<UserQuestView[]> {
  const { data } = await apiFetch<QuestJoinRow[]>('/v1/me/quests');
  return (data ?? []).map(toView).filter((v): v is UserQuestView => v !== null);
}

/** Count of published quests a lesson unlocks (for the post-lesson sheet). */
export async function fetchLessonQuestCount(lessonId: string): Promise<number> {
  const { data } = await apiFetch<{ count: number }>('/v1/quests/count', { query: { lessonId } });
  return data?.count ?? 0;
}

/** A quest action. `requestId` is sent as `Idempotency-Key`: the server applies it once. */
const action =
  (name: string) =>
  async (_userId: string, questId: string, requestId?: string): Promise<void> => {
    await apiFetch<void>(`/v1/me/quests/${questId}/${name}`, {
      method: 'POST',
      headers: requestId ? { 'Idempotency-Key': requestId } : undefined,
    });
  };

export const addQuest = action('add');
export const pauseQuest = action('pause');
export const archiveQuest = action('archive');
export const unarchiveQuest = action('unarchive');
export const repeatQuest = action('repeat');
export const logQuestRep = action('log-rep');
export const undoLastRep = action('undo-rep');
