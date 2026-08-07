# Primer pacing limits

**Date:** 2026-08-06
**Design:** [`docs/design/pacing-design.html`](../../design/pacing-design.html)
**Branch:** `claude/primer-pacing-limits-ux-4b71a0`

Slow the learner down when they try to take on too many **primers** (`lesson_type = 'theory'`) in one
day, without ever hard-blocking the app. Three surfaces change: the lesson-list step strip, the
dashboard hero, and the lesson-complete sheet.

---

## Rules

| Rule | Behaviour |
|---|---|
| **Soft limit** | Beyond the first primer of the day, the next primer **in a different topic** is de-emphasised but fully openable. |
| **Hard limit** | Once primers have been completed in **2 different topics** today, a primer in a **third** topic is held until tomorrow. Not pressable. |
| **Same topic** | Primers inside a topic already opened today are **never** limited. |
| **Drills** | `lesson_type = 'practice'` is never limited. |
| **Exception** | The opening arc — the course's **first topic** in `(section_order, topic.order)` order, i.e. 1.1 — is silently exempt: those primers never show a limit **and never count toward the day's tally**. |

A day that starts at the very beginning therefore runs 1.1 free, spends its first counted primer
on **2.1**, meets the **soft limit at 2.2** and the **hard limit at 2.3**.

Decision logic (pure function, `pacingForLesson`):

```
if lesson.lesson_type !== 'theory'          → 'none'
if lesson.topic is the course's first topic  → 'none'
if today's topics already include this topic → 'none'
if today's distinct topic count >= 2         → 'hard'
if today's primer count >= 1                 → 'soft'
                                             → 'none'
```

Only the single `current` lesson can carry a pacing state (the app has exactly one active topic /
current lesson at a time), so the whole feature is one chip, one note, one hero variant.

### Assumptions (stated, not asked)

