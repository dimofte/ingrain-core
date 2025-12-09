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
    screens: {
        all: ['screens'] as const,
        byLesson: (lessonId: string) => [...queryKeys.screens.all, 'byLesson', lessonId] as const,
    },
    practice: {
        all: ['practice'] as const,
        active: (userId: string) => [...queryKeys.practice.all, 'active', userId] as const,
        suggestions: (userId: string) => [...queryKeys.practice.all, 'suggestions', userId] as const,
        history: (userId: string) => [...queryKeys.practice.all, 'history', userId] as const,
    },
};
