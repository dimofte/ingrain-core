/* eslint-env node */
// Modules that build the API base URL at import time (lib/api/http.ts)
// need a value under Jest. Unit tests mock fetch; nothing listens on this address.
process.env.EXPO_PUBLIC_API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

// AsyncStorage's native module is null under Jest, so any module importing it throws at
// import time — even one whose tested logic is pure. Use the package's official mock.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Reanimated/Gesture Handler are used by the ordering exercise. Reanimated's Jest
// setup installs the worklet shims; Gesture Handler's makes GestureDetector render
// as a plain view under test.
require('react-native-reanimated').setUpTests?.();
require('react-native-gesture-handler/jestSetup');

// Components read the host's options, so give them a course as a host app does.
require('./src/configureApp').configureApp({ course: { id: 'test-course', title: 'Test course' } });

// Queries stay in the cache for 72 h, and each one has a timer for that. A timer that is still
// open keeps Jest running when all tests share one process, as on a CI machine with two cores.
require('@tanstack/react-query').timeoutManager.setTimeoutProvider({
  setTimeout: (callback, delay) => {
    const timer = setTimeout(callback, delay);
    timer?.unref?.();
    return timer;
  },
  clearTimeout: (timer) => clearTimeout(timer),
  setInterval: (callback, delay) => {
    const timer = setInterval(callback, delay);
    timer?.unref?.();
    return timer;
  },
  clearInterval: (timer) => clearInterval(timer),
});
