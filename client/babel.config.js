module.exports = function (api) {
  api.cache(true);
  let plugins = [];

  // Tamagui babel plugin for optimized CSS extraction
  plugins.push([
    '@tamagui/babel-plugin',
    {
      components: ['tamagui'],
      config: './tamagui.config.ts',
    },
  ]);

  plugins.push('react-native-worklets/plugin');
  plugins.push('transform-import-meta');

  return {
    presets: ['babel-preset-expo'],
    plugins,
  };
};
