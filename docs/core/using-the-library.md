# Using the library

`@ingrain/app` and `@ingrain/api` are a full learning app without accounts. A host repository adds
what is its own: a course, sign-in, deployment. The [example](../../example/) is the smallest
possible host, so start from a copy of its `app/` and `server/` folders.

The packages are not on npm. Add this repository as a git submodule and list its packages in the
host's `pnpm-workspace.yaml`:

```yaml
packages:
  - 'apps/*'
  - 'core/packages/*'
```

Both packages export TypeScript source. Metro compiles the app. Run the server with `tsx`, or
bundle it.

## Server

```ts
import { createApi, loadConfig, runMigrations, type Identity } from '@ingrain/api';

const identity: Identity = {
  requireUser: async (request) => {
    request.user = { id: await userIdFromSession(request) }; // or throw new AppError(401, …)
  },
  register: async (app) => { /* sign-in routes */ },
};

const app = await createApi(loadConfig(process.env), { identity, plugins: [reportRoutes] });
```

- **`identity`** decides who the user is. Core sees an id only. Call `ensureProfile(db, id)` when an
  account is created: it adds the row in `users` that progress refers to.
- **`plugins`** are Fastify plugins with extra `/v1` routes. They get `request.user`.
- **Tables:** keep the host's tables in its own Drizzle schema and its own migration folder, and
  apply both with `runMigrations(url, [{ folder, table: '__host_migrations' }])`. Import core tables
  from `@ingrain/api/schema` for foreign keys. Personal data belongs in host tables, never in core.
- **Course:** `seedContent(db, contentDir)`. The `content-seeding` skill generates the files in that
  folder; see [`example/content`](../../example/content/).

## App

Each file in the host's `src/app/` re-exports one screen:

```tsx
export { default } from '@ingrain/app/screens/SettingsScreen';
```

Connect the host in the root layout file, before the first render:

```tsx
import { configureApp } from '@ingrain/app/configureApp';

configureApp({
  course: { id: '…', title: 'My course' },
  identity: { Gate, AccountCard, getHeaders, onUnauthorized },
  slots: { LessonHeaderAction: ReportButton, LessonOverlay: ReportSheet },
});

export { default } from '@ingrain/app/screens/RootLayout';
```

- **`course`** is required. Without an id and a title the app stops with an error.
- **`identity`** is optional. Without it, the app runs on the local profile.
- **`identity.Gate`** wraps every screen. It restores the session, calls
  `useUserStore.getState().setUser({ id })` (`@ingrain/app/userStore`) and shows the sign-in screens.
- **`identity.AccountCard`** replaces the "Local profile" card in Settings.
- **`slots`** add a button in the lesson header and an overlay on the lesson.

Configuration files:

| File | Content |
|---|---|
| `babel.config.js` | `module.exports = require('@ingrain/app/babel');` |
| `metro.config.js` | `module.exports = withIngrainApp(getDefaultConfig(__dirname));` |
| `tsconfig.json` | `paths`: `@/*` → the package's `src/*`. The library uses this alias, so host files use relative imports. |
| `app.json` | `experiments.tsconfigPaths` and `experiments.autolinkingModuleResolution` set to `true` |
| `package.json` | the same versions of Expo, React and React Native as the library; two copies do not work |

## Not proven yet

No host with real sign-in uses the library yet. The connection points have tests
(`packages/api/test/identity.test.ts`, `packages/app/src/__tests__/lib/configureApp.test.ts`), but
expect small changes when the first one is built.
