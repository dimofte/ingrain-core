# QA Tools (skip-lesson + full-progress) — Design

**Date**: 2026-08-07
**Status**: approved
**Scope**: one boolean column on `public.users`, one overlay control in the
lesson player, two SQL scripts. No new tables, no new RPCs.

---

## Summary

Two QA affordances for testers exercising the deployed app:

1. **Skip a lesson.** A small icon above the Check/Continue button, aligned
   right, visible only to users whose `users.qa_mode` flag is `true`. Tapping it
   completes the lesson through the normal completion path, treating every
   screen as answered correctly.
2. **Jump a user to 100% course progress.** A SQL script, run by BD from the
   Supabase SQL editor, that backfills lesson progress and marks the course
   complete. All lessons then show as complete and stay replayable an unlimited
   number of times.

The only database schema change for either feature is the `qa_mode` column.

## Goals

- One per-user server-side switch controlling every QA affordance, off by
  default, safe to ship to production.
- Skip control at the requested position, added in **one** place rather than
  duplicated across the five screen components (Constitution §0).
- 100% progress with **zero** application-code change, working identically
  against the local and remote databases.
- A reset counterpart so a tester account can be cycled repeatedly.

## Non-Goals

- No in-app trigger for the 100%-progress feature. Testers do not need SQL
  access — BD runs the script for them. If self-service is ever needed, the
  upgrade path is a client-side loop over the existing `complete_lesson` RPC,
  which still adds no DB objects.
- No fabricated streak data. `user_streaks` is left untouched.
- No skip-a-single-screen control. Skip completes the whole lesson.
- No admin UI for flipping the flag. It is a SQL one-liner.

## Decisions

Settled with BD during brainstorming:

| Question | Decision |
|---|---|
| Who uses this, and where? | Testers on the **deployed** app, plus BD/agents locally. The skip icon therefore ships to production, gated server-side. |
| How deep does the 100% script go? | **Full backfill** — `user_lesson_progress` rows for every lesson, so `trg_lesson_completed` unlocks all quests and logs activities, plus the `user_course_progress` completion row. |
| Where does the skip icon live? | **Absolute-positioned overlay in `LessonPlayer`**, not per-screen and not in the header. One insertion point, requested position. |
| One flag or several? | **One** (`qa_mode`). Additional QA affordances reuse it. |
| Does skipping record mistakes? | **No.** Every screen counts as correct; no mistake rows, no mastery changes. |

---

## Part 1 — The flag

### Schema

`supabase/schemas/tables.sql`, on `public.users`, alongside the existing
`can_report` flag (line 23):

```sql
qa_mode BOOLEAN NOT NULL DEFAULT false
```

`can_report` is the precedent this feature copies throughout: a per-user boolean
that gates an in-lesson icon, read through `useUserProfile`, checked in the
component.

Schema-first workflow (Constitution VII): edit the schema file → `supabase stop`
→ `supabase db diff -f qa_mode` → review the generated migration → `supabase db
reset` → `pnpm db:types` to refresh `src/types/database.ts`.

### RLS

No policy change. `"Users can view own profile"`
(`supabase/schemas/rls-policies.sql:8`) already grants a user `SELECT` on their
own row, and nothing grants `qa_mode` write access to the client — only the
service role / SQL editor can flip it.

### Client

[`src/hooks/useUserProfile.ts`](../../../src/hooks/useUserProfile.ts): add
`qa_mode: boolean` to the `UserProfile` interface and `'qa_mode'` to the select
list. Nothing else changes — the query key, caching, and 5-minute `staleTime`
carry over.

### Flipping it

```sql
update public.users set qa_mode = true where email = 'tester@example.com';
```

Kept as a comment at the top of `supabase/scripts/qa-complete-course.sql` so the
whole QA toolkit is discoverable from one file.

### Production posture

This surface ships. It is **not** added to the "REMOVE BEFORE THE FIRST
PRODUCTION DEPLOY" list in `docs/core/project-context.md`, because unlike the
`/test/*` fixture routes it is inert for real users: default `false`, gated on a
server-side value the client cannot write. Instead, `project-context.md` gets a
short note recording it as an intentionally shipped, flag-gated QA surface, so a
future reader does not mistake it for an oversight.

---

## Part 2 — Skip-lesson control

### Placement

All five screen components share the same footer geometry: outer container
`padding="$5"` with `paddingTop="$8"`, and a `Button` with `paddingVertical="$4"`
pinned to the bottom of the flex column.

- [`InformationScreen.tsx:37`](../../../src/components/domain/lesson/screens/InformationScreen.tsx)
- [`MCQScreen.tsx:73`](../../../src/components/domain/lesson/screens/MCQScreen.tsx)
- [`MultiSelectScreen.tsx:93`](../../../src/components/domain/lesson/screens/MultiSelectScreen.tsx)
- [`MatchingScreen.tsx:156`](../../../src/components/domain/lesson/screens/matching/MatchingScreen.tsx)
- [`OrderingScreen.tsx:50`](../../../src/components/domain/lesson/screens/ordering/OrderingScreen.tsx)

That shared geometry is what makes a single overlay viable. The control renders
inside `LessonPlayer`'s `CONTENT_MAX_WIDTH` column as
`position="absolute"`, `bottom={78}`, `right={20}` — derived from `$5` bottom
padding (20) + button height (~52) + a 6px gap — so it sits flush above the
button and right-aligned with it, on every screen type.

Tamagui `Stack` with `position="absolute"` is universal (Constitution V); no
web-only CSS, no DOM elements.

### Alternatives rejected

