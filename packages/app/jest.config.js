/* eslint-env node */
const expoPreset = require('jest-expo/jest-preset');

module.exports = {
  preset: 'jest-expo',
  transform: {
    '^.+\\.(m?js|jsx|tsx?)$': 'babel-jest',
  },
  transformIgnorePatterns: [],
  testPathIgnorePatterns: ['<rootDir>/e2e/'],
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
