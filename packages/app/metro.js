/* eslint-env node */
const path = require('path');

/**
 * Adds what the app package needs to a host app's Metro config:
 * `module.exports = withIngrainApp(getDefaultConfig(__dirname));`
 */
function withIngrainApp(config) {
  // Tamagui's CSS extraction for web needs mjs.
  config.resolver.sourceExts = [...config.resolver.sourceExts, 'mjs'];
  // Self-hosted web fonts (src/lib/webFonts.web.ts).
  config.resolver.assetExts = [...config.resolver.assetExts, 'woff2'];

  // Exported asset paths must not contain `node_modules` (Cloudflare Pages skips it).
  config.transformer.assetPlugins = [
    ...(config.transformer.assetPlugins ?? []),
    path.join(__dirname, 'web/metro-asset-paths-plugin.js'),
  ];

  // Metro picks the ESM build of Zustand, which contains `import.meta`; the web bundle cannot
  // run that. Use the CommonJS files.
  const { resolveRequest } = config.resolver;
  config.resolver.resolveRequest = (context, moduleName, platform) => {
    if (moduleName === 'zustand' || moduleName.startsWith('zustand/')) {
      return { filePath: require.resolve(moduleName), type: 'sourceFile' };
    }
    return (resolveRequest ?? context.resolveRequest)(context, moduleName, platform);
  };

  return config;
}

module.exports = { withIngrainApp };
