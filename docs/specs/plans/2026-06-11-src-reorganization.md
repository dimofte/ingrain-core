# Root Directory Reorganization (`src/`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move all source code from the project root into a `src/` directory (`src/app`, `src/lib`, `src/types`, `src/scripts`, `src/__tests__`, `src/ui/{assets,components,constants,hooks,stores}`) without changing any runtime behavior, keeping all `@/*` imports working.

**Architecture:** Expo Router routes move to `src/app` (officially supported location — no config-plugin hacks). The `@/*` alias is remapped with a fallback array (`["./src/ui/*", "./src/*"]`) in both tsconfig and Jest so existing imports resolve unchanged: `@/hooks/*`, `@/components/*`, `@/stores/*`, `@/constants/*` hit `src/ui/*` first; `@/lib/*` and `@/types*` fall through to `src/*`. `supabase/`, `e2e/`, `public/`, `dist/` and all config files stay at root.

**Tech Stack:** Expo SDK 54, Expo Router ~6 (with `experiments.tsconfigPaths` + `typedRoutes`), Jest (jest-expo preset), Playwright, pnpm.

---

## Decisions already made (with user, 2026-06-11)

| Question | Decision |
|---|---|
| Router dir | `src/app` (officially supported; NOT `src/ui/app`, which requires the "dangerous" expo-router plugin `root` option) |
| `supabase/` | **Stays at root** (Supabase CLI default cwd lookup; zero friction) |
| Aliases | Keep `@/*` working via remapped tsconfig paths; no new alias names |
| `types/` | → `src/types` (shared; `database.ts` is generated from Supabase, used by lib + hooks) |
| `__tests__/` | → `src/__tests__` |
| `scripts/` | → `src/scripts` |
| `e2e/`, `public/` | Stay at root (`public/` location is not configurable in Expo web) |
| `tamagui.config.ts` | Stays at root (referenced by `babel.config.js`; Tamagui convention) |

## Target layout

```
/                       # configs only: package.json, app.json, tsconfig.json,
│                       # babel/metro/jest/eslint/prettier configs, tamagui.config.ts
├── src/
│   ├── app/            # Expo Router routes (was /app)
│   ├── lib/            # common code (was /lib): api, auth, supabase client, queryKeys, i18n, utils
│   ├── types/          # shared types (was /types), incl. generated database.ts
│   ├── scripts/        # build scripts (was /scripts)
│   ├── __tests__/      # unit + integration tests (was /__tests__)
│   └── ui/
│       ├── assets/     # was /assets
│       ├── components/ # was /components (ui + domain)
│       ├── constants/  # was /constants
│       ├── hooks/      # was /hooks
│       └── stores/     # was /stores
├── supabase/           # unchanged
├── e2e/                # unchanged (one import path fix)
├── public/             # unchanged
└── docs/, specs/, bmad/, .specify/, .github/, dist/ ...
```

## Prerequisites / Git

- **Branching (Constitution VI):** do NOT auto-create a branch. The current branch `content-seeding` carries unrelated WIP (`docs/design/design.html`, `specs/content-seeding/`). **Ask the user** which branch to run this on before starting; recommend a dedicated branch off `main` with a clean working tree.
- Use `git mv` for every move so history follows.
- Expo dev server / Metro must be stopped during the move.

## Known risk + fallback

`experiments.tsconfigPaths` in Expo CLI follows tsconfig-paths semantics, and both TS and Jest document fallback arrays ("try each location in order"). If Metro turns out not to honor the array fallback (symptom: bundling fails resolving `@/lib/...` in Task 6), replace the single mapping with explicit longest-prefix keys — TypeScript and Metro match by prefix length, not key order:

```json
"paths": {
  "@/lib/*": ["./src/lib/*"],
  "@/types": ["./src/types/index"],
  "@/types/*": ["./src/types/*"],
  "@/*": ["./src/ui/*"]
}
```

and mirror in Jest (`'^@/lib/(.*)$': '<rootDir>/src/lib/$1'`, etc. — note: Jest merges the jest-expo preset's `moduleNameMapper` keys first, so when layering, override the preset's existing `^@/(.*)$` key rather than relying on new-key ordering).

