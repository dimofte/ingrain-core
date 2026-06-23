# Design: Quests (Daily Practice) — IRL Homework

**Date:** 2026-06-23
**Epic:** [Epic 5 — Real-World Practice & Homework](../../core/epics.md)
**Status:** Design (pending implementation plan)

> **Nomenclature:** internally these are **quests** (the "Daily practice" / out-of-app IRL items).
> This is a greenfield overhaul: we **drop** the legacy `practice_options` / `lesson_practice` /
> `user_practice` tables, their RPCs/trigger, and the legacy app code, and rebuild as `quests` /
> `user_quests`. The `lessons.lesson_type` enum value `'practice'` (in-app drills) is unrelated and
> **unchanged**.

---

## 1. Goal & scope

Let a user pick real-world practice tasks ("quests") unlocked by lessons, track them on the
dashboard, log completions (offline-capable), get help/tips, and re-take previously completed
quests. One DB row per (user, quest); the dashboard read must be cheap.

**In scope:** schema (`quests`, `user_quests`), RPCs, lesson→quest unlock trigger, dashboard quest
cards (all states), dot-rendering, help modal, post-lesson "available" modal, quest-list (Add) page,
offline-first logging, client-only "new" badge, removal of the legacy practice feature.

**Out of scope (deferred, schema leaves room):**
- Epic 5.7 weekly summary, Epic 5.8 dedicated archive view.
- **Content-pipeline authoring of quests** (content-repo format + `content-seeding` extension) — its
  own sub-project. This spec develops/tests against hand-written seeds.

## 2. Decisions (locked)

| Topic | Decision |
|---|---|
| Catalog source | Content-authored; a quest is unlocked by completing its linked lesson |
| Quest ↔ lesson | **Many quests per lesson**, each quest tied to exactly one lesson (FK, no junction) |
| Countable target | Per-quest `target_reps`, **lifetime cumulative** (no scheduled reset) |
| Per-user model | **Single row** per (user, quest); re-take reuses the row |
| Active cap | **5** `is_wip` quests on the dashboard; `Add` disabled at cap |
| Unlock flow | Post-lesson modal ("skill practice available" → *Check it out* / *Nvm*); manual add from list |
| "New" badge | **Client-only** (local storage), not persisted in DB |
| Offline | Optimistic + offline queue, reusing the lesson-completion pattern |
| Old backend | **Greenfield overhaul** — remove legacy practice structures |

## 3. Data model

### `quests` (catalog — content-authored, seeded)

| column | type | notes |
|---|---|---|
| `id` | uuid pk | |
| `lesson_id` | uuid → lessons(id) on delete cascade | unlocking lesson (1 lesson → N quests) |
| `title` | text not null | card text |
| `description` | text | help-modal body |
| `guidance` | text | optional extra help-modal copy |
| `tips` | text[] | help-modal tips |
| `quest_type` | text check in (`one_time`,`countable`) not null | |
| `target_reps` | smallint not null default 1 | N for countable; 1 for one_time |
| `display_order` | smallint default 0 | |
| `is_published` | boolean default false | |
| `created_at` | timestamptz default now() | |

### `user_quests` (per-user state — **one row per (user, quest)**)

PK `(user_id, quest_id)`.

| column | type | notes |
|---|---|---|
| `user_id` | uuid → users(id) cascade | |
| `quest_id` | uuid → quests(id) cascade | |
| `is_wip` | boolean default false | true ⇒ shown on dashboard |
| `progress_reps` | int default 0 | current-cycle count (may exceed target when "keep going") |
| `times_completed` | int default 0 | completed cycles ("2 times completed") |
| `total_reps` | int default 0 | lifetime taps (stats / future summaries) |
| `unlocked_at` | timestamptz | set when row created by unlock trigger; Add-list sort key |
| `first_added_at` | timestamptz | first time made `is_wip` |
| `current_added_at` | timestamptz | most recent add |
| `completed_at` | timestamptz | when current cycle reached target (null otherwise) |

