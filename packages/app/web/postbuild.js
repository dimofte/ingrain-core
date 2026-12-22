#!/usr/bin/env node
/* eslint-env node */
/** Runs after `expo export --platform web`, in the host app's folder. */
const { execFileSync } = require('child_process');
const path = require('path');

for (const script of ['inject-pwa-tags.js', 'check-web-dist.js']) {
  execFileSync(process.execPath, [path.join(__dirname, script)], { stdio: 'inherit' });
}