---

### Task 1: Baseline — verify everything is green BEFORE moving anything

**Files:** none (verification only)

- [ ] **Step 1: Type check**

Run: `pnpm tsc --noEmit`
Expected: exit 0, no errors.

- [ ] **Step 2: Lint**

Run: `pnpm lint`
Expected: exit 0.

- [ ] **Step 3: Unit tests**

Run: `pnpm test:unit`
Expected: all suites pass.

- [ ] **Step 4: Web build**

Run: `pnpm build:web`
Expected: `dist/index.html` produced, "PWA tags injected" (script output), exit 0.

- [ ] **Step 5: E2E (chromium) — optional but recommended**

Run: `pnpm test`
Expected: all Playwright chromium tests pass (requires `.env.local` Supabase env).

If anything fails at baseline, STOP and report — do not start the move on a red build.

### Task 2: Move directories with `git mv`

**Files:** all moves, no content edits in this task.

- [ ] **Step 1: Create `src/` and `src/ui/` and move everything**

```bash
mkdir -p src/ui
git mv app src/app
git mv lib src/lib
git mv types src/types
git mv scripts src/scripts
git mv __tests__ src/__tests__
git mv assets src/ui/assets
git mv components src/ui/components
git mv constants src/ui/constants
git mv hooks src/ui/hooks
git mv stores src/ui/stores
```

- [ ] **Step 2: Verify the moves**

Run: `ls src src/ui && git status --short | head -20`
Expected: `src/` contains `app lib types scripts __tests__ ui`; `src/ui/` contains `assets components constants hooks stores`; git status shows only renames (`R`).

- [ ] **Step 3: Commit the pure move**

```bash
git add -A
git commit -m "refactor: move source dirs under src/ (pure git mv, no edits)"
```

Committing the move separately from the edits keeps `git log --follow` clean and makes review trivial.

### Task 3: Update tsconfig paths

**Files:**
- Modify: `tsconfig.json`

- [ ] **Step 1: Remap the alias with fallback array**

