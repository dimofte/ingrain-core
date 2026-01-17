/* eslint-env node */
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const importPlugin = require('eslint-plugin-import');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['build/*', 'coverage/*', 'dist/*', 'node_modules/*', '*.min.js'],
  },
  {
    plugins: {
      import: importPlugin,
    },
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
]);
