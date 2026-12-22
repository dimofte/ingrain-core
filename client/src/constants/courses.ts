// The course the app shows (dashboard + lesson list). The default is the sample course from
// `content/`. Set both variables at build time to show another one.
export const COURSE_ID =
  process.env.EXPO_PUBLIC_COURSE_ID || '92bac5fc-a126-52cb-bdc3-5a71b8b1205d';
export const COURSE_TITLE = process.env.EXPO_PUBLIC_COURSE_TITLE || 'Houseplant Basics';
