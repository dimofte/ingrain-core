/* eslint-env node */
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      'build/*',
      'coverage/*',
      'dist/*',
      'node_modules/*',
      '*.min.js',
      // Separate workspace package with its own ESLint config (`server/eslint.config.js`).
      'server/**',
      // `.claude/worktrees/` holds full checkouts of this repo for agent sessions.
      // Without this, every file is linted twice and each problem is reported once
      // per copy. Same reasoning as `testPathIgnorePatterns` in jest.config.js.
      // Flat-config ignores are relative to this file, so a worktree linting itself
      // is unaffected.
      '.claude/worktrees/**',
    ],
  },
  {
    // The `import` plugin is already registered by eslint-config-expo/flat;
    // re-registering it errors on ESLint 9.39+ ("Cannot redefine plugin").
    rules: {
      'react/display-name': 'off',
      'import/no-unresolved': 'off', // TypeScript handles this
    },
    settings: {
      'import/resolver': {
        typescript: {
          alwaysTryTypes: true,
          project: './tsconfig.json',
        },
      },
    },
  },
  {
    // Flat config ignores `/* eslint-env jest */` comments, so declare the globals the
    // Jest setup file needs.
    files: ['jest.setup.js'],
    languageOptions: {
      globals: { jest: 'readonly', require: 'readonly' },
    },
  },
  {
    // Agent skills under `skills/` are plain Node ESM scripts (run via `node --test`
    // and the content-seeding skill), not app code — declare the Node globals they
    // use. Listed by hand because `globals` is not a direct dependency.
    files: ['skills/**/*.mjs'],
    languageOptions: {
      globals: {
        Buffer: 'readonly',
        console: 'readonly',
        process: 'readonly',
        structuredClone: 'readonly',
        URL: 'readonly',
        TextEncoder: 'readonly',
        TextDecoder: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
      },
    },
  },
]);
