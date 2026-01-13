/**
 * Data Layer Contracts: Course Topic Hierarchy
 *
 * These TypeScript interfaces define the contract for the data fetching layer.
 * Implementation follows existing patterns in lib/api/ and hooks/.
 */

// ============================================
// Type Definitions (from data-model.md)
// ============================================

export type TopicStatus = 'completed' | 'active' | 'locked';
export type LessonStatus = 'complete' | 'current' | 'locked';
export type SectionStatus = 'complete' | 'current' | 'locked';

export interface Topic {
  id: string;
  section_id: string;
  name: string;
  description: string | null;
  order: number;  // Display order within section
  created_at: string;
}

export interface TopicWithLessons extends Topic {
  status: TopicStatus;
  lessons: LessonWithStatus[];
}

export interface LessonWithStatus {
  id: string;
  topic_id: string;
  name: string;
  lesson_type: 'theory' | 'practice';
  order: number;  // Display order within topic
  status: LessonStatus;
  // Note: description and duration_minutes removed (now at topic level)
}

export interface SectionWithTopics {
  id: string;
  course_id: string;
  name: string;
  description: string | null;
  section_order: number;
  status: SectionStatus;
  topics: TopicWithLessons[];
}

export interface CourseProgress {
  userId: string;
  courseId: string;
  currentSectionId: string | null;
  currentTopicId: string | null;
  currentLessonId: string | null;
  completedAt: string | null;
}

// ============================================
// API Function Contracts (lib/api/)
// ============================================

/**
 * Fetch all topics for a section, ordered by topic_order.
 * @param sectionId - Section UUID
 * @returns Array of Topic records
 */
export type FetchTopicsForSection = (sectionId: string) => Promise<Topic[]>;

/**
 * Fetch all lessons for a topic, ordered by lesson_order.
 * @param topicId - Topic UUID
 * @returns Array of Lesson records
 */
export type FetchLessonsForTopic = (topicId: string) => Promise<LessonWithStatus[]>;

/**
 * Fetch complete course structure with sections, topics, and lessons.
 * Includes status computation based on user progress.
 * @param courseId - Course UUID
 * @returns Array of SectionWithTopics (full hierarchy)
 */
export type FetchCourseStructure = (courseId: string) => Promise<SectionWithTopics[]>;

/**
 * Fetch user's course progress including current topic.
 * @param userId - User UUID
 * @param courseId - Course UUID
 * @returns CourseProgress or null if no progress exists
 */
export type FetchUserCourseProgress = (
  userId: string,
  courseId: string
) => Promise<CourseProgress | null>;

/**
 * Fetch the current topic for a user in a course.
 * Used for dashboard hero card.
 * @param userId - User UUID
 * @param courseId - Course UUID
 * @returns Topic or null
 */
export type FetchCurrentTopic = (userId: string, courseId: string) => Promise<Topic | null>;

// ============================================
// Hook Contracts (hooks/)
// ============================================

/**
 * Hook: useCourseStructure
 * Fetches full course hierarchy with computed statuses.
 *
 * Query Key: queryKeys.courses.structure(courseId, userId)
 *
 * @param courseId - Course UUID
 * @returns {
 *   data: SectionWithTopics[] | undefined,
 *   isPending: boolean,
 *   isError: boolean,
 *   refetch: () => void
 * }
 */
export interface UseCourseStructureResult {
  data: SectionWithTopics[] | undefined;
  isPending: boolean;
  isError: boolean;
  refetch: () => void;
}

/**
 * Hook: useCurrentTopic
 * Fetches current topic for dashboard display.
 *
 * Query Key: queryKeys.topics.current(courseId, userId)
 *
 * @param courseId - Course UUID
 * @returns Topic | null | undefined
 */
export interface UseCurrentTopicResult {
  data: Topic | null | undefined;
  isPending: boolean;
  isError: boolean;
}

/**
 * Hook: useCompleteLesson (updated)
 * Mutation to mark a lesson as completed.
 * Now also handles topic completion and unlocking.
 *
 * Invalidates:
 * - queryKeys.courses.structure(courseId, userId)
 * - queryKeys.topics.current(courseId, userId)
 * - queryKeys.progress.user(userId)
 * - queryKeys.dashboard.overview(userId)
 */
export interface CompleteLessonParams {
  userId: string;
  lessonId: string;
  topicId: string;
  courseId: string;
}

// ============================================
// Progress Calculation Contracts
// ============================================

/**
 * Calculate section progress as a fraction.
 * @param section - Section with topics
 * @returns Number 0-1 representing completed topics / total topics
 */
export type CalculateSectionProgress = (section: SectionWithTopics) => number;

/**
 * Calculate topic progress as a fraction.
 * @param topic - Topic with lessons
 * @returns Number 0-1 representing completed lessons / total lessons
 */
export type CalculateTopicProgress = (topic: TopicWithLessons) => number;

/**
 * Calculate overall course progress percentage.
 * @param sections - All sections with topics
 * @returns Number 0-100
 */
export type CalculateCourseProgressPercent = (sections: SectionWithTopics[]) => number;

// ============================================
// Component Props Contracts
// ============================================

/**
 * SectionProgressBar - Reusable progress indicator
 * Used in: Dashboard (under hero), Lesson List Header
 */
export interface SectionProgressBarProps {
  sections: Array<{
    id: string;
    status: SectionStatus;
  }>;
  /** Progress within current section (0-1), used for gradient */
  currentSectionProgress: number;
  testID?: string;
}

/**
 * TopicCard - Expandable topic card in lesson list
 */
export interface TopicCardProps {
  topic: TopicWithLessons;
  isExpanded: boolean;
  onToggle: () => void;
  onLessonPress: (lessonId: string) => void;
  testID?: string;
}

/**
 * LessonItem - Individual lesson row within expanded topic
 */
export interface LessonItemProps {
  lesson: LessonWithStatus;
  onPress: () => void;
  testID?: string;
}
