import type { Tables } from './database';
import type { TopicWithLessons } from './topic';

export type Section = Tables<'sections'>;

export type SectionStatus = 'complete' | 'current' | 'locked';

export type SectionWithTopics = Section & {
  status: SectionStatus;
  topics: TopicWithLessons[];
};
