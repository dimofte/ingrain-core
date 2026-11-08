# QA Setup — Runbook

How to give a tester QA powers and how to move their progress around. Everything
here is admin-side SQL, run with `psql`:

- **Staging:** on the server, pipe the script into the staging Postgres container
  (it has no published port). Copy the scripts over first
  (`scp server/db/scripts/qa-*.sql ops@<server>:/var/tmp/`), then:
  ```bash
  ssh ops@<server>
  sudo -iu deploy
  cd /srv/eql/staging && export IMAGE_TAG=$(cat DEPLOYED)
  sed "s/tester@example.com/<email>/" /var/tmp/qa-complete-course.sql \
    | docker compose exec -T db psql -U eql -d eql -v ON_ERROR_STOP=1
  ```
  Server access and Compose usage: `server/deploy/README.md`.
- **Prod:** from the server over the UpCloud private network,
  `docker run --rm -i --network host postgres:18 psql '<admin URL>' -v ON_ERROR_STOP=1 < <script>`
  (see `server/deploy/README.md`).
- **Local:** see [Running it locally](#running-it-locally).

---

## 1. The `qa_mode` flag

One boolean on `public.users`, `false` by default. It is server-controlled — the
client can read its own value but cannot write it — so it is safe in production.

**Grant:**

```sql
update public.users set qa_mode = true where email = 'tester@example.com';
```

**Revoke:**

```sql
update public.users set qa_mode = false where email = 'tester@example.com';
```

**Who has it:**

```sql
select email, qa_mode from public.users where qa_mode;
```

### What it unlocks

| Affordance | Where | What it does |
|---|---|---|
| Skip-lesson (⏩) | Lesson player, just above the Check/Continue button, right-aligned | Completes the lesson immediately, counting every screen as correct. Runs the real completion path: progress is saved, linked quests unlock, the completion sheet appears. No mistakes are recorded. |

The icon is hidden while any sheet (feedback, exit, completion) is open.

> **The tester must reload the app after you flip the flag.** The profile is
> cached for 5 minutes by `useUserProfile`, so the change is not instant.

---

## 2. Set a user to 100% progress

Script: [`server/db/scripts/qa-complete-course.sql`](../../server/db/scripts/qa-complete-course.sql)

1. Open the file, replace `tester@example.com` in the `params` block with the
   target email. (The `course_id` there is Couple Foundations — change it only
   if you are targeting a different course.)
2. Run the whole file.

**Result:** dashboard shows 100%, every section / topic / lesson reads as
complete, all lessons are replayable an unlimited number of times, and the full
quest catalog is unlocked.

Safe to re-run — quests and activity rows are only added on a first completion, so
repeat runs do not duplicate quests or activity rows.

**Verify:**

```sql
select
  (select count(*) from public.user_lesson_progress ulp
     join public.users u on u.id = ulp.user_id
    where u.email = 'tester@example.com' and ulp.is_completed) as lessons_done,
  (select count(*) from public.user_course_progress ucp
     join public.users u on u.id = ucp.user_id
    where u.email = 'tester@example.com' and ucp.completed_at is not null) as course_done,
  (select count(*) from public.user_quests uq
     join public.users u on u.id = uq.user_id
    where u.email = 'tester@example.com') as quests_unlocked;
```

Expect `lessons_done` = the course's lesson count, `course_done` = 1,
`quests_unlocked` > 0.

---

## 3. Reset a user to zero

Script: [`server/db/scripts/qa-reset-progress.sql`](../../server/db/scripts/qa-reset-progress.sql)

Same routine: replace the email, run the file. It prints how many rows it
deleted per table.

Clears course progress, lesson progress, exercise mistakes, quests, and
activities. **Keeps** the account, the `qa_mode` flag, and `user_streaks`.

---

## Notes

- **Replaying a completed lesson rewinds the "current lesson" pointer** but does
  not undo the 100% state — `completed_at` is preserved, and it is what the UI
  reads. Nothing to clean up afterwards.
- **Streaks are never faked.** If a tester needs a specific streak, set
  `user_streaks` by hand.
- **Both scripts are transactional.** A failure rolls the whole thing back.

### Running it locally

Start the local stack first (`pnpm api:db`, then `pnpm --filter eql-server db:migrate` and
`db:seed -- --content --e2e`). The local Postgres listens on port 55432. To pipe a script into it:

```bash
sed "s/tester@example.com/test@eql.com/" server/db/scripts/qa-complete-course.sql | psql "postgres://postgres:postgres@127.0.0.1:55432/eql" -v ON_ERROR_STOP=1
```

Local test account: `test@eql.com` / `test`, via the hidden `/email-login` page.

---

**For developers:** [`dev_notes.md`](dev_notes.md) — how the skip-lesson feature
is wired and how to remove it.
