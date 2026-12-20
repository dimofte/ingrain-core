#!/usr/bin/env node
/* eslint-env node */
/**
 * Post-build check for the web export (`dist/`), run by `build:web`.
 *
 * Cloudflare Pages does not upload `node_modules` folders, and the SPA fallback then
 * answers the missing files with `index.html` (status 200). So the build fails when:
 * - a file path in dist/ has a `node_modules` or a hidden (dot) folder, or
 * - a `/assets/...` URL referenced from the bundle has no file in dist/.
 */
const fs = require('fs');
const path = require('path');

// Files the host reads itself or that are hidden on purpose.
const ALLOWED_DOT_FILES = new Set(['.well-known']);

function listFiles(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full, base) : [path.relative(base, full)];
  });
}

function findProblems(distDir) {
  const files = listFiles(distDir).map((f) => f.split(path.sep).join('/'));
  const problems = [];

  for (const file of files) {
    const segments = file.split('/');
    if (segments.includes('node_modules')) {
      problems.push(`path has a node_modules folder: ${file}`);
    } else if (segments.some((s) => s.startsWith('.') && !ALLOWED_DOT_FILES.has(s))) {
      problems.push(`path has a hidden (dot) segment: ${file}`);
    }
  }

  const fileSet = new Set(files);
  for (const file of files.filter((f) => /\.(js|css|html)$/.test(f))) {
    const text = fs.readFileSync(path.join(distDir, file), 'utf8');
    for (const match of text.matchAll(/["'(]\/(assets\/[^"')?#\s]+)/g)) {
      if (!fileSet.has(match[1])) {
        problems.push(`${file} references a missing file: /${match[1]}`);
      }
    }
  }

  return [...new Set(problems)];
}

if (require.main === module) {
  const distDir = path.join(process.cwd(), 'dist');
  const problems = findProblems(distDir);
  if (problems.length) {
    console.error(`check-web-dist: ${problems.length} problem(s) in dist/:`);
    for (const p of problems.slice(0, 20)) console.error(`  - ${p}`);
    process.exit(1);
  }
  console.log('check-web-dist: OK');
}

module.exports = { findProblems };
