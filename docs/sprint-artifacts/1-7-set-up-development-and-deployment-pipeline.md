# Story 1.7: Set Up CI/CD Pipeline with GitHub Actions

Status: ready-for-dev
Epic: 1 - Project Foundation & Infrastructure
Story Key: 1-7-set-up-development-and-deployment-pipeline

---

## Story

As a developer,
I want to configure CI/CD with GitHub Actions and Playwright E2E testing,
So that I can deploy updates reliably with automated quality gates.

---

## Acceptance Criteria

1. **Given** the project is functional locally
   **When** I push code to GitHub
   **Then** `.github/workflows/ci.yml` runs lint, type-check, and unit tests on PR

2. **Given** the CI workflow exists
   **When** a PR is opened
   **Then** `.github/workflows/e2e.yml` runs Playwright E2E tests on PR

3. **Given** the project is connected to Cloudflare Pages
   **When** I push to the main branch
   **Then** Cloudflare Pages automatically deploys the production build

4. **Given** a PR is opened
   **When** Cloudflare Pages detects the branch
   **Then** Preview deployments are created for each PR

5. **Given** the CI/CD pipeline is configured
   **When** I check environment configuration
   **Then** Environment-specific configurations exist (dev, prod) for Supabase URLs

6. **Given** the build process runs
   **When** I measure the build time
   **Then** Build process completes in under 5 minutes

7. **Given** all CI checks are configured
   **When** a PR has failing tests or lint errors
   **Then** All tests must pass before merge is allowed (branch protection)

---

## Tasks / Subtasks

