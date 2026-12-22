// Domain Components - Feature-specific components
// Per architecture: /components/domain/ receives data via props, no direct API calls

export { DashboardHero } from './dashboard/DashboardHero';
export { DashboardFooter } from './dashboard/DashboardFooter';
export { WelcomeSection } from './dashboard/WelcomeSection';
export { CourseProgressBar } from './dashboard/CourseProgressBar';

// Settings
export { LocalProfileCard } from './settings/LocalProfileCard';

// Quests (daily practice)
export { DashboardQuestsSection } from './quests/DashboardQuestsSection';
export { QuestCard } from './quests/QuestCard';
export { QuestDots } from './quests/QuestDots';
export { QuestDetailSheet } from './quests/QuestDetailSheet';
export { QuestCatalogRow } from './quests/QuestCatalogRow';

// Progress components
export { SectionProgressBar } from './progress/SectionProgressBar';
export { LessonListHeader } from './lesson-list/LessonListHeader';
export { TopicCard } from './lesson-list/TopicCard';
export { SectionHeader } from './lesson-list/SectionHeader';
export { LessonStepStrip } from './lesson-list/LessonStepStrip';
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
