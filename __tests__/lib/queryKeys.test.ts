import { queryKeys } from '../../lib/queryKeys';

describe('queryKeys factory', () => {
    it('generates consistent keys for lessons', () => {
        expect(queryKeys.lessons.all).toEqual(['lessons']);
        expect(queryKeys.lessons.list('course-1')).toEqual(['lessons', 'list', { courseId: 'course-1' }]);
        expect(queryKeys.lessons.detail('lesson-1')).toEqual(['lessons', 'detail', 'lesson-1']);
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
});
