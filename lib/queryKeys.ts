export const queryKeys = {
    lessons: {
        all: ['lessons'] as const,
        list: (courseId: string) => [...queryKeys.lessons.all, 'list', { courseId }] as const,
        detail: (lessonId: string) => [...queryKeys.lessons.all, 'detail', lessonId] as const,
    },
    courses: {
        all: ['courses'] as const,
        list: () => [...queryKeys.courses.all, 'list'] as const,
        detail: (courseId: string) => [...queryKeys.courses.all, 'detail', courseId] as const,
    },
    user: {
        all: ['user'] as const,
        profile: (userId: string) => [...queryKeys.user.all, 'profile', userId] as const,
        progress: (userId: string) => [...queryKeys.user.all, 'progress', userId] as const,
        streaks: (userId: string) => [...queryKeys.user.all, 'streaks', userId] as const,
    },
};
