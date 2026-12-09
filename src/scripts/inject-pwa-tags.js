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
    <!-- Google Fonts: Newsreader (display) + Inter (body) -->
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600&display=swap" rel="stylesheet" />

    <!-- PWA Meta Tags -->
    <link rel="manifest" href="/manifest.json" />
    <meta name="description" content="Ingrain: Behavioral Learning - Master emotional intelligence through science-based exercises" />

    <!-- iOS PWA Meta Tags -->
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Ingrain" />
`;

// Check if fonts are already present
const hasFonts = html.includes('fonts.googleapis.com');
const hasPwaTags = html.includes('rel="manifest"');

if (hasFonts && hasPwaTags) {
  console.log('All tags already present in index.html');
  process.exit(0);
}

// If PWA tags present but fonts missing, we need to inject fonts separately
if (hasPwaTags && !hasFonts) {
  const fontTags = `
    <!-- Google Fonts: Newsreader (display) + Inter (body) -->
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600&display=swap" rel="stylesheet" />
`;
  html = html.replace('</head>', `${fontTags}  </head>`);
  fs.writeFileSync(indexPath, html);
  console.log('Google Fonts injected into dist/index.html');
  process.exit(0);
}

// Inject before </head>
html = html.replace('</head>', `${pwaTags}  </head>`);

fs.writeFileSync(indexPath, html);
console.log('PWA tags injected into dist/index.html');
