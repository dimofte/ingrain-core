# E2E Re-fixture After Course 1 Section 1 Dispersal

> Small, mechanical test-maintenance task. Not urgent — the app, seeds, and local DB are correct and green. Only the E2E suite's hardcoded fixture lesson is stale.

**Goal:** Re-point the E2E suite's canonical fixture lesson off the now-deleted Course 1 lesson 1.1 ("When Nothing Means Something") onto a surviving lesson (the Pause), so `pnpm test` is green again.

## Why

The content repo dissolved Course 1's old Section 1 (a dispersal refactor): lesson **1.1 "When Nothing Means Something"** was merged into Section 3 and removed, and Section 2 was renumbered (the Pause is now the opener, `01-02-01`). Seeds were regenerated and the local DB reset cleanly — see the seed commit `content: regenerate seeds (31 lessons)`.

The E2E suite hard-codes lesson 1.1 as its standard fixture lesson (UUID `c5285ab7…`, name "When Nothing Means Something"). Tests that fully mock content still pass, but the ones that navigate to the lesson and load **real screens from the DB** now render nothing — the lesson no longer exists. **34 tests fail**, all with `expect(getByTestId('lesson-content-container')).toBeVisible()` → element not found (concentrated in `lesson-exit.spec.ts` and `lesson-completion-offline.spec.ts`).

## The fix — id/name remap

Replace the dead Section-1 constants with the surviving Pause lesson (Course 1 › Section 2 › Topic 1):

| Constant | Old (removed 1.1) | New (Pause, `01-02-01`) |
|---|---|---|
| `THEORY_LESSON_ID` | `c5285ab7-e1a6-506a-9e93-a4cc07752b1e` | `5ce4b743-14f7-5878-bbc0-5185e7c337d8` |
| `PRACTICE_LESSON_ID` | `9d5bf58d-65d0-55f8-a474-3bb611de7595` | `53b24e78-4ebc-5af7-b435-40ea44ff6c6a` (Pause anchor `01-02-01-02`) |
| `SECTION_ID` | `d1664e1a-e545-52ff-9c0c-9742740c1a95` | `34f9b3cb-52b1-55c0-90ac-4d6b4f207123` (Section 2) |
| `section_order` in mocks | `1` | `2` |
| lesson name | `When Nothing Means Something` | `The Pause That Saves` |
| `COURSE_ID` | `db277c9e-…` | unchanged |

(Topic id for the Pause, if any test needs it: `c137fc95-6d84-57ac-9339-c482608c1985`.)

These UUIDs are the deterministic UUIDv5 content ids; verify against the current seeds before applying:
`grep -rl 5ce4b743 supabase/seeds/content/01/sql/` should point at `01-02-01-01.sql`.

## Affected specs (12 — grep `When Nothing Means Something` / the dead UUIDs)

`lesson-exit`, `lesson-completion-offline` (these two hold the failing real-screen navigations), plus `active-days`, `lesson-list-topics`, `mistake-repetition`, `progress-indicators`, `settings-navigation`, `first-time-dashboard`, `lesson-theory`, `dashboard-lesson-list`, `lesson-feedback`, `lesson-practice` (these reference the name/UUID inside full mocks and currently pass, but should be updated for consistency so the fixture is uniform).

## Steps

1. Consider extracting the fixture constants into one shared helper (e.g. `e2e/fixtures/lesson.ts`) so the next content renumber is a one-line change instead of a 12-file sweep. Optional but recommended.
2. Apply the remap table above across the affected specs (or the shared helper).
3. `pnpm supa:start && supabase db reset` (ensure the local DB has the current seeds).
4. `pnpm tsc && pnpm test` — gate: green.

## Out of scope

Content authoring, seed changes (seeds are already correct), and the separate future task of authoring Course 1's new intro section (which will re-populate old Section 1).
