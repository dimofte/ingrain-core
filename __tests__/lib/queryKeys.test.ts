import { queryKeys } from '../../lib/queryKeys';

describe('queryKeys factory', () => {
  it('generates consistent keys for lessons', () => {
    expect(queryKeys.lessons.all).toEqual(['lessons']);
    expect(queryKeys.lessons.list('course-1')).toEqual(['lessons', 'list', 'course-1']);
    expect(queryKeys.lessons.listWithProgress('course-1', 'user-1')).toEqual([
      'lessons',
      'list',
      'course-1',
      'with-progress',
      'user-1',
    ]);
    expect(queryKeys.lessons.detail('lesson-1')).toEqual(['lessons', 'detail', 'lesson-1']);
    expect(queryKeys.lessons.current('course-1', 'user-1')).toEqual([
      'lessons',
      'current',
      'course-1',
      'user-1',
    ]);
  });

  it('generates consistent keys for courses', () => {
    expect(queryKeys.courses.all).toEqual(['courses']);
    expect(queryKeys.courses.list()).toEqual(['courses', 'list']);
    expect(queryKeys.courses.detail('course-1')).toEqual(['courses', 'detail', 'course-1']);
  });

  it('generates consistent keys for user', () => {
    expect(queryKeys.user.all).toEqual(['user']);
    expect(queryKeys.user.profile('user-1')).toEqual(['user', 'profile', 'user-1']);
    expect(queryKeys.user.progress('user-1')).toEqual(['user', 'progress', 'user-1']);
  });

  it('generates consistent keys for dashboard and progress', () => {
    expect(queryKeys.dashboard.overview('user-1')).toEqual(['dashboard', 'overview', 'user-1']);
    expect(queryKeys.progress.user('user-1')).toEqual(['progress', 'user', 'user-1']);
    expect(queryKeys.progress.stats('course-1', 'user-1')).toEqual([
      'progress',
      'stats',
      'course-1',
      'user-1',
    ]);
  });
});
