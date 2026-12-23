/* eslint-env node */
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withIngrainApp } = require('@ingrain/app/metro');

const config = withIngrainApp(getDefaultConfig(__dirname));

// Expo watches every workspace package. Keep the API packages and the env files out.
const escape = (dir) => dir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const root = path.resolve(__dirname, '../..');
config.resolver.blockList = [].concat(
  config.resolver.blockList ?? [],
  new RegExp(`^${escape(path.join(root, 'packages/api'))}/.*`),
  new RegExp(`^${escape(path.join(root, 'example/server'))}/.*`),
  new RegExp(`^${escape(__dirname)}/\\.env(\\..*)?$`)
);

module.exports = config;
