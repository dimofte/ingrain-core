export const queryKeys = {
  auth: {
    providers: () => ['auth', 'providers'] as const,
  },
  dashboard: {
    overview: (userId: string | undefined) => ['dashboard', 'overview', userId] as const,
  },
  lessons: {
    all: ['lessons'] as const,
    list: (courseId: string) => [...queryKeys.lessons.all, 'list', courseId] as const,
    listWithProgress: (courseId: string, userId: string | undefined) =>
      [...queryKeys.lessons.all, 'list', courseId, 'with-progress', userId] as const,
    detail: (lessonId: string) => [...queryKeys.lessons.all, 'detail', lessonId] as const,
    current: (courseId: string, userId: string | undefined) =>
      [...queryKeys.lessons.all, 'current', courseId, userId] as const,
  },
  courses: {
    all: ['courses'] as const,
    list: () => [...queryKeys.courses.all, 'list'] as const,
    detail: (courseId: string) => [...queryKeys.courses.all, 'detail', courseId] as const,
    structure: (courseId: string, userId: string | undefined) =>
      [...queryKeys.courses.all, 'structure', courseId, userId] as const,
  },
  topics: {
    all: ['topics'] as const,
    bySection: (sectionId: string) => [...queryKeys.topics.all, 'bySection', sectionId] as const,
    current: (courseId: string, userId: string | undefined) =>
      [...queryKeys.topics.all, 'current', courseId, userId] as const,
  },
  progress: {
    user: (userId: string | undefined) => ['progress', 'user', userId] as const,
    stats: (courseId: string, userId: string | undefined) =>
      ['progress', 'stats', courseId, userId] as const,
    isFirstTime: (userId: string | undefined) => ['progress', 'isFirstTime', userId] as const,
    /** Lessons completed on the user's local `date` (YYYY-MM-DD) — drives primer pacing. */
    completedToday: (userId: string | undefined, date: string) =>
      ['progress', 'completedToday', userId, date] as const,
    activeDays: (userId: string | undefined) => ['progress', 'activeDays', userId] as const,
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
  quests: {
    all: ['quests'] as const,
    active: (userId: string | undefined) => [...queryKeys.quests.all, 'active', userId] as const,
    catalog: (userId: string | undefined) => [...queryKeys.quests.all, 'catalog', userId] as const,
  },
  mistakes: {
    all: ['mistakes'] as const,
    eligible: (userId: string, lessonId: string) =>
      [...queryKeys.mistakes.all, 'eligible', userId, lessonId] as const,
    byUser: (userId: string) => [...queryKeys.mistakes.all, 'user', userId] as const,
  },
  mutations: {
    completeLesson: () => ['mutations', 'completeLesson'] as const,
    addQuest: () => ['mutations', 'addQuest'] as const,
    pauseQuest: () => ['mutations', 'pauseQuest'] as const,
    archiveQuest: () => ['mutations', 'archiveQuest'] as const,
    unarchiveQuest: () => ['mutations', 'unarchiveQuest'] as const,
    repeatQuest: () => ['mutations', 'repeatQuest'] as const,
    logQuestRep: () => ['mutations', 'logQuestRep'] as const,
    undoLastRep: () => ['mutations', 'undoLastRep'] as const,
  },
};
