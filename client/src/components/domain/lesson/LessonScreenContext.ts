import { createContext } from 'react';
import type { LessonScreenRef } from '@/configureApp';

/** The regular screen on view, for the host app's slots. Null on repeated exercises. */
export const LessonScreenContext = createContext<LessonScreenRef | null>(null);
