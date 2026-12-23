# @ingrain/app

The client half of the [library](../../README.md): the screens of a learning app, its components
and its offline data layer, for an Expo host app.

## What you can import

| Import | What it is |
|--------|------------|
| `@ingrain/app/configureApp` | Sets the course, the sign-in and the extra UI. Call it once, before the first render |
| `@ingrain/app/screens/*` | One default export per screen, for the route files of the host |
| `@ingrain/app/ui` | Basic components, such as `EmptyState`, `Spinner` and `BottomSheet` |
| `@ingrain/app/api` | `apiFetch`, for your own API routes |
| `@ingrain/app/userStore` | The id of the current user |
| `@ingrain/app/clearLocalData`, `/storageKeys` | Local storage, for example to clear it on sign-out |
| `@ingrain/app/i18n`, `/tamagui.config` | Texts and theme. A host cannot replace them yet |
| `@ingrain/app/babel`, `/metro` | Configuration for the build of the host |

Everything else in `src/` is internal and can change at any time. The `exports` map in
[`package.json`](package.json) is the full list.

Setup and examples: [Using the library](../../docs/core/using-the-library.md). A working host:
[`example/app`](../../example/app/).
