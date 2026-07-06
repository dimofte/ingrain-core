# Design: Quests (Daily Practice) — IRL Homework

**Date:** 2026-06-23 · **Revised:** 2026-06-30 (UX update: status enum, pause/archive, client-only unlock badge, simplified dots)
**Epic:** [Epic 5 — Real-World Practice & Homework](../../core/epics.md)
**Status:** Design (pending implementation plan)
**Reference design:** [`docs/design/design.html`](../../design/design.html) — dashboard quest cards, dot-states, catalog page (Available/Active/Archived), detail sheet.

> **Nomenclature:** internally these are **quests** (the "Daily practice" / out-of-app IRL items).
> This is a greenfield overhaul: we **drop** the legacy `practice_options` / `lesson_practice` /
> `user_practice` tables, their RPCs/trigger, and the legacy app code, and rebuild as `quests` /
> `user_quests`. The `lessons.lesson_type` enum value `'practice'` (in-app drills) is unrelated and
> **unchanged**.

---

## 1. Goal & scope

Let a user pick real-world practice tasks ("quests") unlocked by lessons, track them on the
dashboard, log completions (offline-capable), get help/tips, pause/archive them, and re-take
previously completed quests. One DB row per (user, quest); the dashboard read must be cheap.

**In scope:** schema (`quests`, `user_quests`), RPCs, lesson→quest unlock trigger, dashboard quest
cards (all states), dot-rendering, detail sheet (help + tips + actions), post-lesson "available"
modal, quest catalog page (Available/Active/Archived tabs), offline-first logging, DB-backed unlock
badge, removal of the legacy practice feature.

**Out of scope (deferred, schema leaves room):**
- Epic 5.7 weekly summary, Epic 5.8 dedicated archive analytics.
- **Content-pipeline authoring of quests** (content-repo format + `content-seeding` extension) — its
  own sub-project. This spec develops/tests against hand-written seeds.

## 2. Decisions (locked)

| Topic | Decision |
|---|---|
| Catalog source | Content-authored; a quest is unlocked by completing its linked lesson |
| Quest ↔ lesson | **Many quests per lesson**, each quest tied to exactly one lesson (FK, no junction) |
| Countable target | Per-quest `target_reps`, **lifetime cumulative** per cycle (no scheduled reset). Authored `target_reps ≤ 18` (UI dot cap) |
| Per-user model | **Single row** per (user, quest); re-take reuses the row |
| Status | **`status` enum** `available` / `active` / `archived` (replaces the old `is_wip` boolean) |
| Completed invariant | A fully completed quest is only ever **active** ("keep going") or **archived** — **never available** |
| Active cap | **5** `active` quests on the dashboard; `Add to practice` disabled at cap |
| Pause / Archive | **Pause** (incomplete only) → `available`, keeps progress. **Archive** (any progress, any time) → `archived` |
| Re-activation | On any move *into* `active`: if prior cycle completed → reset to 0; else resume |
| Unlock flow | Post-lesson modal ("skill practice available" → *Check it out* / *Nvm*); manual add from catalog |
| Unlock badge | **Client-only** (local storage of seen `quest_id`s): count on the dashboard "Add" button + per-row `NEW` badges in Available |
| Offline | Optimistic + offline queue, reusing the lesson-completion pattern |
| Old backend | **Greenfield overhaul** — remove legacy practice structures |

## 3. Data model

### `quests` (catalog — content-authored, seeded)

| column | type | notes |
|---|---|---|
| `id` | uuid pk | |
| `lesson_id` | uuid → lessons(id) on delete cascade | unlocking lesson (1 lesson → N quests) |
| `title` | text not null | card text |
| `description` | text | detail-sheet body |
| `guidance` | text | optional extra detail-sheet copy |
| `tips` | text[] | detail-sheet tips |
| `quest_type` | text check in (`one_time`,`countable`) not null | |
| `target_reps` | smallint not null default 1 | N for countable (≤18); 1 for one_time |
| `display_order` | smallint default 0 | |
| `is_published` | boolean default false | |
| `created_at` | timestamptz default now() | |

### `user_quests` (per-user state — **one row per (user, quest)**)

PK `(user_id, quest_id)`.

