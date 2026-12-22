// Bump when a precached asset changes, so installed PWAs fetch the new copy.
const CACHE_NAME = 'ingrain-v1';
const OFFLINE_URL = '/offline.html';

// Assets to cache on install
const PRECACHE_ASSETS = [
  '/offline.html',
  '/manifest.json',
  '/apple-touch-icon.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

// Inline offline HTML as fallback if cache fails
const OFFLINE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Offline - Ingrain</title>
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
</html>`;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Only handle same-origin requests
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }

  // Skip auth-related routes - let them pass through directly
  // This prevents issues with OAuth callbacks in browsers like Brave
  const url = new URL(event.request.url);
  if (url.pathname.startsWith('/auth/')) {
    return;
  }

  // Chrome DevTools sends 'only-if-cached' requests with a mode other than
  // 'same-origin'. fetch() throws a TypeError on that combination, so let the
  // browser handle them.
  if (event.request.cache === 'only-if-cached' && event.request.mode !== 'same-origin') {
    return;
  }

  // Handle navigation requests (page loads)
  if (event.request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          // Try network first
          const networkResponse = await fetch(event.request);
          return networkResponse;
        } catch (_error) {
          // Network failed, return offline page from cache
          const cache = await caches.open(CACHE_NAME);
          const cachedResponse = await cache.match(OFFLINE_URL);
          if (cachedResponse) {
            return cachedResponse;
          }
          // Fallback to inline HTML if cache miss
          return new Response(OFFLINE_HTML, {
            headers: { 'Content-Type': 'text/html' },
          });
        }
      })()
    );
    return;
  }

  // For other requests (assets), try cache first, then network
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedResponse = await cache.match(event.request);
      if (cachedResponse) {
        return cachedResponse;
      }
      try {
        const networkResponse = await fetch(event.request);
        // Cache final, successful responses for hashed static assets (incl. fonts).
        // Guard on status === 200 so partial (206) / opaque responses never poison
        // the cache and get served forever by the cache-first branch above.
        // Skip HTML: the host's SPA fallback answers a missing asset with
        // index.html and status 200.
        const contentType = networkResponse.headers.get('content-type') || '';
        if (
          networkResponse.status === 200 &&
          !contentType.startsWith('text/html') &&
          /\.(js|css|png|jpg|jpeg|svg|ico|ttf|otf|woff2?)$/.test(url.pathname)
        ) {
          cache.put(event.request, networkResponse.clone());
        }
        return networkResponse;
      } catch (_error) {
        // Network failed and nothing is cached. Return a real network error,
        // not a fake empty 503 that looks like a server failure.
        return Response.error();
      }
    })()
  );
});
