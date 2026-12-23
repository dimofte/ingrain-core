import { configureApp } from '@ingrain/app/configureApp';

// Everything that this app adds to the library: its course. For sign-in and extra UI, see
// docs/core/using-the-library.md.
configureApp({
  course: {
    // The sample course from example/content, unless .env.local names another one.
    id: process.env.EXPO_PUBLIC_COURSE_ID || '92bac5fc-a126-52cb-bdc3-5a71b8b1205d',
    title: process.env.EXPO_PUBLIC_COURSE_TITLE || 'Houseplant Basics',
  },
});

export { default } from '@ingrain/app/screens/RootLayout';
