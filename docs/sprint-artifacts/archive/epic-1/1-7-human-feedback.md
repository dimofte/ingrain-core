# Human Feedback Plan — Story 1.7 (Set Up CI/CD Pipeline with GitHub Actions)

## Goal
Complete remaining tasks for Story 1.7: Cloudflare Pages configuration/verification, environment variable setup, CI/E2E validation, and deployment verification.

## Prerequisites
- Access to GitHub repo settings (Actions secrets/variables).
- Cloudflare account with Pages access (create a free account if needed).
- Repository access from Cloudflare (connect GitHub when creating the project).
- Supabase project URL and anon key for both production and preview environments.
- Local environment with pnpm installed.

## Step-by-Step Plan

### 1) Resolve CI lint blocker (local)
- Run: `pnpm lint` to surface current warnings/errors.
- Fix or suppress existing formatting/ESLint issues so lint passes. Common fixes:
  - Remove unused eslint-disable directives (`.expo/types/router.d.ts`, `metro.config.js`).
  - Address react-hooks dependency warnings in `app/_layout.tsx` and `components/ui/LoadingSkeleton.tsx`.
  - Reorder imports flagged by `import/first` (e.g., `LoadingSkeleton.tsx`, `types/index.ts`).
  - Run `pnpm format` and re-run `pnpm lint` until success.

### 2) Configure Cloudflare Pages (dashboard)
- If no Pages project exists:
  - Create a Cloudflare account (free is fine) and add a site if prompted (you can skip DNS for Pages-only).
  - In Pages → “Create a project” → “Connect to Git”; authorize GitHub and select this repo.
  - Set the Production branch to `main`; leave preview branches default (all PR branches).
- Build settings (either during creation or in Settings → Build & Deploy):
  - Build command: `pnpm build:web`
  - Output directory: `dist`
  - Root directory: `/`
  - Node.js version: `20`; Package manager: `pnpm`
- Environment variables:
  - Production: `EXPO_PUBLIC_SUPABASE_URL=<prod-url>`, `EXPO_PUBLIC_SUPABASE_ANON_KEY=<prod-anon-key>`
  - Preview: `EXPO_PUBLIC_SUPABASE_URL=<preview-url>`, `EXPO_PUBLIC_SUPABASE_ANON_KEY=<preview-anon-key>`
- Save and trigger builds:
  - Production: trigger from `main` (commit or re-run latest).
  - Preview: open a PR/branch to auto-create a preview deployment.

### 3) Configure GitHub Actions secrets/variables
- In GitHub repo → Settings → Secrets and variables → Actions → Secrets:
  - Add `SUPABASE_URL` (use preview/dev URL for e2e tests).
  - Add `SUPABASE_ANON_KEY` (matching preview/dev key).
- If you prefer env variables instead of secrets for non-sensitive preview values, set them under “Variables” (optional).

### 4) Validate workflows via PR
- Push changes to a feature branch; open a PR targeting `main`.
- Confirm CI workflow runs on PR:
  - Steps: checkout, pnpm install, lint, `tsc --noEmit`, `pnpm test`.
  - Fix any failures (likely lint) and re-run.
- Confirm E2E workflow runs on PR:
  - Verifies `pnpm build:web`, Playwright browser install (chromium+webkit), and smoke test pass.
  - Check uploaded artifact `playwright-report`.

### 5) Verify Cloudflare deployments
- On PR: confirm Cloudflare preview deployment is created and reachable; smoke-test the app manually.
- After merge to main: confirm production deployment triggers and completes successfully.
- Validate build duration is under 5 minutes (per AC). Note the observed duration in the story Dev Agent Record.

### 6) Update story document after verification
- In `docs/sprint-artifacts/1-7-set-up-development-and-deployment-pipeline.md`:
  - Check off Tasks 3.4, 3.5, 4.2, 4.3, 4.4, 5.1, 5.3, 5.4 once confirmed.
  - Add completion notes summarizing:
    - Cloudflare configuration values
    - Secrets/vars set in GitHub
    - CI/E2E run results and timestamps
    - Deployment URLs (preview/prod) and status
    - Build time measurements
- If sprint-status tracking is used, update `docs/sprint-artifacts/sprint-status.yaml` status to `review` once all tasks/ACs are satisfied.

### 7) Final verification before marking Ready for Review
- Local: `pnpm lint && pnpm tsc --noEmit && pnpm test && pnpm test:e2e && pnpm build:web`
- Ensure File List and Change Log in the story file are complete and accurate.
- Set story Status to “Ready for Review” after all validations pass.
