import { create } from 'zustand';

interface LessonProgress {
    lessonId: string;
    currentScreenIndex: number;
    completedScreens: string[];
    failedExercises: string[];
    startedAt: string;
}

interface OfflineMutation {
    id: string;
    type: 'COMPLETE_LESSON' | 'COMPLETE_SCREEN';
    payload: Record<string, unknown>;
    createdAt: string;
}

interface ProgressState {
    // Current lesson session
    currentLesson: LessonProgress | null;

    // Completed lessons cache
    completedLessons: Set<string>;

    // Offline mutation queue
    offlineQueue: OfflineMutation[];

    // Actions
    startLesson: (lessonId: string) => void;
    markScreenComplete: (screenId: string) => void;
    markExerciseFailed: (screenId: string) => void;
    completeLesson: () => void;
    clearCurrentLesson: () => void;

    // Offline queue
    addToOfflineQueue: (mutation: Omit<OfflineMutation, 'id' | 'createdAt'>) => void;
    removeFromOfflineQueue: (id: string) => void;
    clearOfflineQueue: () => void;
}

/**
 * Progress Store
 * Per architecture docs: useProgressStore manages lesson progress
 */
export const useProgressStore = create<ProgressState>((set, get) => ({
    currentLesson: null,
    completedLessons: new Set(),
    offlineQueue: [],

    startLesson: (lessonId) =>
        set({
            currentLesson: {
                lessonId,
                currentScreenIndex: 0,
                completedScreens: [],
                failedExercises: [],
                startedAt: new Date().toISOString(),
            },
        }),

    markScreenComplete: (screenId) =>
        set((state) => {
            if (!state.currentLesson) return state;
            if (state.currentLesson.completedScreens.includes(screenId)) return state;
            return {
                currentLesson: {
                    ...state.currentLesson,
                    completedScreens: [...state.currentLesson.completedScreens, screenId],
                    currentScreenIndex: state.currentLesson.currentScreenIndex + 1,
                },
            };
        }),

    markExerciseFailed: (screenId) =>
        set((state) => {
            if (!state.currentLesson) return state;
            if (state.currentLesson.failedExercises.includes(screenId)) return state;
            return {
                currentLesson: {
                    ...state.currentLesson,
                    failedExercises: [...state.currentLesson.failedExercises, screenId],
                },
            };
        }),

    completeLesson: () =>
        set((state) => {
            if (!state.currentLesson) return state;
            const newCompleted = new Set(state.completedLessons);
            newCompleted.add(state.currentLesson.lessonId);
            return {
                completedLessons: newCompleted,
                currentLesson: null,
            };
        }),

    clearCurrentLesson: () => set({ currentLesson: null }),

    addToOfflineQueue: (mutation) =>
        set((state) => ({
            offlineQueue: [
                ...state.offlineQueue,
                {
                    ...mutation,
                    id: crypto.randomUUID(),
                    createdAt: new Date().toISOString(),
                },
            ],
        })),

    removeFromOfflineQueue: (id) =>
        set((state) => ({
            offlineQueue: state.offlineQueue.filter((m) => m.id !== id),
        })),

    clearOfflineQueue: () => set({ offlineQueue: [] }),
}));
