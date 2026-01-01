// Re-export all types for convenient importing

// Database types (auto-generated)
// Convenience type aliases for common tables
import type { Tables } from './database';

export type {
  Database,
  Json,
  Tables,
  TablesInsert,
  TablesUpdate,
  Enums,
  CompositeTypes,
} from './database';

// Screen types (manual definitions for JSONB content)
export type {
  ScreenType,
  ScreenContentMap,
  InfoScreenContent,
  MCQSingleContent,
  MCQMultiContent,
  OrderingContent,
  MatchingContent,
  MCQOption,
  MCQMultiOption,
  OrderingPhrase,
  MatchingPair,
  ScreenContentFor,
  AnyScreenContent,
  ScreenRow,
  TypedScreen,
} from './screen';
export {
  isInfoScreen,
  isMCQSingleScreen,
  isMCQMultiScreen,
  isOrderingScreen,
  isMatchingScreen,
  parseScreen,
} from './screen';

// Practice types
export type {
  PracticeOption,
  UserPractice,
  LessonPractice,
  PracticeWithUserProgress,
  PracticeSuggestion,
  ActivePracticeView,
} from './practice';

// Dashboard and lesson list types
export type {
  Dashboard,
  DashboardData,
  DashboardLesson,
  DashboardStats,
  PracticeItem,
} from './dashboard';

export type { LessonListData, LessonStatus, LessonWithStatus } from './lesson';

// Lesson player types
export type {
  ScreenResult,
  ScreenProgress,
  LessonPlayerState,
  ProgressDotColor,
} from './lesson-player';
export { getProgressDotColor } from './lesson-player';

export type User = Tables<'users'>;
export type Course = Tables<'courses'>;
export type Section = Tables<'sections'>;
export type Lesson = Tables<'lessons'>;
export type Screen = Tables<'screens'>;
export type UserLessonProgress = Tables<'user_lesson_progress'>;
export type UserCourseProgress = Tables<'user_course_progress'>;
export type UserExerciseMistake = Tables<'user_exercise_mistakes'>;
export type UserStreak = Tables<'user_streaks'>;
export type UserActivity = Tables<'user_activities'>;
