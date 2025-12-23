import type { Tables } from './database';

export type Lesson = Tables<'lessons'>;

export type LessonStatus = 'completed' | 'up-next' | 'locked';

export type LessonWithStatus = Lesson & {
  status: LessonStatus;
};

export type LessonListData = LessonWithStatus[];
