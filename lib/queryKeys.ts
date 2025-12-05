/**
 * Query Key Factory - REQUIRED pattern per architecture docs.
 * All React Query keys must use this factory for consistency.
 */
export const queryKeys = {
    // Lessons
    lessons: {
        all: ['lessons'] as const,
        list: (courseId: string) => ['lessons', 'list', { courseId }] as const,
        detail: (lessonId: string) => ['lessons', 'detail', lessonId] as const,
    },

    // Courses
    courses: {
        all: ['courses'] as const,
        detail: (courseId: string) => ['courses', 'detail', courseId] as const,
        sections: (courseId: string) => ['courses', 'sections', courseId] as const,
    },

    // User data
    user: {
        profile: (userId: string) => ['user', 'profile', userId] as const,
        progress: (userId: string) => ['user', 'progress', userId] as const,
        streak: (userId: string) => ['user', 'streak', userId] as const,
    },

    // Homework / Practice
    homework: {
        all: (userId: string) => ['homework', userId] as const,
        active: (userId: string) => ['homework', 'active', userId] as const,
    },
} as const;
