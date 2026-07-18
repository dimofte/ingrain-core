import type { Tables } from './database';

export type Lesson = Tables<'lessons'>;

// Status for lessons within a topic (matches contracts/data-layer.ts)
export type LessonStatus = 'complete' | 'current' | 'locked';

// New lesson type for topic hierarchy (matches contracts/data-layer.ts)
// Used by useCourseStructure and TopicCard components
export type LessonWithStatus = {
  id: string;
  topic_id: string;
  name: string;
  lesson_type: 'theory' | 'practice';
  order: number;
  status: LessonStatus;
  /** Content override for the node's short word. NULL → app kind-default (see lessonLabel.ts). */
  label: string | null;
  /** Content override: a lucide icon name. NULL/unknown → app kind-default. */
  icon: string | null;
};

// Legacy types for backward compatibility (will be removed after migration to topic hierarchy)
export type LegacyLessonStatus = 'completed' | 'up-next' | 'locked';

export type LegacyLessonWithStatus = Lesson & {
  status: LegacyLessonStatus;
};

export type LessonListData = LessonWithStatus[];

// Legacy type alias for old components
export type LegacyLessonListData = LegacyLessonWithStatus[];
