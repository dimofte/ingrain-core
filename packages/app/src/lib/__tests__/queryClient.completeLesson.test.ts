jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('@/lib/setupOnlineManager', () => ({ setupOnlineManager: jest.fn() }));
jest.mock('@/lib/api/lessons', () => ({ completeLesson: jest.fn() }));

import { queryClient } from '@/lib/queryClient';
import { queryKeys } from '@/lib/queryKeys';
import type { SectionWithTopics } from '@/types/section';

const lesson = (id: string, status: 'complete' | 'current' | 'locked') => ({
  id,
  topic_id: 't1',
  name: id,
  lesson_type: 'theory' as const,
  order: 1,
  status,
  label: null,
  icon: null,
  pacing: 'none' as const,
});

const structure = (): SectionWithTopics[] => [
  {
    id: 's1',
    course_id: 'c1',
    name: 'S1',
    description: null,
    section_order: 1,
    created_at: null,
    status: 'current',
    topics: [
      {
        id: 't1',
        section_id: 's1',
        name: 'T1',
        description: null,
        order: 1,
        created_at: null,
        status: 'active',
        lessons: [lesson('l1', 'complete'), lesson('l2', 'current')],
      },
    ],
  } as SectionWithTopics,
];

describe('completeLesson onMutate replay guard', () => {
  const userId = 'u1';
  const courseId = 'c1';
  const localDate = '2026-11-08';
  const run = async (lessonId: string) => {
    const onMutate = queryClient.getMutationDefaults(queryKeys.mutations.completeLesson())
      ?.onMutate as (v: unknown) => Promise<unknown>;
    await onMutate({ userId, courseId, lessonId, localDate });
  };

  beforeEach(() => {
    queryClient.clear();
    queryClient.setQueryData(queryKeys.courses.structure(courseId, userId), structure());
    queryClient.setQueryData(queryKeys.progress.completedToday(userId, localDate), ['x']);
  });

  it('does not add an already-complete lesson to completedToday', async () => {
    await run('l1');
    expect(queryClient.getQueryData(queryKeys.progress.completedToday(userId, localDate))).toEqual([
      'x',
    ]);
  });

  it('adds a not-yet-complete lesson to completedToday', async () => {
    await run('l2');
    expect(queryClient.getQueryData(queryKeys.progress.completedToday(userId, localDate))).toEqual([
      'x',
      'l2',
    ]);
  });
});
