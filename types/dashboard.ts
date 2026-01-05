import type { Tables } from './database';

export type DashboardLesson = Tables<'lessons'>;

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
};

export type Dashboard = DashboardData;
