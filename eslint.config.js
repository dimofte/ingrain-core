/* eslint-env node */
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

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
    // Flat config ignores `/* eslint-env jest */` comments, so declare the globals the
    // Jest setup file needs.
    files: ['jest.setup.js'],
    languageOptions: {
      globals: { jest: 'readonly', require: 'readonly' },
    },
  },
]);