Replace the entire file content with:

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/ui/*", "./src/*"]
    }
  },
  "include": ["**/*.ts", "**/*.tsx", ".expo/types/**/*.ts", "expo-env.d.ts"]
}
```

(`@/components/ui` → `src/ui/components/ui` via first entry; `@/lib/queryKeys`, `@/types` → `src/lib/queryKeys`, `src/types/index` via second.)

### Task 4: Update Jest, app.json, and package.json

**Files:**
- Modify: `jest.config.js`
- Modify: `app.json`
- Modify: `package.json` (scripts only)

- [ ] **Step 1: Override jest-expo's `@/` mapping**

`jest.config.js` becomes:

```js
module.exports = {
  preset: 'jest-expo',
  transform: {
    '^.+\\.[jt]sx?$': 'babel-jest',
  },
  transformIgnorePatterns: [],
  testPathIgnorePatterns: ['/e2e/'],
  // jest-expo's preset maps ^@/(.*)$ -> <rootDir>/$1; after the src/ move it
  // must try src/ui first, then src (same key overrides the preset in place).
  moduleNameMapper: {
    '^@/(.*)$': ['<rootDir>/src/ui/$1', '<rootDir>/src/$1'],
  },
};
```

- [ ] **Step 2: Update asset paths in `app.json`**

Change exactly these four values (rest of file untouched):

```json
"web":   { ... "favicon": "./src/ui/assets/favicon.png" ... }
"icon":  "./src/ui/assets/icon.png",
"splash": { "image": "./src/ui/assets/splash.png", ... }
"android": { "adaptiveIcon": { "foregroundImage": "./src/ui/assets/adaptive-icon.png", ... } ... }
```

- [ ] **Step 3: Update `package.json` scripts**

Change exactly these two scripts:

```json
"build:web": "expo export --platform web && node src/scripts/inject-pwa-tags.js",
"db:types": "supabase gen types typescript --local > src/types/database.ts"
```

(`inject-pwa-tags.js` itself uses `process.cwd()`/`dist` — no internal changes needed.)

- [ ] **Step 4: Commit**

```bash
git add tsconfig.json jest.config.js app.json package.json
git commit -m "refactor: point configs at src/ layout"
```

### Task 5: Fix relative imports and hardcoded fs paths

**Files:**
- Modify: `src/app/_layout.tsx`
- Modify: `src/__tests__/tamagui.config.test.ts`
- Modify: `src/__tests__/components.test.tsx`
- Modify: `src/__tests__/hooks/useLessonPlayer.test.ts`
- Modify: `src/__tests__/lib/queryKeys.test.ts`
- Modify: `src/__tests__/pwa-build.test.ts`
- Modify: `src/__tests__/pwa-sw.test.ts`
- Modify: `e2e/global-setup.ts`

- [ ] **Step 1: Apply the eight one-line import/path fixes**

| File | Old | New |
|---|---|---|
| `src/app/_layout.tsx` | `from '../tamagui.config'` | `from '../../tamagui.config'` |
| `src/__tests__/tamagui.config.test.ts:1` | `from '../tamagui.config'` | `from '../../tamagui.config'` |
| `src/__tests__/components.test.tsx:4` | `from '../tamagui.config'` | `from '../../tamagui.config'` |
| `src/__tests__/components.test.tsx:5` | `from '../components/ui'` | `from '@/components/ui'` |
| `src/__tests__/hooks/useLessonPlayer.test.ts:12` | `from '../../components/domain/lesson/useLessonPlayer'` | `from '@/components/domain/lesson/useLessonPlayer'` |
| `src/__tests__/lib/queryKeys.test.ts:1` | `from '../../lib/queryKeys'` | `from '@/lib/queryKeys'` |
| `src/__tests__/pwa-build.test.ts:6` | `path.join(process.cwd(), 'scripts', 'inject-pwa-tags.js')` | `path.join(process.cwd(), 'src', 'scripts', 'inject-pwa-tags.js')` |
| `src/__tests__/pwa-sw.test.ts:7` | `path.join(process.cwd(), 'app', '_layout.tsx')` | `path.join(process.cwd(), 'src', 'app', '_layout.tsx')` |
| `e2e/global-setup.ts:5` | `from '../lib/storageKeys'` | `from '../src/lib/storageKeys'` |

- [ ] **Step 2: Sweep for any remaining stale references**

```bash
grep -rn "'\.\./tamagui.config'\|'\.\./lib/\|'\.\./components/\|'\.\./\.\./components/\|'\.\./\.\./lib/" src e2e --include='*.ts' --include='*.tsx'
```

Expected: no hits outside `src/lib`, `src/ui/components` internals (sibling-relative imports inside a moved dir are still valid — only imports that *crossed* the old top-level dirs needed fixing).

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "refactor: fix cross-directory imports for src/ layout"
```

### Task 6: Static verification (type check, lint, unit tests)

**Files:** none

- [ ] **Step 1: Type check** — `pnpm tsc --noEmit` → exit 0. (Exercises the new `paths` fallback across every `@/` import.)
- [ ] **Step 2: Lint** — `pnpm lint` → exit 0. (eslint-import-resolver-typescript reads the new tsconfig.)
- [ ] **Step 3: Unit tests** — `pnpm test:unit` → all pass. (Exercises the Jest `moduleNameMapper` override.)
- [ ] **Step 4: If `@/lib/...` fails to resolve anywhere** — apply the explicit longest-prefix fallback mapping from "Known risk + fallback" above, re-run steps 1–3.

### Task 7: Runtime verification (Metro dev, web build, E2E)

**Files:** none

- [ ] **Step 1: Clear caches**

```bash
rm -rf .expo .tamagui node_modules/.cache dist
```

- [ ] **Step 2: Dev server smoke test**

Run: `pnpm start` (Metro with `--clear`), open `http://localhost:8081/email-login`, log in with `test@eql.com` / `test`, confirm the dashboard renders. Confirms: `src/app` route discovery, typed-routes regeneration (`.expo/types`), Tamagui extraction, asset resolution. Stop the server after.

- [ ] **Step 3: Production web build**

