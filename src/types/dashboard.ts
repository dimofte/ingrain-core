import type { Tables } from './database';
import type { SectionStatus } from './section';
import type { Topic } from './topic';

export type DashboardLesson = Tables<'lessons'>;

export type SectionProgressData = {
  id: string;
  status: SectionStatus;
};

export type PracticeItem = {
  id: string;
  title: string;
  description: string | null;
  practiceCount: number;
};

export type DashboardStats = {
  streakDays: number;
  completionPercentage: number;
};

export type DashboardData = {
  currentLesson: DashboardLesson | null;
  currentPractice: PracticeItem | null;
  stats: DashboardStats;
  isFirstTimeUser: boolean;
  activeDays: number;
  /** Section progress data for progress bar */
  sectionProgress: SectionProgressData[];
  /** Progress within current section (0-1) */
  currentSectionProgress: number;
  /** Current active topic for hero card */
  currentTopic: Topic | null;
};

export type Dashboard = DashboardData;
