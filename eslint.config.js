/* eslint-env node */
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['build/*', 'coverage/*', 'dist/*', 'node_modules/*', '*.min.js'],
  },
  {
    rules: {
      'react/display-name': 'off',
    },
  },
]);
