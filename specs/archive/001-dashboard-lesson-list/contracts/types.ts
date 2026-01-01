/**
 * Shared TypeScript type definitions for Dashboard and Lesson List feature
 *
 * These types define the data contracts between:
 * - Database layer (Supabase)
 * - Data fetching layer (TanStack Query hooks)
 * - UI components
 *
 * All types use strict TypeScript (no `any` allowed per project rules)
 */

// ============================================================================
// Base Database Types
// ============================================================================

export type Course = {
  id: string;
  title: string;
  description: string;
  created_at: string;
  updated_at: string;
};

export type Lesson = {
  id: string;
  course_id: string;
  title: string;
  description: string; // Short teaser-style text for card display
  sequence_order: number;
  created_at: string;
  updated_at: string;
};

export type UserProgress = {
  id: string;
  user_id: string;
  lesson_id: string;
  completed_at: string;
};

export type PracticeItem = {
  id: string;
  user_id: string;
  description: string;
  practice_count: number;
  is_current: boolean;
  created_at: string;
  updated_at: string;
};

export type UserStreak = {
  id: string;
  user_id: string;
  streak_days: number;
  last_practice_date: string;
  created_at: string;
  updated_at: string;
};

// ============================================================================
// Derived/Composite Types
// ============================================================================

/**
 * Lesson status calculated from user progress
 * - completed: User has completed this lesson
 * - up-next: Next lesson for user to start (first incomplete lesson by sequence)
 * - locked: Future lessons not yet available
 */
export type LessonStatus = 'completed' | 'up-next' | 'locked';

/**
 * Lesson with computed status for UI display
 * Extends base Lesson with status derived from user_progress
 */
export type LessonWithStatus = Lesson & {
  status: LessonStatus;
};

/**
 * Dashboard statistics computed from user progress
 */
export type DashboardStats = {
  streakDays: number; // 0 if no streak (hidden in UI per clarifications)
  completionPercentage: number; // 0-100, always shown
};

// ============================================================================
// API Response Types (from hooks)
// ============================================================================

/**
 * Dashboard data fetched by useDashboard hook
 * Combines data from multiple sources: lessons, practice items, stats
 */
export type DashboardData = {
  /** Current lesson (next incomplete lesson, or last lesson if all complete) */
  currentLesson: Lesson | null;

  /** Active practice item (where is_current = true), null if none */
  currentPractice: PracticeItem | null;

  /** Computed stats: streak days + course completion % */
  stats: DashboardStats;
};

/**
 * Lesson list data fetched by useLessonList hook
 * Array of lessons with computed status for the current user
 */
export type LessonListData = LessonWithStatus[];

// ============================================================================
// Component Props Types
// ============================================================================

/**
 * Props for DashboardHero component
 * Displays the "Continue Learning" hero card
 */
export type DashboardHeroProps = {
  lesson: Lesson | null;
  onPress: () => void;
  testID?: string;
};

/**
 * Props for LessonCard component
 * Displays individual lesson in the lesson list with click-to-expand
 */
export type LessonCardProps = {
  lesson: LessonWithStatus;
  isExpanded: boolean;
  onExpand: () => void;
  onNavigate: () => void;
  testID?: string;
};

/**
 * Props for PracticeCard component
 * Displays "Today's Practice" section on dashboard
 */
export type PracticeCardProps = {
  practice: PracticeItem | null; // null when no current practice
  onDone?: () => void; // Optional: "Done" button handler (non-functional in this feature)
  onReplace?: () => void; // Optional: "Replace" button handler (non-functional in this feature)
  testID?: string;
};

/**
 * Props for ProgressFooter component
 * Displays streak (if >= 1) and course completion percentage
 */
export type ProgressFooterProps = {
  streak: number | null; // null = hide streak display (when 0)
  completionPercentage: number; // 0-100
  testID?: string;
};

/**
 * Props for LessonListHeader component
 * Displays back button + course title
 */
export type LessonListHeaderProps = {
  courseTitle: string;
  onBack: () => void;
  testID?: string;
};

// ============================================================================
// Query Key Types
// ============================================================================

/**
 * Type-safe query key definitions for TanStack Query
 * All query keys must be created via queryKeys factory (Constitution Rule II)
 */
export type QueryKeys = {
  dashboard: {
    overview: (
      userId: string | undefined
    ) => readonly ['dashboard', 'overview', string | undefined];
  };
  lessons: {
    list: (courseId: string) => readonly ['lessons', 'list', string];
    listWithProgress: (
      courseId: string,
      userId: string | undefined
    ) => readonly ['lessons', 'list', string, 'with-progress', string | undefined];
    detail: (lessonId: string) => readonly ['lessons', 'detail', string];
    current: (userId: string | undefined) => readonly ['lessons', 'current', string | undefined];
  };
  progress: {
    user: (userId: string | undefined) => readonly ['progress', 'user', string | undefined];
    stats: (userId: string | undefined) => readonly ['progress', 'stats', string | undefined];
  };
  practice: {
    current: (userId: string | undefined) => readonly ['practice', 'current', string | undefined];
  };
};

// ============================================================================
// Validation Types
// ============================================================================

/**
 * Runtime validation helpers for data integrity
 * Used in data fetching layer to ensure type safety
 */
export type ValidationResult<T> = { success: true; data: T } | { success: false; error: string };

/**
 * Validates that a lesson has all required fields
 */
export function validateLesson(data: unknown): ValidationResult<Lesson> {
  if (typeof data !== 'object' || data === null) {
    return { success: false, error: 'Lesson must be an object' };
  }

  const lesson = data as Record<string, unknown>;

  if (typeof lesson.id !== 'string' || !lesson.id) {
    return { success: false, error: 'Lesson must have valid id' };
  }
  if (typeof lesson.title !== 'string' || !lesson.title) {
    return { success: false, error: 'Lesson must have valid title' };
  }
  if (typeof lesson.description !== 'string' || !lesson.description) {
    return { success: false, error: 'Lesson must have valid description' };
  }
  if (typeof lesson.sequence_order !== 'number' || lesson.sequence_order < 1) {
    return { success: false, error: 'Lesson must have valid sequence_order >= 1' };
  }

  return { success: true, data: lesson as Lesson };
}

/**
 * Validates that stats have valid ranges
 */
export function validateDashboardStats(data: unknown): ValidationResult<DashboardStats> {
  if (typeof data !== 'object' || data === null) {
    return { success: false, error: 'Stats must be an object' };
  }

  const stats = data as Record<string, unknown>;

  if (typeof stats.streakDays !== 'number' || stats.streakDays < 0) {
    return { success: false, error: 'streakDays must be non-negative number' };
  }
  if (
    typeof stats.completionPercentage !== 'number' ||
    stats.completionPercentage < 0 ||
    stats.completionPercentage > 100
  ) {
    return { success: false, error: 'completionPercentage must be 0-100' };
  }

  return { success: true, data: stats as DashboardStats };
}

// ============================================================================
// Error Types
// ============================================================================

/**
 * Standard error type for data fetching operations
 */
export type DataError = {
  code: string;
  message: string;
  details?: unknown;
};

/**
 * Common error codes used throughout the feature
 */
export const ErrorCodes = {
  UNAUTHORIZED: 'UNAUTHORIZED',
  NOT_FOUND: 'NOT_FOUND',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];
