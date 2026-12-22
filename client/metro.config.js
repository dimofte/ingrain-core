// Learn more https://docs.expo.io/guides/customizing-metro
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */

const config = getDefaultConfig(__dirname);

// Enable Tamagui CSS extraction for web (requires mjs)
config.resolver.sourceExts = [...config.resolver.sourceExts, 'mjs'];
// Self-hosted web fonts (src/lib/webFonts.web.ts).
config.resolver.assetExts = [...config.resolver.assetExts, 'woff2'];

// Exported asset paths must not contain `node_modules` (Cloudflare Pages skips it).
config.transformer.assetPlugins = [
  ...(config.transformer.assetPlugins ?? []),
  path.join(__dirname, 'src/scripts/metro-asset-paths-plugin.js'),
];

// Expo adds every workspace package to Metro's watch folders. Keep the Fastify API
// workspace (`../server/`) out of the Metro crawl and resolution, anchored to its
// absolute path so `src/**/server/` paths are unaffected.
const serverDir = path.join(__dirname, '..', 'server').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
config.resolver.blockList = [].concat(
  config.resolver.blockList ?? [],
  new RegExp(`^${serverDir}/.*`),
  new RegExp(`^${__dirname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/\\.env(\\..*)?$`)
);

// Force resolution of 'zustand' to CommonJS (cjs) files
// This avoids the 'import.meta' syntax error in Metro web bundling
// caused by Metro picking up the ESM (.mjs) build of Zustand by default.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'zustand' || moduleName.startsWith('zustand/')) {
    try {
      const resolvedPath = require.resolve(moduleName);
      if (resolvedPath) {
        return {
          filePath: resolvedPath,
          type: 'sourceFile',
        };
      }
    } catch (_e) {
      // Fallback to standard resolution if require.resolve fails (e.g. invalid subpath)
    }
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
