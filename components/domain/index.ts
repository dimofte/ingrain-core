// Domain Components - Feature-specific components
// Per architecture: /components/domain/ receives data via props, no direct API calls

export { DashboardHero } from './dashboard/DashboardHero';
export { PracticeCard } from './dashboard/PracticeCard';
export { ProgressFooter } from './dashboard/ProgressFooter';
export { DashboardFooter } from './dashboard/DashboardFooter';
export { WelcomeSection } from './dashboard/WelcomeSection';
export { CourseProgressBar } from './dashboard/CourseProgressBar';

// Progress components
export { SectionProgressBar } from './progress/SectionProgressBar';
export { LessonListHeader } from './lesson-list/LessonListHeader';
export { TopicCard } from './lesson-list/TopicCard';
export { SectionHeader } from './lesson-list/SectionHeader';
export { LessonItem } from './lesson-list/LessonItem';
export { StatusDots } from './lesson-list/StatusDots';

// Lesson player components - re-exported from lesson/
export {
  LessonPlayer,
  InformationScreen,
  MCQScreen,
  MultiSelectScreen,
  OrderingScreen,
  MatchingScreen,
  LessonProgressHeader,
  ExitConfirmationSheet,
  FeedbackSheet,
  ExerciseOption,
  RetryIndicator,
  useLessonPlayer,
  type OptionState,
} from './lesson';
