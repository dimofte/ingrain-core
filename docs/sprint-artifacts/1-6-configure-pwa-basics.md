# Story 1.6: Configure PWA and Cloudflare Pages

Status: in-progress
Epic: 1 - Project Foundation & Infrastructure
Story Key: 1-6-configure-pwa-basics

---

## Story

As a developer,
I want to set up Progressive Web App capabilities and Cloudflare Pages hosting,
So that users can install the app, access it offline, and have fast global delivery.

---

## Acceptance Criteria

1. **Given** the web build is working
   **When** I configure PWA settings
   **Then** `public/manifest.json` is created with app metadata and Sunset Coral theme (#FF6B6B)

2. **Given** the app is running in the browser
   **When** I check the application tab
   **Then** Service worker is registered for offline support

3. **Given** the PWA config is set
   **When** I build the project
   **Then** App icons are correctly generated/configured for all sizes (192x192, 512x512, apple-touch-icon 180x180)

4. **Given** I am deploying to Cloudflare Pages
   **When** I configure hosting
   **Then** `public/_headers` and `public/_redirects` files are created for Cloudflare Pages

5. **Given** the `_headers` file exists
   **When** I inspect the headers
   **Then** Cache-Control headers are configured for static assets (long cache) and HTML (no cache)

6. **Given** the `_headers` file exists
   **When** I inspect security headers
   **Then** Security headers (CSP, X-Frame-Options) are defined including Supabase domain allowances

7. **Given** I am on a mobile browser
   **When** I access the site
   **Then** "Add to Home Screen" prompt works (or installable badge appears)

8. **Given** the implementation is complete
   **When** I run Lighthouse PWA audit
   **Then** PWA installability score is ≥90 and all core PWA checks pass

9. **Given** the user is offline
   **When** they try to access the app
   **Then** They see a branded offline fallback page indicating no connection

---

## Tasks / Subtasks

- [x] **Task 1: Create PWA Icon Assets** (AC: #3)
  - [x] 1.1 Create `public/icons/` directory
  - [x] 1.2 Resize `assets/icon.png` to create `icon-192.png` (192x192)
  - [x] 1.3 Resize `assets/icon.png` to create `icon-512.png` (512x512)
  - [x] 1.4 Create `apple-touch-icon.png` (180x180) for iOS
  - [x] 1.5 Optionally create maskable icon variants for Android adaptive icons

- [x] **Task 2: Configure PWA Manifest** (AC: #1, #3)
  - [x] 2.1 Create `public/manifest.json` with app details (see Dev Notes)
  - [x] 2.2 Configure theme color (#FF6B6B) and background (#151515)
  - [x] 2.3 Update `app.json` web config to inject manifest link into generated HTML

- [ ] **Task 3: Configure Service Worker** (AC: #2, #7, #9)
  - [x] 3.1 Create `public/sw.js` service worker file with caching strategy
  - [x] 3.2 Create `public/offline.html` branded offline fallback page
  - [x] 3.3 Add service worker registration code in `app/_layout.tsx` (web only)
  - [ ] 3.4 Test offline fallback by disabling network in DevTools

- [x] **Task 4: Configure Cloudflare Pages** (AC: #4, #5, #6)
  - [x] 4.1 Create `public/_headers` file with security and cache headers
  - [x] 4.2 Create `public/_redirects` file for SPA routing fallback
  - [x] 4.3 Add complete CSP header with Supabase domain allowances
  - [x] 4.4 Configure cache rules (immutable for /assets/*, revalidate for HTML)

- [ ] **Task 5: Validation & Audit** (AC: #8)
  - [x] 5.1 Run `npx expo export --platform web` to verify build output
  - [x] 5.2 Verify manifest.json and icons are in dist/ output
  - [ ] 5.3 Run Lighthouse audit via `npx serve dist` (target: PWA score ≥90)
  - [ ] 5.4 Verify "Add to Home Screen" behavior on mobile browser
  - [ ] 5.5 Test offline fallback page appears when network disabled

---

## Dev Notes

### Architecture Compliance

**Critical References:**
- [Source: docs/epics.md#Story-1.6] - Original story requirements
- [Source: docs/architecture.md#Infrastructure-&-Deployment] - Hosting and CI/CD strategy

**Expo SDK Note:** Project uses Expo SDK 54 (not 53). Metro bundler does NOT auto-generate PWA files from app.json—all PWA assets must be manually created in `public/`.

### Technical Requirements

**PWA Manifest Structure (`public/manifest.json`):**
```json
{
  "short_name": "eql",
  "name": "eql: Behavioral Learning",
  "icons": [
    {
      "src": "/icons/icon-192.png",
      "type": "image/png",
      "sizes": "192x192"
    },
    {
      "src": "/icons/icon-512.png",
      "type": "image/png",
      "sizes": "512x512"
    },
    {
      "src": "/icons/icon-512-maskable.png",
      "type": "image/png",
      "sizes": "512x512",
      "purpose": "maskable"
    }
  ],
  "start_url": "/",
  "background_color": "#151515",
  "display": "standalone",
  "scope": "/",
  "theme_color": "#FF6B6B"
}
```

**Icon Requirements:**
| File | Size | Purpose |
|------|------|---------|
| `public/icons/icon-192.png` | 192x192 | Standard PWA icon |
| `public/icons/icon-512.png` | 512x512 | Large PWA icon / splash |
| `public/icons/icon-512-maskable.png` | 512x512 | Android adaptive icon (optional) |
| `public/apple-touch-icon.png` | 180x180 | iOS home screen icon |

Source: Resize from `assets/icon.png` using any image tool (e.g., `sips`, ImageMagick, or online resizer).

**Cloudflare `_headers` Configuration:**
```text
# Security headers (apply to all routes)
/*
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(), microphone=(), camera=(), payment=()
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https://*.supabase.co wss://*.supabase.co; frame-ancestors 'none'

# Cache static assets forever (they have content hashes)
/assets/*
  Cache-Control: public, max-age=31536000, immutable

/_expo/*
  Cache-Control: public, max-age=31536000, immutable

/icons/*
  Cache-Control: public, max-age=31536000, immutable

# HTML and root files - always revalidate
/*.html
  Cache-Control: public, max-age=0, must-revalidate

/manifest.json
  Cache-Control: public, max-age=86400

/sw.js
  Cache-Control: public, max-age=0, must-revalidate
```

**Cloudflare `_redirects` Configuration (SPA Routing):**
```text
# SPA fallback - serve index.html for all unmatched routes
/* /index.html 200
```

**Service Worker (`public/sw.js`):**
```javascript
const CACHE_NAME = 'eql-v1';
const OFFLINE_URL = '/offline.html';

// Assets to cache on install
const PRECACHE_ASSETS = [
  '/',
  '/offline.html',
  '/manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => {
        return caches.open(CACHE_NAME).then((cache) => {
          return cache.match(OFFLINE_URL);
        });
      })
    );
  }
});
```

**Offline Fallback Page (`public/offline.html`):**
```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Offline - eql</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #151515;
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
      text-align: center;
    }
    .container { padding: 2rem; }
    h1 { color: #FF6B6B; margin-bottom: 1rem; }
    p { color: #888; }
  </style>
</head>
<body>
  <div class="container">
    <h1>You're Offline</h1>
    <p>Please check your internet connection and try again.</p>
  </div>
</body>
</html>
```

**Service Worker Registration (in `app/_layout.tsx`):**
```typescript
import { useEffect } from 'react';
import { Platform } from 'react-native';

// Inside your root layout component:
useEffect(() => {
  if (Platform.OS === 'web' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('SW registration failed:', error);
    });
  }
}, []);
```

**Manifest Link Injection (in `app.json`):**
Expo's Metro bundler requires adding web-specific head tags. Update `app.json`:
```json
{
  "expo": {
    "web": {
      "bundler": "metro",
      "output": "single",
      "favicon": "./assets/favicon.png",
      "themeColor": "#FF6B6B",
      "backgroundColor": "#151515",
      "name": "eql: Behavioral Learning",
      "shortName": "eql"
    }
  }
}
```
Note: If Expo doesn't auto-inject manifest link, add a post-build script to inject `<link rel="manifest" href="/manifest.json">` into dist/index.html.

### Previous Story Intelligence

**From Story 1-5 (Routing):**
- Routing is handled by Expo Router (`app/` directory).
- SPA routing handled by `_redirects` file for Cloudflare Pages.
- **PWA Routing:** Ensure `manifest.json` `start_url` is `/`.

**Learnings:**
- `data-testid` convention: We do not need `data-testid` for config files (`manifest.json`, `_headers`), but should add them if we create any utility components for "Install PWA" banners (not required for MVP ACs, but good practice).
- `expo-env.d.ts` might need updates if we introduce new env vars, but PWA config is mostly static.

### Git Patterns
- Use `chore:` for config changes (manifest, headers, icons).
- Use `feat:` if adding UI for PWA installation prompts.

---

## Dev Agent Record

### Context Reference

Story context created via `create-story` workflow analyzing:
- `docs/epics.md` (Story 1.6 requirements)
- `docs/architecture.md` (Hosting and Deployment strategy)
- `docs/sprint-artifacts/1-5-set-up-basic-routing-with-expo-router.md` (Previous story)
- `docs/project-context.md` (Tech stack versions)

### Existing Files Analyzed
- `app.json` (Needs check for web config)
- Public directory status

### Completion Notes List
- Generated specific configurations for `manifest.json` and `_headers` based on architecture docs.
- Aligned implementation with Cloudflare Pages requirements (SPA routing handled implicitly, headers explicitly).
- Created PWA asset guard test and scaffolded `public/icons/` directory (Task 1.1).
- Generated PWA icons (192, 512, maskable 512, apple-touch 180) from `assets/icon.png` and validated sizes via Jest.
- Authored `public/manifest.json` with required metadata and aligned `app.json` web config (theme/background colors, name/shortName) to inject manifest data.
- Implemented service worker with offline fallback, created branded offline page, and registered SW on web in root layout; validation covered via Jest.
- Added Cloudflare Pages config for security headers, cache policies, and SPA redirects aligned to Supabase allowances.
- Ran `expo export --platform web` and confirmed dist output contains manifest, icons, headers/redirects, offline page, and service worker artifacts.
- Full Jest suite passing (existing Tamagui act() warnings remain from prior tests); lint/prettier check fails due to repo-wide warnings/formatting (no changes applied).
- Pending manual validation: Lighthouse PWA audit ≥90, Add to Home Screen behavior, and offline fallback verification in browser DevTools.

---

## File List

**Files Created:**
- ✓ __tests__/pwa-assets.test.ts - Jest check for PWA icons directory presence
- ✓ public/icons/ - PWA icon output directory scaffolded
- ✓ public/icons/icon-192.png - 192x192 PWA icon
- ✓ public/icons/icon-512.png - 512x512 PWA icon
- ✓ public/icons/icon-512-maskable.png - 512x512 maskable icon
- ✓ public/apple-touch-icon.png - 180x180 iOS home screen icon
- ✓ public/manifest.json - PWA metadata and icon definitions
- ✓ __tests__/pwa-manifest.test.ts - Jest checks for manifest metadata and web config
- ✓ app.json - Web config updated with PWA metadata (themeColor, backgroundColor, name/shortName)
- ✓ public/sw.js - Service worker with offline fallback caching
- ✓ public/offline.html - Branded offline fallback page
- ✓ app/_layout.tsx - Service worker registration for web
- ✓ __tests__/pwa-sw.test.ts - Jest checks for SW, offline page, and registration
- ✓ public/_headers - Cloudflare security and cache headers (CSP with Supabase allowances)
- ✓ public/_redirects - Cloudflare SPA fallback routing
- ✓ __tests__/cloudflare-config.test.ts - Jest checks for Cloudflare headers and redirects
- ✓ scripts/inject-pwa-tags.js - Post-build script to inject PWA meta tags into dist/index.html
- ✓ __tests__/pwa-build.test.ts - Jest checks for build configuration
- (gitignored) dist/ - Web export output for verification (manifest/icons/headers/redirects/offline/sw)

**Files Updated:**
- ✓ docs/sprint-artifacts/sprint-status.yaml - Marked story 1-6 as in-progress
- ✓ package.json - Added build:web script
- ✓ public/sw.js - Improved offline fallback and asset caching (cache version bumped to v2)

## Change Log

- 2025-12-10: Scaffolded PWA icons directory and added Jest guard for Task 1.1; updated sprint status to in-progress
- 2025-12-10: Generated required PWA icons (192, 512, maskable 512, apple-touch 180) from assets and validated dimensions via tests
- 2025-12-10: Created PWA manifest and aligned web config (theme/background colors, name/shortName)
- 2025-12-10: Added service worker with offline fallback, branded offline page, and web registration with Jest coverage
- 2025-12-10: Added Cloudflare Pages headers and redirects (CSP with Supabase allowances, SPA fallback) with tests
- 2025-12-10: Ran expo web export and verified dist artifacts (manifest/icons/headers/redirects/offline/service worker)
- 2025-12-11: Fixed critical PWA issues from manual testing feedback:
  - Added post-build script (scripts/inject-pwa-tags.js) to inject PWA meta tags into dist/index.html (manifest link, apple-touch-icon, iOS meta tags)
  - Improved service worker (sw.js) with better offline fallback handling and cache-first strategy for static assets
  - Added build:web npm script combining expo export + PWA tag injection
  - Added __tests__/pwa-build.test.ts for build configuration validation
  - Fixed TypeScript error in pwa-manifest.test.ts