Run: `pnpm build:web`
Expected: exit 0; `dist/index.html` exists and contains `rel="manifest"` (PWA injection ran from `src/scripts/`).

- [ ] **Step 4: E2E suite**

Run: `pnpm test`
Expected: all Playwright chromium tests pass — same set that passed at baseline (Task 1 Step 5).

- [ ] **Step 5: Commit any generated-file fallout only if needed** (normally nothing to commit — `.expo/`, `dist/`, `expo-env.d.ts` are gitignored).

### Task 8: Update documentation

**Files:**
- Modify: `docs/project-context.md`
- Modify: `docs/architecture.md`
- Modify: `CLAUDE.md`, `AGENTS.md` (only if a stale path is found)

- [ ] **Step 1: `docs/project-context.md`** — update the Component Placement table locations (`/components/ui/` → `src/ui/components/ui/`, `/components/domain/` → `src/ui/components/domain/`, `/features/{name}/` → `src/ui/features/{name}/` (future), `/hooks/` → `src/ui/hooks/`, `/stores/` → `src/ui/stores/`) and in "Schema-First Workflow" change `types/database.ts` → `src/types/database.ts`. Import examples (`@/lib/queryKeys` etc.) stay as-is — aliases unchanged.
- [ ] **Step 2: `docs/architecture.md`** — update the project-structure / epic-ownership path references (`/lib/*` → `src/lib/*`, `/app/(auth)/*` → `src/app/(auth)/*`, `/stores/*` → `src/ui/stores/*`, `/hooks/*` → `src/ui/hooks/*`, `components/ui|domain` → `src/ui/components/...`). `supabase/` and `.github/` references unchanged.
- [ ] **Step 3: Sweep remaining docs for stale top-level paths**

```bash
grep -rn '`/\?\(app\|hooks\|stores\|components\|constants\|types\|lib\|assets\|scripts\)/' CLAUDE.md AGENTS.md docs/*.md .specify/memory/constitution.md | grep -v 'src/\|supabase/\|e2e/\|public/'
```

Fix real references; ignore historical specs under `specs/` and `docs/sprint-artifacts/` (point-in-time documents). The Constitution needs no change (`/e2e/tests/`, `supabase/schemas/`, `@/lib/queryKeys` all still correct) — no version bump.

- [ ] **Step 4: Commit**

```bash
git add docs CLAUDE.md AGENTS.md
git commit -m "docs: update paths for src/ layout"
```

### Task 9: Final sweep

**Files:** none

- [ ] **Step 1: Search the whole repo for dangling references to the old layout**

```bash
grep -rn "process.cwd(), '\(app\|hooks\|stores\|components\|constants\|types\|lib\|assets\|scripts\)'" src e2e --include='*.ts*' --include='*.js'
grep -rn "\./\(assets\|scripts\|types\)/" package.json app.json babel.config.js metro.config.js eslint.config.js prettier.config.js
```

Expected: zero hits (babel's `./tamagui.config.ts` is root-level and correct).

- [ ] **Step 2: Full check one last time** — `pnpm tsc --noEmit && pnpm lint && pnpm test:unit` → all green.

---

## Self-review notes

- **Not moved, intentionally:** `supabase/` (CLI default), `e2e/` (harness, per user), `public/` (Expo requires root), `tamagui.config.ts` (babel reference + convention), `dist/`, `docs/`, `specs/`, `bmad/`, `.specify/`, dotfile configs.
- **No changes needed:** `metro.config.js`, `babel.config.js`, `eslint.config.js`, `prettier.config.js`, `.gitignore`, `.prettierignore`, CI workflows (they only call pnpm scripts), `e2e/playwright.config.ts` (testDir-relative), `src/scripts/inject-pwa-tags.js` internals (cwd-based), `supabase/config.toml`.
- **Why `main: "expo-router/entry"` keeps working:** Expo Router auto-detects `src/app` when root `app/` is absent — first-class support, no env vars or plugin options.
- **Internal relative imports inside moved dirs** (e.g. `lib/api/* → '../supabase'`, component sibling imports) stay valid because each dir moved as a unit; only the 9 cross-boundary references listed in Task 5 change.