| column | type | notes |
|---|---|---|
| `user_id` | uuid → users(id) cascade | |
| `quest_id` | uuid → quests(id) cascade | |
| `status` | text check in (`available`,`active`,`archived`) not null default `available` | `active` ⇒ shown on dashboard |
| `progress_reps` | int default 0 | current-cycle count (may exceed target when "keep going") |
| `times_completed` | int default 0 | completed cycles ("2 times completed") |
| `total_reps` | int default 0 | lifetime taps (stats / future summaries) |
| `unlocked_at` | timestamptz | set when row created by unlock trigger; catalog sort key |
| `first_added_at` | timestamptz | first time made `active` |
| `current_added_at` | timestamptz | most recent add/activation |
| `completed_at` | timestamptz | when current cycle reached target (null otherwise / after reset) |

**Index (cheap dashboard read):**
`CREATE INDEX idx_user_quests_active ON user_quests(user_id) WHERE status = 'active';`

RLS: owner-only (`user_id = auth.uid()`) on `user_quests`; `quests` readable when `is_published`.

## 4. Lifecycle & state rules

Statuses: **`available`** (unlocked, off-dashboard: fresh or paused-partial) · **`active`** (on
dashboard) · **`archived`**.

**Unlock.** Trigger on lesson completion (the same completion event used for progress) inserts
`user_quests(user_id, quest_id, status='available', unlocked_at=now())` for every published quest
with `quests.lesson_id = <completed lesson>`, `ON CONFLICT (user_id, quest_id) DO NOTHING`.
"Unlocked" = row exists. Existing progress is never disturbed.

**Add to practice (cap 5).** `add_quest(user, quest)`:
- reject if no row (not unlocked) or already `active`;
- reject if the user already has 5 `active` rows;
- set `status='active'`, `current_added_at=now()`, `first_added_at=coalesce(first_added_at, now())`;
- **re-activation reset:** if `completed_at` is set (prior cycle completed) → `progress_reps=0`,
  `completed_at=null` (fresh cycle); else resume (keep `progress_reps`).

**Unarchive.** `unarchive_quest(user, quest)` = same as Add (archived → active, same cap + reset
rule). The catalog renders this as **Unarchive** (or **Repeat** when the archived quest was
completed).

**Pause (incomplete only).** `pause_quest(user, quest)`: requires `status='active'` and not complete
(`progress_reps < target_reps`); set `status='available'`. Keeps `progress_reps`. (Used by the
dashboard `•••` sheet and the Active catalog rows.)

**Archive (any progress).** `archive_quest(user, quest)`: set `status='archived'` from `available`
or `active`. Keeps `progress_reps` / `times_completed`. The dashboard trash icon (shown only when
the card is complete) and the detail-sheet **Archive** action both call this; catalog rows expose
Archive for incomplete quests too.

**Repeat (new cycle in place).** `repeat_quest(user, quest)`: requires `status='active'` and
complete; `progress_reps=0`, `completed_at=null` — starts a fresh cycle without leaving the
dashboard. (`times_completed` unchanged until the new cycle completes.)

**Log a rep (`+`, countable).** `log_quest_rep(user, quest)`: `progress_reps++`, `total_reps++`; if
this tap makes `progress_reps == target_reps` → `times_completed++`, `completed_at=now()`. Logging
past target keeps incrementing `progress_reps`/`total_reps` but does **not** re-increment
`times_completed`. Disabled at the 18-dot cap.

**Complete (one_time).** `complete_one_time_quest(user, quest)`: `progress_reps=1`, `total_reps++`,
`times_completed++`, `completed_at=now()`.

**Undo last (sheet).** `undo_last_rep(user, quest)`: `progress_reps = max(progress_reps-1, 0)`,
`total_reps = max(total_reps-1, 0)`; if this drops below target, `times_completed =
max(times_completed-1, 0)` and `completed_at=null`. For one_time, returns it to not-done.

**Completion never auto-removes** — a completed countable card stays on the dashboard in "keep
going" state (with `+` for extra reps, a `next` ring, trash + `•••`) until the user removes it.

All write RPCs are `SECURITY DEFINER`, `SET search_path = ''`, validate `auth.uid() = p_user_id`,
and log a `user_activities` event: `quest_added`, `quest_logged`, `quest_completed`, `quest_undo`,
`quest_paused`, `quest_archived`, `quest_repeated`. (The unlock badge is client-only — no RPC.)

