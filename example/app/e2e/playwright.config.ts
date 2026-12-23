import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// webServer.cwd defaults to this config file's directory (e2e/); pin it to the
// app root (example/app/) so `serve -s dist` resolves the real dist/ instead of e2e/dist.
const appRoot = path.resolve(__dirname, '..');

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['html', { open: 'never' }]],
  globalSetup: require.resolve('./global-setup'),
  use: {
    baseURL: 'http://127.0.0.1:8081',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'Mobile Safari', use: { ...devices['iPhone 13'] } },
  ],
  webServer: {
    // Serve as an SPA so deep links like '/lessons' return index.html (client-side routing).
    command: 'pnpm exec serve -s dist -l tcp://127.0.0.1:8081',
    cwd: appRoot,
    url: 'http://127.0.0.1:8081',
    // Another project on this port would make the specs test the wrong app.
    reuseExistingServer: false,
    timeout: 120000,
    // serve `await`s an npm-registry update check before binding the port; in CI's
    // restricted network that request hangs and the server never starts. Skip it.
    env: { NO_UPDATE_CHECK: '1' },
    stderr: 'pipe',
  },
});
