/**
 * Route constants for Expo Router
 *
 * Provides typed route paths for navigation throughout the app.
 * Using these constants ensures type safety and reduces hard-coded strings.
 */

// Root routes
export const ROOT = '/';

// Auth routes (route group: (auth))
export const AUTH_ROUTES = {
  LOGIN: '/(auth)/login',
  SIGNUP: '/(auth)/signup',
  ONBOARDING: '/(auth)/onboarding',
} as const;

// Tab routes (route group: (tabs))
export const TAB_ROUTES = {
  DASHBOARD: '/(tabs)',
  COURSE_LIST: '/(tabs)/course',
  COURSE_DETAIL: (courseId: string) => `/(tabs)/course/${courseId}`,
  LESSON_LIST: '/(tabs)/lessons',
  LESSON_CONTENT: (lessonId: string) => `/(tabs)/lessons/${lessonId}`,
  PRACTICE: '/(tabs)/practice',
  PROFILE: '/(tabs)/profile',
} as const;

// Route param types
export type RouteParams = {
  '/': undefined;
  '/(auth)/login': undefined;
  '/(auth)/signup': undefined;
  '/(auth)/onboarding': undefined;
  '/(tabs)': undefined;
  '/(tabs)/course': undefined;
  '/(tabs)/course/[courseId]': { courseId: string };
  '/(tabs)/lessons': undefined;
  '/(tabs)/lessons/[id]': { id: string };
  '/(tabs)/practice': undefined;
  '/(tabs)/profile': undefined;
};

// Helper type for extracting route paths
export type AppRoute = keyof RouteParams;

// Navigation helper functions
export const Routes = {
  ...AUTH_ROUTES,
  ...TAB_ROUTES,
  ROOT,
} as const;
