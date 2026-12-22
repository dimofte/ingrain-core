/* eslint-env node */
/** Babel config for a host app: `module.exports = require('@ingrain/app/babel');` */
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [require.resolve('babel-preset-expo')],
    plugins: [
      [
        require.resolve('@tamagui/babel-plugin'),
        { components: ['tamagui'], config: require.resolve('./tamagui.config.ts') },
      ],
      require.resolve('react-native-worklets/plugin'),
      require.resolve('babel-plugin-transform-import-meta'),
    ],
  };
};
