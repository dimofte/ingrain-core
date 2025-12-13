#!/usr/bin/env node
/* eslint-env node */
/**
 * Post-build script to inject PWA meta tags into dist/index.html
 * Required because Expo's Metro bundler (SPA mode) doesn't use +html.tsx
 */

const fs = require('fs');
const path = require('path');

const indexPath = path.join(process.cwd(), 'dist', 'index.html');

if (!fs.existsSync(indexPath)) {
  console.error('Error: dist/index.html not found. Run expo export first.');
  process.exit(1);
}

let html = fs.readFileSync(indexPath, 'utf8');

// PWA tags to inject into <head>
const pwaTags = `
    <!-- PWA Meta Tags -->
    <link rel="manifest" href="/manifest.json" />
    <meta name="description" content="eql: Behavioral Learning - Master emotional intelligence through science-based exercises" />

    <!-- iOS PWA Meta Tags -->
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="eql" />
`;

// Check if already injected
if (html.includes('rel="manifest"')) {
  console.log('PWA tags already present in index.html');
  process.exit(0);
}

// Inject before </head>
html = html.replace('</head>', `${pwaTags}  </head>`);

fs.writeFileSync(indexPath, html);
console.log('PWA tags injected into dist/index.html');
