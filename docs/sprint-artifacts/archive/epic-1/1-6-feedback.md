## First iteration feedback

 1. Serve the build locally

  *TODOs:*
  - pnpm dlx serve dist -l 3000 (or npx serve dist -l 3000).
  - Open http://localhost:3000.

  *Result:*
  All good!

  2. Lighthouse PWA audit (target ≥90)

  *TODOs:*
  - In Chrome, DevTools → Lighthouse → "PWA" category → Generate report against http://localhost:3000.
  - Record the score; fix if below 90.

  *Result:*
  Could not see PWA category in Lighthouse report!

  3. Add-to-Home-Screen / Installable prompt

  *TODOs:*
  - Chrome desktop: Click "Install app" (omnibox icon) and confirm it installs.
  - Android Chrome: open http://localhost:3000 → wait for "Add to Home screen" banner or use menu → "Add to Home screen". Confirm app installs/launches standalone.

  *Result:*
  Chrome desktop: no "install app" omnibox icon.
  Brave android: could see "add to home page" in the menu. App icon shows on the home screen, but no offline mode


  4. Offline fallback verification

  *TODOs:*
  - With the site loaded, open DevTools → Application → Service Workers; confirm sw.js is registered and active.
  - In DevTools Network tab, set "Offline" → refresh. You should see the branded offline page (from offline.html).
  - Switch back to "Online" afterward.

  *Result:*
  sw.js looks registered.
  When set to offline, the page is not redirected to offline.html, I can see the normal generic "no internet" page (both mobile and desktop)

---

## Second iteration fixes (2025-12-11)

**Root causes identified:**
1. Missing PWA meta tags in index.html - Expo Metro bundler (SPA mode) doesn't inject manifest link automatically
2. Service worker caching strategy was too minimal

**Fixes applied:**
1. Created `scripts/inject-pwa-tags.js` post-build script that injects:
   - `<link rel="manifest" href="/manifest.json" />`
   - `<link rel="apple-touch-icon" href="/apple-touch-icon.png" />`
   - `<meta name="apple-mobile-web-app-capable" content="yes" />`
   - `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />`
   - `<meta name="apple-mobile-web-app-title" content="eql" />`
   - `<meta name="description" content="..." />`

2. Added `build:web` npm script: `expo export --platform web && node scripts/inject-pwa-tags.js`

3. Improved service worker (`public/sw.js`):
   - Cache version bumped to v2 (forces browser update)
   - Better async/await offline fallback handling
   - Cache-first strategy for static assets (.js, .css, .png, etc.)
   - Pre-caches icons for offline use

**Re-test instructions:**
```bash
# Build with PWA injection
pnpm build:web

# Serve locally
pnpm dlx serve dist -l 3000
```

Then repeat tests 2-4 above.

**Expected results after fix:**
- Lighthouse should now show PWA category (because manifest link is present)
- Chrome should show "Install app" button (manifest + service worker + HTTPS/localhost)
- Offline mode should show branded offline.html page