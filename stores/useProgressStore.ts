import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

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
 * Progress Store - Uses Immer (nested state)
 * Per architecture docs: useProgressStore uses Immer middleware
 */
export const useProgressStore = create<ProgressState>()(
    immer((set) => ({
        currentLesson: null,
        completedLessons: new Set(),
        offlineQueue: [],

        startLesson: (lessonId) =>
            set((state) => {
                state.currentLesson = {
                    lessonId,
                    currentScreenIndex: 0,
                    completedScreens: [],
                    failedExercises: [],
                    startedAt: new Date().toISOString(),
                };
            }),

        markScreenComplete: (screenId) =>
            set((state) => {
                if (state.currentLesson && !state.currentLesson.completedScreens.includes(screenId)) {
                    state.currentLesson.completedScreens.push(screenId);
                    state.currentLesson.currentScreenIndex++;
                }
            }),

        markExerciseFailed: (screenId) =>
            set((state) => {
                if (state.currentLesson && !state.currentLesson.failedExercises.includes(screenId)) {
                    state.currentLesson.failedExercises.push(screenId);
                }
            }),

        completeLesson: () =>
            set((state) => {
                if (state.currentLesson) {
                    state.completedLessons.add(state.currentLesson.lessonId);
                    state.currentLesson = null;
                }
            }),

        clearCurrentLesson: () =>
            set((state) => {
                state.currentLesson = null;
            }),

        addToOfflineQueue: (mutation) =>
            set((state) => {
                state.offlineQueue.push({
                    ...mutation,
                    id: crypto.randomUUID(),
                    createdAt: new Date().toISOString(),
                });
            }),

        removeFromOfflineQueue: (id) =>
            set((state) => {
                state.offlineQueue = state.offlineQueue.filter((m) => m.id !== id);
            }),

        clearOfflineQueue: () =>
            set((state) => {
                state.offlineQueue = [];
            }),
    }))
);
