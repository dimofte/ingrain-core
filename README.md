# Ingrain core

**A library for building learning apps**: short lessons, exercises that bring past mistakes back,
and small real-life practices ("quests"). It works offline, on web, iOS and Android.

You bring a course, and sign-in if you need it. The library brings the screens, the learning
logic, the offline data layer, the API and the database.

> **Work in progress: this library is becoming more modular.** Today it is one ready-made learning
> app in two packages, which you configure and extend. The next steps make its parts usable on
> their own: see the [roadmap](#roadmap). Until then, the public interface can change, and the
> packages are not on npm.

To see it work, run the [example](example/): a small app with a houseplant course.

## The packages

| Package | What you get |
|---------|--------------|
| [`@ingrain/app`](packages/app/) | The client, for an [Expo](https://expo.dev) app: dashboard, lesson list, lesson player, quests and settings, with offline reading and queued writes |
| [`@ingrain/api`](packages/api/) | The server, on Fastify and PostgreSQL: content, progress, mistakes and quests, with the database schema and migrations |

## What the learner gets

- **Lessons** made of short screens: information, single and multiple choice, matching, ordering.
- **Mistakes that come back:** an exercise with a wrong answer returns later in the same lesson, and
  again in a lesson on another day.
- **Pacing:** a daily limit on new topics.
- **Quests:** real-life practices that a lesson unlocks, with a counter for repetitions.
- **Offline use:** saved lessons open without a connection, and progress is sent later, in order.

## How to use it

An app that uses the library (a "host") has three small parts.

**1. The course and your options**, in the root layout file of the Expo app:

```tsx
import { configureApp } from '@ingrain/app/configureApp';

configureApp({ course: { id: '…', title: 'My course' } });

export { default } from '@ingrain/app/screens/RootLayout';
```

**2. One route file for each screen** that you want:

```tsx
export { default } from '@ingrain/app/screens/DashboardScreen';
```

**3. A server:**

```ts
import { createApi, loadConfig, localProfile } from '@ingrain/api';

const config = loadConfig(process.env);
const app = await createApi(config, { identity: localProfile() });
await app.listen({ port: config.port, host: config.host });
```

The full guide, with setup, sign-in and your own tables, is
[Using the library](docs/core/using-the-library.md).

## What you can change

| Part | Today |
|------|-------|
| Course content | Yes. Write lessons as files, and a script turns them into database rows |
| Sign-in | Yes, through a connection point in both packages. No host has used it with real accounts yet |
| Extra UI in a lesson | Yes, two places: a button in the header and an overlay |
| API routes and database tables | Yes, next to those of the library |
| Which screens the app has | Yes, by its route files |
| App name, icon, hosting | Yes, they belong to the host |
| Colours, fonts and texts | Not yet |
| One part alone, such as the lesson player | Not yet |

## No accounts, no personal data

The library has no sign-in and stores no personal data. A user is only an id: there is no name,
email or IP address in its database, API or logs, and the web app sends no request to a third
party. An app that needs accounts adds them on its own side and passes only the id.

## Roadmap

1. Your own colours, fonts and texts.
2. Error logging through its own interface. Errors go to the console by default. The example will
   show Sentry.
3. Telemetry (what learners do, such as "lesson completed") through its own interface. It is off by
   default. The example will show PostHog.
4. Notifications. The host decides what to send and delivers it. The library lets users choose, on
   the settings page, when they want to receive notifications. Reminders on the phone come first.
5. Courses as a tree: units that depend on other units, instead of one fixed order.
6. The lesson player and its exercises as a separate module.
7. A smaller, documented public interface for each module.
8. A first host with real sign-in, to prove the connection points.
9. Compiled packages on npm. Today they are TypeScript source, need some setup in the host, and
   need the same Expo and React versions as the library.

In the example, Sentry and PostHog will stay off until you add your own keys.

## Repository

| Path | What it is |
|------|------------|
| [`packages/`](packages/) | **The library** |
| [`example/`](example/) | An app, a server and a course that show how to use it |
| [`docs/`](docs/INDEX.md) | Guide, architecture, rules and specs |
| [`skills/content-seeding/`](skills/content-seeding/) | Turns course files into database rows |

## Development

You need Node 22 or later and pnpm 11. The API and browser tests also need Docker.

| Command | What it does |
|---------|--------------|
| `pnpm install` | Install everything |
| `pnpm lint`, `pnpm typecheck` | Lint and type-check the packages and the example |
| `pnpm test:unit` | Unit tests of `@ingrain/app` |
| `pnpm test:api` | Tests of `@ingrain/api`. Run `pnpm api:db` first |
| `pnpm test:seeding` | Tests of the content scripts |

The browser tests run on the example: see its [README](example/README.md#browser-tests).

Until December 2026 this code was one app with email and Google sign-in. That code is gone, but
you can see it in older commits. Private course content was removed from the history.

## Licence

[MIT](LICENSE). The Inter and Newsreader fonts have their own licence, the
[SIL Open Font License 1.1](https://openfontlicense.org).
