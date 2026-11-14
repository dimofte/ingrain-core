/* eslint-env node */
const expoPreset = require('jest-expo/jest-preset');

module.exports = {
  preset: 'jest-expo',
  transform: {
    '^.+\\.(m?js|jsx|tsx?)$': 'babel-jest',
  },
  transformIgnorePatterns: [],
  // `.claude/worktrees/` holds full checkouts of this repo for agent sessions.
  // Without these, every suite is discovered twice — and the copy under the
  // worktree passes misleadingly, since path-based tests resolve via process.cwd()
  // and end up reading the main checkout's files.
  // Anchored to <rootDir> on purpose: a bare `/\.claude/` also matches a
  // worktree's own absolute path, which would make jest find zero tests when
  // run from inside one.
  testPathIgnorePatterns: ['/e2e/', '<rootDir>/\\.claude/', '<rootDir>/server/'],
  modulePathIgnorePatterns: ['<rootDir>/\\.claude/'],
  // Preserve jest-expo's setupFiles (React Native + Expo env), then add ours
  // (API env, storage mocks). Specifying setupFiles here replaces the preset's, so spread it.
  setupFiles: [...expoPreset.setupFiles, '<rootDir>/jest.setup.js'],
  // Same merge concern: keep jest-expo's mappings (e.g. vector-icons) and
  // override @/ to follow the src/ layout.
  moduleNameMapper: {
    ...expoPreset.moduleNameMapper,
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
