#!/usr/bin/env node
/* eslint-env node */
/**
 * Post-build script: adds the PWA meta tags and the font preloads to dist/index.html.
 * Expo's Metro bundler does not use +html.tsx in single-page mode.
 */
const fs = require('fs');
const path = require('path');

const PRELOADED_FONT = /(inter|newsreader)-latin-wght-normal\.[^/]*woff2$/;

/** Root-relative URLs of the latin font files in the export. */
function fontUrls(distDir) {
  const assets = path.join(distDir, 'assets');
  if (!fs.existsSync(assets)) return [];
  return fs
    .readdirSync(assets, { recursive: true })
    .map((file) => file.split(path.sep).join('/'))
    .filter((file) => PRELOADED_FONT.test(file))
    .sort()
    .map((file) => encodeURI(`/assets/${file}`));
}

function injectTags(html, fonts) {
  if (html.includes('rel="manifest"')) return html;
  const preloads = fonts
    .map(
      (url) => `    <link rel="preload" href="${url}" as="font" type="font/woff2" crossorigin />`
    )
    .join('\n');
  const tags = `
${preloads}

    <!-- PWA Meta Tags -->
    <link rel="manifest" href="/manifest.json" />
    <meta name="description" content="Short lessons, exercises and daily practice" />

    <!-- iOS PWA Meta Tags -->
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Ingrain" />
`;
  return html.replace('</head>', `${tags}  </head>`);
}

if (require.main === module) {
  const distDir = path.join(process.cwd(), 'dist');
  const indexPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    console.error('Error: dist/index.html not found. Run expo export first.');
    process.exit(1);
  }
  const fonts = fontUrls(distDir);
  if (fonts.length !== 2) {
    console.error(`Error: expected 2 latin font files in dist/assets, found ${fonts.length}.`);
    process.exit(1);
  }
  fs.writeFileSync(indexPath, injectTags(fs.readFileSync(indexPath, 'utf8'), fonts));
  console.log('PWA tags and font preloads injected into dist/index.html');
}

module.exports = { injectTags };
