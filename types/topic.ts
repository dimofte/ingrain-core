import type { Tables } from './database';
import type { LessonWithStatus } from './lesson';

export type Topic = Tables<'topics'>;

export type TopicStatus = 'completed' | 'active' | 'locked';

export type TopicWithLessons = Topic & {
  status: TopicStatus;
  lessons: LessonWithStatus[];
};