## 5. Dashboard card states

Card = `title` + a footer row. The footer's `•••` opens the **detail sheet** (§5b). Footer by state:

- **Countable, in progress:** `+` button · dot track · `•••`.
- **Countable, completed (`progress_reps ≥ target`):** `+` (keep going) · dots (filled + one pale
  `next` ring while `< 18`) · trash (= archive) · `•••`.
- **Countable, maxed (18 reps):** `+` disabled · 18 filled dots (no `next` ring) · trash · `•••`.
- **One-time, not done:** green check button · status label ("Your move") · `•••`.
- **One-time, done:** dimmed/disabled check · status label ("Nailed it") · trash (= archive) · `•••`.

Below the list: **"Add a skill to practice"** button → navigates to the catalog page. Carries the
unlock badge (§7). Disabled visual when 5 are active (still navigable to view the catalog).

### 5b. Detail sheet (`•••`)

Bottom sheet (per design `bs-*`): eyebrow (lesson) + title, `description`/`guidance`, `tips`, and a
pinned footer:
- **Countable:** progress dots + **Undo last** link; primary action = **Pause** (if incomplete) /
  **Archive** (if complete).
- **One-time:** "Marked done…" status line; **Undo** + **Archive**.

(Archive is always reachable here for completed quests; Pause for incomplete. The richer
Add/Pause/Archive/Unarchive/Repeat matrix lives on the catalog rows.)

## 6. Dot rendering (pure util, unit-tested)

Simple individual dots — **no aggregation/bigdots**. The track wraps into rows of **6**, max **3
rows = 18 dots**. Given `progress_reps` (p) and `target_reps` (t ≤ 18):

1. `filled = min(p, 18)` filled dots.
2. If `p < t` → append `t - p` outline (to-go) dots. (total = t ≤ 18)
3. Else if `p < 18` → append **one** pale `next` ring (keep-going invite).
4. Else (`p ≥ 18`) → nothing; `+` is disabled.

Examples (t=10): `8/10` → 8 filled + 2 outline; `16` reps → 16 filled + 1 `next`; `18` → 18 filled,
no ring, `+` disabled. The util returns an ordered list of `{kind: 'filled'|'outline'|'next'}` for
both the card track and the sheet/catalog dot rows.

## 7. Unlock badge (client-only)

Local storage holds the set of **seen** `quest_id`s (per user, persisted via the same storage layer
as React Query). "New" = the user's unlocked `quest_id`s − the seen set.
- **Dashboard "Add a skill" button:** shows a **count** of new (unlocked-but-unseen) quests.
  Computed locally from the already-loaded quest list; no extra query/column.
- **Catalog Available rows:** per-row `NEW` badge while the `quest_id` is not in the seen set.
- **Clearing:** opening the catalog page adds the currently-unlocked `quest_id`s to the seen set →
  badge clears. Local to the device (acceptable: chosen over DB for performance).
- **Post-lesson modal** still triggers when a just-completed lesson has ≥1 published quest
  ("skill practice available" → *Check it out* / *Nvm*).

## 8. Catalog page (Add / quest list)

Sticky header (back + "Daily Practice") + a 3-segment control: **Available · Active · Archived**.
Rows sorted **recent first** (`unlocked_at`/`current_added_at` desc). A row expands to reveal
`description`, a tip, the dot row, and an action row. No internal split within Available (recent-first
+ `NEW` badge is enough). Actions by tab:

| Tab | Contents | Row actions |
|---|---|---|
| **Available** | fresh (never added) + paused-partial; `NEW` badge on unseen | **Add to practice** (primary) + **Archive** (icon) |
| **Active** | mirror of dashboard (`active`) | in-progress: **Pause** + Archive; completed: **Archive** + **Repeat** |
| **Archived** | archived (completed show "✓ completed N times") | **Unarchive** (completed: **Repeat** — resets to 0 on activation) |

**Reads.**
- Dashboard (cheap): `user_quests ⋈ quests WHERE user_id=? AND status='active'` (partial index).
- Catalog: `user_quests ⋈ quests WHERE user_id=?` split client-side by `status`.

