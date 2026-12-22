import type { Tables } from './database';
import type { SectionStatus } from './section';
import type { Topic } from './topic';
import type { UserQuestView } from './quest';

export type DashboardLesson = Tables<'lessons'>;

export type SectionProgressData = {
  id: string;
  status: SectionStatus;
  /** Relative segment width for the progress bar (lesson count). */
  weight: number;
};

export type DashboardStats = {
  streakDays: number;
  completionPercentage: number;
};

export type DashboardData = {
  currentLesson: DashboardLesson | null;
  activeQuests: UserQuestView[];
  stats: DashboardStats;
  isFirstTimeUser: boolean;
  activeDays: number;
  /** Section progress data for progress bar */
  sectionProgress: SectionProgressData[];
  /** Progress within current section (0-1) */
  currentSectionProgress: number;
  /** Current active topic for hero card */
  currentTopic: Topic | null;
  /** Last topic the user actually opened — the 'Latest topic' hero's subject. */
  lastCompletedTopic: Topic | null;
  /**
   * Primers completed today that count toward pacing (drills and the exempt opening
   * arc excluded). Non-zero is exactly when the soft limit starts to bite.
   */
  primersToday: number;
  /**
   * The anchor drill after today's last counting primer is still unfinished, so the
   * hero keeps pointing forward at it instead of switching to 'Latest topic'.
   */
  anchorPending: boolean;
  /** The day's two-topic primer budget is spent — changes the hero's fallback copy. */
  atHardLimit: boolean;
};

export type Dashboard = DashboardData;
