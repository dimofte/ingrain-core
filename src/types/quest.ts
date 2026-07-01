import type { Tables } from './database';

export type Quest = Tables<'quests'>;
export type UserQuest = Tables<'user_quests'>;
export type QuestType = 'one_time' | 'countable';
export type QuestStatus = 'available' | 'active' | 'archived';

/** A user_quests row joined with its quest catalog data — the app view-model. */
export interface UserQuestView {
  questId: string;
  lessonId: string | null;
  lessonName: string | null;
  title: string;
  description: string | null;
  guidance: string | null;
  tips: string[];
  questType: QuestType;
  targetReps: number;
  displayOrder: number;
  status: QuestStatus;
  progressReps: number;
  timesCompleted: number;
  unlockedAt: string | null;
  currentAddedAt: string | null;
  completedAt: string | null;
}

export const isQuestComplete = (
  q: Pick<UserQuestView, 'progressReps' | 'targetReps'>
): boolean => q.progressReps >= q.targetReps;