**Offline-first.** Reuse the lesson-completion pattern (see
[offline-first plan](2026-06-14-offline-first-lesson-completion.md)): TanStack Query v5
`setMutationDefaults` per quest mutation key, optimistic `onMutate` cache update + `onError`
rollback, paused-mutation persistence via the existing `PersistQueryClientProvider`,
`resumePausedMutations()` on restore/reconnect, `onlineManager`/NetInfo already wired.
Add/log/undo/done/pause/archive/unarchive/repeat all enqueue + update cache optimistically. (The
seen set is plain local storage, not a mutation.)

## 9. App layer

**Remove (legacy):** `src/app/(tabs)/practice.tsx`, `src/components/domain/dashboard/PracticeCard.tsx`,
`src/lib/api/practice.ts`, `src/types/practice.ts`, the practice tab entry in
`src/app/(tabs)/_layout.tsx`, and related `routes.ts` / `queryKeys.ts` / `i18n` / `domain/index.ts`
references.

**Add (new):**
- `src/types/quest.ts` — `Quest`, `UserQuest`, `QuestType`, `QuestStatus`, view-model for card state.
- `src/lib/api/quests.ts` — reads (dashboard active list, catalog list) + RPC wrappers.
- `src/lib/quests/seenStore.ts` — local-storage seen-set for the unlock badge (§7).
- `src/lib/utils/questDots.ts` — pure dot util (§6).
- `src/components/domain/quests/QuestCard.tsx` — all dashboard states from §5.
- `src/components/domain/quests/QuestDetailSheet.tsx` — `•••` sheet (§5b).
- `src/components/domain/quests/QuestUnlockedModal.tsx` — post-lesson "available" modal.
- `src/app/(tabs)/quests/index.tsx` (or modal route) — the catalog page (§8).
- Dashboard (`src/app/(tabs)/index.tsx` + `useDashboard.ts`) wires the active quest list + badge.

## 10. Testing

- **Unit:** `questDots` (in-progress / keep-going / maxed / one-time, t≤18 edges); optimistic cache
  transforms for each mutation.
- **DB/RPC:** add cap (6th rejected); log crossing target increments `times_completed` once;
  keep-going doesn't re-increment; undo crossing back decrements; re-activation resets completed vs
  resumes partial; pause rejected when complete; archive allowed from any status; repeat resets in
  place; unlock trigger idempotency (`ON CONFLICT DO NOTHING`); RLS owner-only.
- **Unit (seen store):** new-count = unlocked − seen; opening catalog clears the badge.
- **E2E (Playwright):** add → log → complete → keep going → archive → unarchive (count shows 2);
  pause partial → reappears in Available → re-add resumes; offline log persists across reconnect;
  cap disables Add; post-lesson modal → catalog with `NEW` badge + dashboard add-button count clears
  on catalog open.
- Green `pnpm tsc`, `pnpm lint`, existing suites.

## 11. Migration / removal notes

Schema-first ([supabase/CLAUDE.md](../../../supabase/CLAUDE.md)): edit `schemas/tables.sql`,
`indexes.sql`, `functions.sql`, `rls-policies.sql` to delete the legacy practice objects and add the
quest objects, then `supabase db diff`. The generated migration drops `practice_options`,
`lesson_practice`, `user_practice` and their functions/trigger (no production data to preserve —
confirm before applying to remote). Hand-written quest seeds live under `supabase/seeds/` until the
content pipeline sub-project lands.

## 12. Resolved questions

- **Pause vs Archive:** Pause ↔ `available` (incomplete, keeps progress); Archive allowed from any
  status/progress → `archived`. Dashboard trash (completed only) = archive shortcut.
- **Completed quests** are never `available` — only `active` ("keep going") or `archived`. So
  Available = fresh + partial; the fresh-vs-completed separation is the Available↔Archived boundary.
- **Re-take:** activation resets to 0 iff the prior cycle was completed; partial quests resume.
- **Unlock badge** is client-only (local-storage seen set) — count on the dashboard Add button +
  per-row `NEW` badges; cleared on catalog open. Chosen over DB for performance (device-local).
- **Available internal split:** none (recent-first + `NEW` badge suffices).
- **Repeat on an active completed card:** kept (starts a new cycle in place).
