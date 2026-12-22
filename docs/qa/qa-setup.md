# QA Setup

How to get QA powers on the local profile and move its progress around. Everything here is SQL,
run with `psql` against the local database:

```bash
DB=postgres://postgres:postgres@127.0.0.1:55433/ingrain
```

## The `qa_mode` flag

A boolean on `users`, `false` by default. The app can read it but not write it.

```bash
psql $DB -c "update users set qa_mode = true where id = '00000000-0000-4000-8000-000000000001'"
```

It shows a skip-lesson button (⏩) in the lesson player. The button completes the lesson with every
screen counted as correct, through the normal completion path. Reload the app after you change the
flag: the profile is cached for 5 minutes.

## Progress scripts

| Script | Result |
|---|---|
| [`qa-complete-course.sql`](../../packages/api/db/scripts/qa-complete-course.sql) | 100% progress in the sample course, all quests unlocked |
| [`qa-reset-progress.sql`](../../packages/api/db/scripts/qa-reset-progress.sql) | no progress, mistakes, quests or activities; keeps `qa_mode` and the streak |

```bash
psql $DB -v ON_ERROR_STOP=1 -f packages/api/db/scripts/qa-complete-course.sql
```

Both run in one transaction and are safe to repeat. For another user or course, change the ids at
the top of the file.

**For developers:** [`qa-dev-notes.md`](qa-dev-notes.md) — how the skip-lesson control is wired and
how to remove it.
