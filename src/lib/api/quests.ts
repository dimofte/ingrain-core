import { supabase } from '@/lib/supabase';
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

const SELECT =
  'quest_id, status, progress_reps, times_completed, unlocked_at, current_added_at, completed_at, ' +
  'quest:quests(lesson_id, title, description, guidance, tips, quest_type, target_reps, display_order, ' +
  'lesson:lessons(name))';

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
export async function fetchActiveQuests(userId: string): Promise<UserQuestView[]> {
  const { data, error } = await supabase
    .from('user_quests')
    .select(SELECT)
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('current_added_at', { ascending: false });
  if (error) throw error;
  return ((data as unknown as QuestJoinRow[] | null) ?? [])
    .map(toView)
    .filter((v): v is UserQuestView => v !== null);
}

/** All of the user's quests for the catalog (split by status client-side). */
export async function fetchAllUserQuests(userId: string): Promise<UserQuestView[]> {
  const { data, error } = await supabase
    .from('user_quests')
    .select(SELECT)
    .eq('user_id', userId)
    .order('unlocked_at', { ascending: false });
  if (error) throw error;
  return ((data as unknown as QuestJoinRow[] | null) ?? [])
    .map(toView)
    .filter((v): v is UserQuestView => v !== null);
}

/** Count of published quests a lesson unlocks (for the post-lesson sheet). */
export async function fetchLessonQuestCount(lessonId: string): Promise<number> {
  const { count, error } = await supabase
    .from('quests')
    .select('id', { count: 'exact', head: true })
    .eq('lesson_id', lessonId)
    .eq('is_published', true);
  if (error) throw error;
  return count ?? 0;
}

const rpc =
  (fn: string) =>
  async (userId: string, questId: string): Promise<void> => {
    const { error } = await supabase.rpc(fn, { p_user_id: userId, p_quest_id: questId });
    if (error) throw error;
  };

export const addQuest = rpc('add_quest');
export const pauseQuest = rpc('pause_quest');
export const archiveQuest = rpc('archive_quest');
export const unarchiveQuest = rpc('unarchive_quest');
export const repeatQuest = rpc('repeat_quest');
export const logQuestRep = rpc('log_quest_rep');
export const undoLastRep = rpc('undo_last_rep');
