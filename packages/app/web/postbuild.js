#!/usr/bin/env node
/* eslint-env node */
/** Runs after `expo export --platform web`, in the host app's folder. */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// The font licence (SIL OFL) must go with the font files.
const licenses = path.join(process.cwd(), 'dist', 'licenses');
fs.mkdirSync(licenses, { recursive: true });
for (const font of ['inter', 'newsreader']) {
  const source = path.dirname(require.resolve(`@fontsource-variable/${font}/package.json`));
  fs.copyFileSync(path.join(source, 'LICENSE'), path.join(licenses, `${font}-font.txt`));
}

for (const script of ['inject-pwa-tags.js', 'check-web-dist.js']) {
  execFileSync(process.execPath, [path.join(__dirname, script)], { stdio: 'inherit' });
}
