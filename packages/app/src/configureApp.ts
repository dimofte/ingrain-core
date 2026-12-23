import type { ComponentType, PropsWithChildren } from 'react';
import { setRequestHeaders, setUnauthorizedHandler } from '@/lib/api/http';
import { useUserStore } from '@/stores/useUserStore';

/**
 * Accounts for the app. Core has none: it runs on one local profile. A host app with sign-in
 * passes its own identity and calls `useUserStore.getState().setUser(...)` when a user signs in
 * or out. Only the user id reaches core.
 */
export interface AppIdentity {
  /** Wraps every screen. Restores the session and redirects to the host's sign-in screens. */
  Gate: ComponentType<PropsWithChildren>;
  /** Card at the top of Settings, in place of the "Local profile" card. */
  AccountCard: ComponentType;
  /** Headers for each API request, e.g. `Authorization`. */
  getHeaders: () => Promise<Record<string, string>>;
  /** Runs once when the API answers 401. */
  onUnauthorized: () => void | Promise<void>;
}

/** The lesson screen that is on view. */
export interface LessonScreenRef {
  screenId: string;
  lessonId: string;
  courseId: string;
  screenOrder: number;
}

/** Places where a host app can add its own UI. */
export interface AppSlots {
  /** Right end of the lesson header. Not shown on repeated exercises. */
  LessonHeaderAction?: ComponentType<{ screen: LessonScreenRef }>;
  /** Above the whole lesson, e.g. for a sheet that the header action opens. */
  LessonOverlay?: ComponentType<{ screen: LessonScreenRef }>;
}

/** The course that the dashboard and the lesson list show. */
export interface AppCourse {
  /** `courses.id` in the database. */
  id: string;
  title: string;
}

export interface AppOptions {
  course: AppCourse;
  identity?: AppIdentity;
  slots?: AppSlots;
}

let options: AppOptions | null = null;

/** Call it once, at module level in the root layout file, before the first render. */
export function configureApp(next: AppOptions): void {
  if (!next.course?.id || !next.course.title) {
    throw new Error('configureApp: `course` needs an `id` and a `title`');
  }
  options = next;
  setRequestHeaders(next.identity?.getHeaders ?? null);
  setUnauthorizedHandler(next.identity?.onUnauthorized ?? null);
  if (next.identity) {
    // No local profile: the host's Gate decides who the user is.
    useUserStore.getState().setUser(null);
    useUserStore.getState().setLoading(true);
  }
}

export function appOptions(): AppOptions {
  if (!options) throw new Error('Call configureApp({ course }) before the first render');
  return options;
}
