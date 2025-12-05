// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
// eslint-disable-next-line no-undef
const config = getDefaultConfig(__dirname);

// Enable Tamagui CSS extraction for web (requires mjs)
config.resolver.sourceExts = [...config.resolver.sourceExts, 'mjs'];

// Force resolution of 'zustand' to CommonJS (cjs) files
// This avoids the 'import.meta' syntax error in Metro web bundling
// caused by Metro picking up the ESM (.mjs) build of Zustand by default.
config.resolver.resolveRequest = (context, moduleName, platform) => {
    if (
        moduleName === 'zustand' ||
        moduleName.startsWith('zustand/')
    ) {
        try {
            const resolvedPath = require.resolve(moduleName);
            if (resolvedPath) {
                return {
                    filePath: resolvedPath,
                    type: 'sourceFile',
                };
            }
        } catch (e) {
            // Fallback to standard resolution if require.resolve fails (e.g. invalid subpath)
        }
    }
    return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