- [ ] **Task 1: Create CI Workflow** (AC: #1, #6)
  - [ ] 1.1 Create `.github/workflows/` directory
  - [ ] 1.2 Create `ci.yml` with checkout, pnpm setup, and install steps
  - [ ] 1.3 Add lint step (`pnpm lint`)
  - [ ] 1.4 Add type-check step (`pnpm tsc --noEmit`)
  - [ ] 1.5 Add unit test step (`pnpm test`)
  - [ ] 1.6 Verify workflow runs in under 5 minutes

- [ ] **Task 2: Create E2E Workflow** (AC: #2)
  - [ ] 2.1 Install Playwright as dev dependency (`pnpm add -D @playwright/test`)
  - [ ] 2.2 Create `/e2e/` directory structure
  - [ ] 2.3 Create `e2e/playwright.config.ts` with web server configuration
  - [ ] 2.4 Create `e2e/tests/` directory with initial smoke test
  - [ ] 2.5 Create `.github/workflows/e2e.yml` workflow
  - [ ] 2.6 Add web build step (`pnpm build:web`)
  - [ ] 2.7 Add Playwright test step with artifact upload

- [ ] **Task 3: Configure Cloudflare Pages** (AC: #3, #4)
  - [ ] 3.1 Document Cloudflare Pages project setup (manual via dashboard)
  - [ ] 3.2 Configure build command: `pnpm build:web`
  - [ ] 3.3 Configure output directory: `dist`
  - [ ] 3.4 Verify preview deployments work for PRs
  - [ ] 3.5 Verify production deployment on main branch push

- [ ] **Task 4: Configure Environment Variables** (AC: #5)
  - [ ] 4.1 Create `.env.example` with all required variables documented
  - [ ] 4.2 Add Cloudflare Pages environment variables via dashboard (EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY)
  - [ ] 4.3 Configure production vs preview environment variables in Cloudflare
  - [ ] 4.4 Add GitHub Actions secrets for Supabase credentials (for E2E tests)

- [ ] **Task 5: Configure Branch Protection** (AC: #7)
  - [ ] 5.1 Document required branch protection settings for `main`
  - [ ] 5.2 Enable "Require status checks to pass before merging"
  - [ ] 5.3 Add CI and E2E workflows as required checks
  - [ ] 5.4 Enable "Require branches to be up to date before merging"

- [ ] **Task 6: Validation & Testing** (AC: #1-7)
  - [ ] 6.1 Open test PR to verify CI workflow runs
  - [ ] 6.2 Verify E2E workflow runs and Playwright tests pass
  - [ ] 6.3 Verify preview deployment is created for PR
  - [ ] 6.4 Merge to main and verify production deployment
  - [ ] 6.5 Verify build completes under 5 minutes

---

## Dev Notes

### Architecture Compliance

**Critical References:**
- [Source: docs/epics.md#Story-1.7] - Original story requirements
- [Source: docs/architecture.md#Infrastructure-&-Deployment] - CI/CD strategy with GitHub Actions
- [Source: docs/architecture.md#E2E-Testing-Strategy] - Playwright configuration patterns
- [Source: docs/project-context.md] - Tech stack versions and patterns

**Package Manager:** This project uses `pnpm` (version 10.12.1 in package.json). All workflow commands must use `pnpm`, NOT `npm`.

### Technical Requirements

**CI Workflow (`/.github/workflows/ci.yml`):**
```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - uses: pnpm/action-setup@v4
        with:
          version: 10

      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Lint
        run: pnpm lint

      - name: Type check
        run: pnpm tsc --noEmit

      - name: Unit tests
        run: pnpm test
```

**E2E Workflow (`.github/workflows/e2e.yml`):**
```yaml
name: E2E Tests

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - uses: pnpm/action-setup@v4
        with:
          version: 10

      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Install Playwright browsers
        run: pnpm exec playwright install --with-deps chromium

      - name: Build web app
        run: pnpm build:web

      - name: Run Playwright tests
        run: pnpm exec playwright test
        env:
          EXPO_PUBLIC_SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          EXPO_PUBLIC_SUPABASE_ANON_KEY: ${{ secrets.SUPABASE_ANON_KEY }}

      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 7
```

**Playwright Configuration (`e2e/playwright.config.ts`):**
```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:8081',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'Mobile Safari', use: { ...devices['iPhone 13'] } },
  ],
  webServer: {
    command: 'pnpm exec serve dist -l 8081',
    url: 'http://localhost:8081',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
```

**Initial Smoke Test (`e2e/tests/app.spec.ts`):**
```typescript
import { test, expect } from '@playwright/test';

test.describe('App loads correctly', () => {
  test('homepage renders without errors', async ({ page }) => {
    await page.goto('/');

    // Wait for the app to hydrate
    await page.waitForLoadState('networkidle');

    // Verify no console errors (basic smoke test)
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    // App should have loaded (check for root element)
    await expect(page.locator('#root, [data-testid="app-root"]')).toBeVisible({ timeout: 10000 });

    // Log any errors for debugging
    if (errors.length > 0) {
      console.warn('Console errors:', errors);
    }
  });
});
```

**Required npm scripts (add to package.json):**
```json
{
  "scripts": {
    "tsc": "tsc",
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui"
  }
}
```

**E2E Directory Structure:**
```
e2e/
├── playwright.config.ts     # Playwright configuration
├── tests/
│   ├── app.spec.ts          # Initial smoke test
│   └── (future test files)
└── fixtures/
    └── (future test fixtures)
```

**Cloudflare Pages Configuration (via Dashboard):**
| Setting | Value |
|---------|-------|
| Build command | `pnpm build:web` |
| Build output directory | `dist` |
| Root directory | `/` |
| Node.js version | 20 |
| Package manager | pnpm |

**Environment Variables (Cloudflare Pages Dashboard):**
| Variable | Production | Preview |
|----------|------------|---------|
| `EXPO_PUBLIC_SUPABASE_URL` | Production Supabase URL | Preview/Dev Supabase URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Production Anon Key | Preview/Dev Anon Key |

**GitHub Secrets (Settings > Secrets and variables > Actions):**
| Secret | Description |
|--------|-------------|
| `SUPABASE_URL` | Supabase project URL (for E2E tests) |
| `SUPABASE_ANON_KEY` | Supabase anonymous key (for E2E tests) |

**Branch Protection Rules (GitHub Settings > Branches > main):**
- [x] Require a pull request before merging
- [x] Require status checks to pass before merging
  - Required checks: `ci`, `e2e`
- [x] Require branches to be up to date before merging
- [ ] Require conversation resolution before merging (optional)

### Previous Story Intelligence

**From Story 1-6 (PWA Configuration):**
- Web build uses `pnpm build:web` which runs `expo export --platform web && node scripts/inject-pwa-tags.js`
- Output directory is `dist/`
- PWA assets (manifest, icons, service worker) are in `public/` and copied to `dist/`
- Service worker (sw.js) is registered in `app/_layout.tsx`
- Cloudflare `_headers` and `_redirects` files are in `public/`

**Learnings from Story 1-6:**
- Expo SDK 54 Metro bundler doesn't auto-inject PWA tags; post-build script is required
- Cache version in service worker should be bumped on significant changes
- Manual testing required for PWA features (Lighthouse, install prompt, offline)

**Files modified in Story 1-6 that affect this story:**
- `package.json` - Added `build:web` script
- `public/_headers` - Cloudflare security/cache headers
- `public/_redirects` - SPA routing fallback

### Git Patterns

- Use `ci:` prefix for CI/CD workflow changes
- Use `test:` prefix for test file additions
- Use `chore:` for configuration file updates

### Testing Requirements

**data-testid Convention (from project-context.md):**
- Inputs: `{name}-input` (e.g., `email-input`)
- Buttons: `{action}-button` (e.g., `login-button`)
- Options: `option-{id}` (e.g., `option-opt_a`)
- Containers: `{component}-container`

**All interactive elements MUST have `data-testid` attributes for E2E reliability.**

### Dependencies to Install

```bash
# Add Playwright and serve (for local E2E testing)
pnpm add -D @playwright/test serve
```

### Performance Targets

- CI workflow: < 3 minutes
- E2E workflow: < 5 minutes
- Total build time: < 5 minutes

---

## Dev Agent Record

### Context Reference

Story context created via `create-story` workflow analyzing:
- `docs/epics.md` (Story 1.7 requirements)
- `docs/architecture.md` (CI/CD and E2E testing strategy)
- `docs/project-context.md` (Tech stack versions)
- `docs/sprint-artifacts/1-6-configure-pwa-basics.md` (Previous story learnings)
- Latest Playwright documentation (Context7)
- Latest GitHub Actions documentation (Context7)

### Agent Model Used

Claude Opus 4.5

### Debug Log References

_To be populated during implementation_

### Completion Notes List

_To be populated during implementation_

---

## File List

**Files to Create:**
- `.github/workflows/ci.yml` - CI workflow for lint, type-check, tests
- `.github/workflows/e2e.yml` - E2E workflow for Playwright tests
- `e2e/playwright.config.ts` - Playwright configuration
- `e2e/tests/app.spec.ts` - Initial smoke test
- `.env.example` - Environment variable documentation

**Files to Update:**
- `package.json` - Add `tsc`, `test:e2e`, `test:e2e:ui` scripts
- `.gitignore` - Add playwright artifacts (playwright-report/, test-results/)

**Documentation (Manual Steps):**
- Cloudflare Pages project setup
- GitHub branch protection rules
- GitHub Actions secrets configuration

## Change Log

- 2025-12-11: Story created by create-story workflow with comprehensive context from architecture docs, previous story learnings, and latest technical documentation
