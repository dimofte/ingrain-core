// Lesson Domain Components
// Per architecture: /components/domain/lesson/ receives data via props, no direct API calls
// See README.md for folder structure documentation

// Main orchestrator
export { LessonPlayer } from './LessonPlayer';

// Screen components (from screens/)
export {
  InformationScreen,
  MCQScreen,
  MultiSelectScreen,
  OrderingScreen,
  MatchingScreen,
  ExerciseOption,
  type OptionState,
} from './screens';

// Sheet components (from sheets/)
export { ExitConfirmationSheet, FeedbackSheet } from './sheets';

// Retry components (from retry/)
export { RetryIndicator } from './retry';

// Shared components
export { LessonProgressHeader } from './LessonProgressHeader';

// Hooks
export { useLessonPlayer, type UseLessonPlayerResult } from './useLessonPlayer';