- **Exempt topics don't count.** After 1.1 in one day the tally is still 0, so 2.1 is
  freely available. Worst-case opening day = 1 exempt + 2 counted primers. Alternative (count but
  don't limit) would block 2.1 on that same day; the design calls the opening arc "encouraged", so
  permissive wins.
- **Replays don't count.** `complete_lesson` only writes `completed_at` on the *first* completion
  (`WHERE is_completed = FALSE`), so re-reading an old primer never consumes the day's budget. Free.
- **"Continue tomorrow" closes the note.** It has no side effect beyond collapsing — flagged in the
  design file as an open question; implemented as a dismiss until decided.

---

## Data

**No schema change, no migration.** `user_lesson_progress` already stores `(user_id, lesson_id,
is_completed, completed_at)` with a self-row `SELECT` policy. Today's primers are derived:

1. Query `user_lesson_progress` for `is_completed = true` and `completed_at >= startOfLocalDay`.
2. Resolve each `lesson_id` to `{ lesson_type, topic_id }` from the **already-cached course
   structure** — no join, no second request.

Offline-first (Constitution III): the `completeLesson` mutation's `onMutate` appends the
just-completed lesson to the cached "today" list, so the limit engages immediately with no network.
`onSuccess` invalidates and server truth reconciles.

---

## Tasks

### 1 · Pacing engine (pure)

- [ ] `src/lib/utils/pacing.ts`
  - `export type PacingState = 'none' | 'soft' | 'hard'`
  - `EXEMPT_TOPIC_COUNT = 1`
  - `exemptTopicIds(sections)` — the first topic in hierarchy order.
  - `summarizeToday(completedLessonIds, sections)` → `{ primerCount, topicIds: Set<string> }`,
    skipping drills and exempt topics.
  - `pacingForLesson(lesson, topicId, today, exemptIds)` → `PacingState`.
  - `applyPacingToStructure(sections, today)` → new `SectionWithTopics[]` with `pacing` set on the
    `current` lesson (all others `'none'`). Returns the input unchanged when there is nothing to mark.
- [ ] `src/lib/utils/pacing.test.ts` — table-driven over every rule row above plus the exception,
      drills, same-topic, and the replay case.

### 2 · Types

- [ ] `LessonWithStatus` gains `pacing: PacingState` (defaults to `'none'` in
      `computeCourseStructureStatuses`, so every existing construction site stays valid).

### 3 · Query layer

- [ ] `queryKeys.progress.completedToday(userId, localDate)`.
- [ ] `src/lib/api/progress.ts` → `fetchLessonsCompletedToday(userId, localDate): Promise<string[]>`.
- [ ] `src/hooks/usePacing.ts` → `usePacing(courseId)`: joins `useCourseStructure` +
      the today query, returns `{ sections, today, atHardLimit, isPending, … }`.
- [ ] `queryClient.tsx`: `completeLesson` `onMutate` optimistically appends `lessonId` to the
      today-list cache; `onError` rolls back; `invalidateAfterCompletion` invalidates the key.

### 4 · Lesson list

- [ ] `LessonStepStrip`: two new chip states.
  - `soft` — teal ring, 34px, unfilled, keeps its kind label, pressable.
  - `hard` — dashed `$textTertiary` ring, hourglass icon, label `TOMORROW`, standard chip shadow,
    full opacity (must not read as `locked`, which is solid at 0.5), **not** pressable.
- [ ] `PacingNote` (new, `lesson-list/`): the explanation line + the soft-limit links.
  - hard → always visible, `$textTertiary`.
  - soft → folded shut until the chip is tapped; then `$textPrimary`, 12px, centered, maxWidth 350,
    followed 8px later by `Continue now` (muted) · `Continue tomorrow` (primary, 700), both
    underlined with a 44px tap target.
  - the soft note stays mounted while shut and animates its measured height in **both**
    directions (same `quicker` curve as the topic row), so dismissing it folds away rather than
    blinking out from under a row that is still gliding.
- [ ] `TopicCard`:
  - a limited active topic renders **collapsed by default but expandable** (chevron + press),
    reusing the completed-row behaviour.
  - tapping a `soft` chip toggles the note instead of navigating; `Continue now` navigates.
  - while a limit is in effect every row would otherwise be shut, so the lesson list auto-expands
    the **last topic opened** — the one the 'Latest topic' hero names and the note points back at.
    Never the limited topic itself. Only ever opens a row; a row the user then collapses stays shut.
- [ ] i18n keys under `topicCard.pacing.*`.

### 5 · Dashboard hero

- [ ] `DashboardHero` gains `variant: 'next' | 'latestTopic'`.
  - `latestTopic` — shown on a day the user has completed a **counting** primer **and its anchor
    drill**. A primer alone is half a topic, and while its anchor is the obvious next step the hero
    should still point at it, so the switch waits (`isAnchorPending`). A primer with no anchor after
    it waits for nothing. The exempt opening arc doesn't count, so finishing 1.1 leaves the coral
    card in place either way. Deep-teal gradient `#3d7582 → #4e8a96`, min-height 112, 19px title,
    shrunken bookmark; label **Latest topic**, title = last completed topic, body = its teaser.
  - Body fallback when the topic has no teaser: the existing
    `dashboard.hero.description.continueJourney` placeholder normally, **“Let it settle.”** at the
    hard limit.
  - `cursor: pointer` on the card — RNW renders it as a div, which otherwise shows a text caret.
- [ ] `useDashboard`: expose `lastCompletedTopic`, `primersToday`, `anchorPending` and `atHardLimit`.
- [ ] Dashboard screen: `showLatestTopic = primersToday > 0 && !anchorPending && lastCompletedTopic`. **Both variants
      tap through to the lesson list** — the hero names what was last learned, it doesn't reopen it.

### 6 · Lesson complete sheet

- [ ] `LessonCompleteSheet` gains `hideContinue?: boolean`. All strings unchanged; when set, the
      "Continue learning" primary is dropped and the existing secondary is promoted to the single
      primary-styled action — *Back to dashboard*, or *See practice* when quests unlocked.
- [ ] `useLessonPlayer`: after completion, compute pacing against the (optimistically advanced)
      structure; set `hideContinue` when the next lesson is a primer at the soft or hard limit.

### 7 · Tests

- [ ] `src/lib/utils/pacing.test.ts` (above).
- [ ] `e2e/tests/pacing-limits.spec.ts` — REST-mocked like `lesson-list-topics.spec.ts`:
      soft chip + folded note, tap reveals note and links, hard chip + always-visible note and no
      links, the collapsed-but-expandable limited topic, and the auto-expanded latest topic.
- [ ] `pnpm tsc`, `pnpm lint`, `pnpm test:unit` clean.

### 8 · Docs

- [ ] `docs/specs/INDEX.md` — list this plan (implemented).

---

## Out of scope

- Making "Continue tomorrow" do anything (reminder / navigation) — open question in the design file.
- Changing the topic tag on a hard-limited row (still reads `UP NEXT`).
- Any server-side enforcement: the hard limit is a UI affordance, not an authorisation boundary.