**Index (cheap dashboard read):**
`CREATE INDEX idx_user_quests_wip ON user_quests(user_id) WHERE is_wip;`

RLS: owner-only (user_id = auth.uid()) on `user_quests`; `quests` readable when `is_published`.

## 4. Lifecycle & state rules

**Unlock.** Trigger on lesson completion (the same completion event used today for progress) inserts
`user_quests(user_id, quest_id, is_wip=false, unlocked_at=now())` for every published quest with
`quests.lesson_id = <completed lesson>`, `ON CONFLICT (user_id, quest_id) DO NOTHING`. "Unlocked" =
row exists. Existing progress is never disturbed.

**Add (cap 5).** `add_quest(user, quest)`:
- reject if the row is not unlocked (no row) or already `is_wip`;
- reject if the user already has 5 `is_wip` rows;
- set `is_wip=true`, `current_added_at=now()`, `first_added_at=coalesce(first_added_at, now())`;
- **re-take reset:** if the prior cycle was completed (`progress_reps >= target_reps`) → set
  `progress_reps=0`, `completed_at=null` (fresh cycle); if partial (never completed) → resume
  (keep `progress_reps`).

**Log a rep (`+`, countable).** `log_quest_rep(user, quest)`: `progress_reps++`, `total_reps++`; if
this tap makes `progress_reps == target_reps` → `times_completed++`, `completed_at=now()`. Logging
past target keeps incrementing `progress_reps`/`total_reps` but does **not** re-increment
`times_completed`.

**Complete (one_time).** `complete_one_time_quest(user, quest)`: `progress_reps=1`,
`total_reps++`, `times_completed++`, `completed_at=now()`.

**Undo last (menu).** `undo_last_rep(user, quest)`: `progress_reps = max(progress_reps-1, 0)`,
`total_reps = max(total_reps-1, 0)`; if this drops below target, `times_completed = max(-1, 0)` and
`completed_at=null`. For one_time, returns it to not-done.

**Remove (trash / menu).** `remove_quest(user, quest)`: `is_wip=false`. Keeps `progress_reps`,
`times_completed`, `total_reps` for history/list grouping.

**Completion never auto-removes** — the card stays on the dashboard in "keep going" state until the
user removes it.

All write RPCs are `SECURITY DEFINER`, `SET search_path = ''`, validate `auth.uid() = p_user_id`,
and log a `user_activities` event: `quest_added`, `quest_logged`, `quest_completed`, `quest_undo`,
`quest_removed`.

## 5. Dashboard card states

Card = `title` + `•••` menu (Remove, Undo last) + a footer row. Footer by state:

- **Countable, in progress:** `+` button · dot track · `?` help.
- **Countable, completed (`progress_reps >= target`):** `+` (keep going) · dots (target filled + one
  pale `next` dot) · trash · `?`.
- **One-time, not done:** green check button · `?`.
- **One-time, done:** dimmed/disabled check · trash · `?`.

`?` opens the help modal (title, description/guidance, tips). `Add` button below the list navigates
to the quest-list page; disabled when 5 are active.

## 6. Dot rendering (pure util, unit-tested)

For the current cycle: `done = min(progress_reps, target_reps)`, `todo = target_reps - done`.

1. If `done + todo <= 5` → render all individually (filled = done, outline = todo).
2. Else aggregate the **larger** group into one numbered `bigdot`. If `1 + smaller_group <= 5` → done.
3. Else aggregate the smaller group too (two bigdots).
4. Tie (`done == todo`) → aggregate the **completed** group first.

Order: done (left) → todo (right). Examples (target 10): `8/2` → bigdot(8) + 2 outline; `2/8` → 2
filled + bigdot(8); `5/5` → bigdot(5) + bigdot(5).

**Keep going** (`progress_reps > target`): render the done group via the same rules, then append one
pale `next` dot; if appending would exceed 5 units, the done group is aggregated to a bigdot.

## 7. App layer

