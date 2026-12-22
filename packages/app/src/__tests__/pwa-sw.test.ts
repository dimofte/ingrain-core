import fs from 'fs';
import path from 'path';

// The PWA files belong to the host app; the demo is the reference.
const demoDir = path.join(process.cwd(), '..', '..', 'apps', 'demo');

describe('PWA service worker and offline support', () => {
  const swPath = path.join(demoDir, 'public', 'sw.js');
  const offlinePath = path.join(demoDir, 'public', 'offline.html');
  const layoutPath = path.join(process.cwd(), 'src', 'screens', 'RootLayout.tsx');

  it('creates a service worker with offline fallback caching', () => {
    expect(fs.existsSync(swPath)).toBe(true);
    const content = fs.readFileSync(swPath, 'utf-8');

    expect(content.includes('CACHE_NAME')).toBe(true);
    expect(content.includes('offline.html')).toBe(true);
    expect(content.includes('caches.open')).toBe(true);
    expect(content.includes('addAll')).toBe(true);
    expect(content.includes("self.addEventListener('fetch'")).toBe(true);
  });

  it('provides a branded offline fallback page', () => {
    expect(fs.existsSync(offlinePath)).toBe(true);
    const content = fs.readFileSync(offlinePath, 'utf-8');

    expect(content).toMatch(/You're Offline/);
    expect(content).toMatch(/#151515/);
    expect(content).toMatch(/#FF6B6B/);
  });

  it('registers the service worker on web in the root layout', () => {
    expect(fs.existsSync(layoutPath)).toBe(true);
    const content = fs.readFileSync(layoutPath, 'utf-8');

    expect(content.includes("Platform.OS === 'web'")).toBe(true);
    expect(content.includes("navigator.serviceWorker.register('/sw.js')")).toBe(true);
  });
});
