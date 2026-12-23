/* eslint-env node */
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

// The example app uses this config too.
module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['build/*', 'coverage/*', 'dist/*', 'node_modules/*', '*.min.js'],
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
    // Flat config ignores `/* eslint-env jest */` comments, so declare the Node
    // globals that the config files need.
    files: ['jest.setup.js', 'metro.js', 'metro.config.js', 'web/*.js'],
    languageOptions: {
      globals: { jest: 'readonly', require: 'readonly', __dirname: 'readonly' },
    },
  },
  {
    // Agent skills under the repo root's `skills/` are plain Node ESM scripts (run via
    // `node --test` and the content-seeding skill), not app code — declare the Node
    // globals they use. Listed by hand because `globals` is not a direct dependency.
    // This block applies only to the root `pnpm lint:skills`, which runs ESLint from
    // the repo root with this file as `-c` (then paths are relative to the root).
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
