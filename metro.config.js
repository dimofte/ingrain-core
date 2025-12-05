// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
// eslint-disable-next-line no-undef
const config = getDefaultConfig(__dirname);

// Enable Tamagui CSS extraction for web
config.resolver.sourceExts = [...config.resolver.sourceExts, 'mjs'];

module.exports = config;

