import { create } from 'zustand';

/** Identity of the screen the user is currently viewing, for attaching feedback. */
export interface ScreenFeedbackContext {
  screenId: string;
  lessonId: string;
  screenOrder: number;
}

interface FeedbackSheetState {
  /** Whether the "Report a problem" sheet is visible. */
  isOpen: boolean;
  /** Current screen identity (null on review/retry screens — hides the flag). */
  screenContext: ScreenFeedbackContext | null;
  open: () => void;
  close: () => void;
  setScreenContext: (ctx: ScreenFeedbackContext | null) => void;
}

/**
 * Lightweight store for the lesson feedback sheet. LessonPlayer owns the
 * current screen and keeps `screenContext` in sync; the flag button (in the
 * shared header) calls `open()`, and the sheet reads `screenContext` on submit.
 */
export const useFeedbackSheetStore = create<FeedbackSheetState>((set) => ({
  isOpen: false,
  screenContext: null,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  setScreenContext: (screenContext) => set({ screenContext }),
}));