| Approach | Why not |
|---|---|
| Pass a `qaSkip` node into each screen's button row | Six files touched and the same control written five times — against Constitution §0. |
| Put it in `LessonProgressHeader` beside the flag icon | One file and zero layout risk, but top-right rather than the requested position above the button. **Kept as the fallback** if the overlay proves visually fragile. |

### Visibility

Rendered only when `useUserProfile().data?.qa_mode === true`.

Hidden while the feedback sheet, exit sheet, or completion sheet is open — those
overlays cover the button, so there is nothing to sit above and nothing left to
skip.

Accepted trade-off: on `InformationScreen` the "Tap anywhere to continue
reading" hint occupies the same horizontal band. The icon is small (28px) and
right-aligned, so overlap should be minimal; if it reads badly in practice, fall
back to the header placement above.

### Behavior

A `skipLesson` handler added to
[`useLessonPlayer.ts`](../../../src/components/domain/lesson/useLessonPlayer.ts):

1. Fill `screenResults` with `'correct'` for every screen.
2. Clear `retryQueue`, exit `isRetryPhase`.
3. Call the existing `finishLesson()`.

`finishLesson` is unchanged, so skipping goes through the real completion path:
the `complete_lesson` RPC via the keyed offline-capable mutation
(Constitution III), quest unlocks through `trg_lesson_completed`, active-day
recording, and the post-lesson completion sheet. In review mode it exits to the
lesson list, matching normal review behavior.

No mistakes recorded, no mastery updates, no cross-lesson review side effects.

The handler works from any point in the lesson, including mid-retry-phase.

### Accessibility & test IDs

Per project conventions: `data-testid="qa-skip-lesson-button"`,
`accessibilityLabel="Skip lesson (QA)"`, `accessibilityRole="button"`, and a
44×44 touch target around the 28px icon.

### Testing

E2E (Constitution I): `e2e/tests/qa-skip-lesson.spec.ts`, mocking the profile row
the way [`lesson-feedback.spec.ts:52`](../../../e2e/tests/lesson-feedback.spec.ts)
already does for `can_report`:

- `qa_mode: false` → control absent.
- `qa_mode: true` → control present; one tap → completion sheet appears.

No unit tests: this is component wiring, not business logic.

---

## Part 3 — 100% progress scripts

Pure SQL. No application code, no schema beyond Part 1. Both scripts live in
`supabase/scripts/` and take an email at the top as the single parameter.

### Why SQL is enough

Course progress in the UI is derived from `user_course_progress`, not from
`user_lesson_progress`:

- [`courseStructure.ts:80`](../../../src/lib/utils/courseStructure.ts) —
  `computeCourseStructureStatuses` short-circuits on `completedAt`: when set,
  every section, topic, and lesson is `complete`.
- [`progress.ts:103`](../../../src/lib/api/progress.ts) — `fetchDashboardStats`
  returns 100% when `courseProgress.completed_at` is set.

Repeatability needs no change either:
[`LessonStepStrip.tsx:80`](../../../src/components/domain/lesson-list/LessonStepStrip.tsx)
— "complete and current steps are pressable to (re)open the lesson". There is no
replay counter and no lock.

### `qa-complete-course.sql`

1. `INSERT INTO public.user_lesson_progress (user_id, lesson_id, is_completed,
   completed_at)` for every lesson in the course, `ON CONFLICT (user_id,
   lesson_id) DO UPDATE`. This fires `trg_lesson_completed`, which unlocks every
   published quest linked to those lessons and writes `user_activities` rows.
2. `INSERT INTO public.user_course_progress` with `completed_at = now()` and the
   current pointers set to the last lesson/topic/section, `ON CONFLICT (user_id,
   course_id) DO UPDATE`.

Resulting state: dashboard 100%, all sections/topics/lessons complete, every
lesson replayable without limit, full quest catalog available.

Note on the trigger: `on_lesson_completed` only fires on first completion
(`false → true`), so re-running the script is idempotent for quests and
activities.

### Replay durability

Replaying a completed lesson calls `complete_lesson`, which rewinds
`current_lesson_id` to that lesson's successor. The 100% state survives anyway:
the `ON CONFLICT` clause preserves a non-null `completed_at`
(`functions.sql:242`), and `isCourseCompleted` overrides all pointer-derived
status. The dashboard's "continue" target falls back to the last lesson when the
course is complete (`progress.ts:85`).

### `qa-reset-progress.sql`

The inverse, for cycling a tester account: delete the user's rows from
`user_course_progress`, `user_lesson_progress`, `user_exercise_mistakes`,
`user_quests`, and `user_activities`. `user_streaks` is deliberately left alone,
consistently with the non-goal above.

---

## Files touched

| File | Change |
|---|---|
| `supabase/schemas/tables.sql` | `qa_mode` column on `public.users` |
| `supabase/migrations/<generated>` | Generated via `db diff`, reviewed |
| `src/types/database.ts` | Regenerated (`pnpm db:types`) |
| `src/hooks/useUserProfile.ts` | `qa_mode` in interface + select list |
| `src/components/domain/lesson/LessonPlayer.tsx` | Flag-gated overlay control |
| `src/components/domain/lesson/useLessonPlayer.ts` | `skipLesson` handler |
| `e2e/tests/qa-skip-lesson.spec.ts` | New spec |
| `supabase/scripts/qa-complete-course.sql` | New |
| `supabase/scripts/qa-reset-progress.sql` | New |
| `docs/core/project-context.md` | Note the flag-gated shipped QA surface |

`docs/specs/INDEX.md` is **not** updated now — per
[`docs/specs/CLAUDE.md`](../CLAUDE.md), plans are indexed when implemented, in
the change that lands the work.