**Remove (legacy):** `src/app/(tabs)/practice.tsx`, `src/components/domain/dashboard/PracticeCard.tsx`,
`src/lib/api/practice.ts`, `src/types/practice.ts`, the practice tab entry in
`src/app/(tabs)/_layout.tsx`, and related `routes.ts` / `queryKeys.ts` / `i18n` / `domain/index.ts`
references.

**Add (new):**
- `src/types/quest.ts` — `Quest`, `UserQuest`, `QuestType`, view-model for card state.
- `src/lib/api/quests.ts` — reads (dashboard WIP list, Add list) + RPC wrappers.
- `src/lib/utils/questDots.ts` — pure dot-aggregation util.
- `src/components/domain/quests/QuestCard.tsx` — all states from §5.
- `src/components/domain/quests/QuestHelpModal.tsx` — from WIP design.
- `src/components/domain/quests/QuestUnlockedModal.tsx` — post-lesson "available" modal.
- `src/app/(tabs)/quests/index.tsx` (or modal route) — the Add / quest-list page.
- Dashboard (`src/app/(tabs)/index.tsx` + `useDashboard.ts`) wires the WIP quest list.

**Reads.**
- Dashboard (cheap): `user_quests ⋈ quests WHERE user_id=? AND is_wip` (uses partial index).
- Add list: `user_quests ⋈ quests WHERE user_id=? AND NOT is_wip` ordered `unlocked_at DESC`. Client
  splits **fresh/partial** (`times_completed = 0`) vs **completed** (`times_completed > 0`); shows
  "completed N times" on the latter.

**"New" badge (client-only).** Local storage holds the set of seen `quest_id`s. Newly-unlocked quests
(unlocked set − seen set) render a `NEW` badge on the Add list; visiting the list marks them seen. The
post-lesson modal triggers when a just-completed lesson has ≥1 published quest.

**Offline-first.** Reuse the lesson-completion pattern (see
[offline-first plan](2026-06-14-offline-first-lesson-completion.md)): TanStack Query v5
`setMutationDefaults` per quest mutation key, optimistic `onMutate` cache update + `onError`
rollback, paused-mutation persistence via the existing `PersistQueryClientProvider`,
`resumePausedMutations()` on restore/reconnect, `onlineManager`/NetInfo already wired. Add/log/undo/
done/remove all enqueue + update cache optimistically.

## 8. Testing

- **Unit:** `questDots` (all aggregation/tie/keep-going cases); optimistic cache transforms.
- **DB/RPC:** add cap (6th rejected); log crossing target increments `times_completed` once;
  keep-going doesn't re-increment; undo crossing back decrements; re-take resets completed vs resumes
  partial; unlock trigger idempotency (`ON CONFLICT DO NOTHING`); RLS owner-only.
- **E2E (Playwright):** add → log → complete → keep going → remove → re-add (count shows 2); offline
  log persists across reconnect; cap disables `Add`; post-lesson modal → list with `NEW` badge.
- Green `pnpm tsc`, `pnpm lint`, existing suites.

## 9. Migration / removal notes

Schema-first ([supabase/CLAUDE.md](../../../supabase/CLAUDE.md)): edit `schemas/tables.sql`,
`indexes.sql`, `functions.sql`, `rls-policies.sql` to delete the legacy practice objects and add the
quest objects, then `supabase db diff`. The generated migration drops `practice_options`,
`lesson_practice`, `user_practice` and their functions/trigger (no production data to preserve —
confirm before applying to remote). Hand-written quest seeds live under `supabase/seeds/` until the
content pipeline sub-project lands.

## 10. Open questions / assumptions to confirm

- **Re-take of a *partial* (removed-before-completion) quest resumes progress** (only fully-completed
  re-takes reset to 0). Confirm this matches intent.
- Quest-list page: are already-`is_wip` quests **hidden** from the Add list (assumed yes) or shown as
  "added"?
- Does `Undo last` appear in the `•••` menu even when `progress_reps = 0` (assumed disabled/hidden)?
