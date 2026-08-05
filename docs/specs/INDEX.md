# docs/specs/ — Feature Specs & Plans Index

Feature specifications (organized by epic/feature) and implementation plans for smaller tasks. Specs & plans are authored with **speckit** (feature folders) and **superpowers** (`./plans`).

Specs are usually (not always) based on user stories from [`../core/epics.md`](../core/epics.md), which are tracked as GitHub issues. Even if implementation details in `epics.md` drift out of sync, the story structure remains authoritative for issue tracking.

> **Maintenance:** Keep this index current. When you add, move, rename, or remove a spec under `docs/specs/`, update this file in the same change. Plans are listed **once implemented** (not at creation). See [`CLAUDE.md`](CLAUDE.md) for the full spec & plan conventions.

---

## Plans (`plans/`)

Superpowers-style implementation plans, named `YYYY-MM-DD-<feature>.md`. Task-by-task with `- [ ]` checkboxes. **A plan is listed here once it has been implemented** — not when the plan file is first written.

| Plan | Summary |
|------|---------|
| [plans/2026-08-04-ordering-exercise-redesign.md](plans/2026-08-04-ordering-exercise-redesign.md) | Rebuilds the ordering exercise as the drag-to-reorder card stack from `docs/design/design-lesson.html`: every step on screen from the start, each carrying its position as an oversized watermark numeral, reordered by pressing anywhere on a card and dragging. Replaces the old word-bank/notebook screen and its correct-order dump. Adds the content repo's feedback model to `OrderingContent` — an optional completion line plus an optional per-phrase error piece that fires when a phrase is placed before its predecessor (relative order, not adjacency) — validated in both repos and carried through the converter. ✓ marks cards in their correct slot, ✗ only the ones whose piece fired, everything else stays neutral; notes are listed in on-screen order. New `screens/ordering/` folder splits pure logic, gesture/animation, and visuals; hidden `/ordering-test` route is the manual-QA and e2e fixture. Design: [plans/2026-08-04-ordering-exercise-redesign-design.md](plans/2026-08-04-ordering-exercise-redesign-design.md). |
| [plans/2026-07-17-lesson-display-metadata.md](plans/2026-07-17-lesson-display-metadata.md) | Per-lesson display overrides (`label`/`icon`/`name`) authored in the content repo's topic `info.yaml` `lessons:` block, so one topic can hold several primers that render as distinct nodes. Extends `parseInfoYaml` to read the nested block, threads the overrides through `scanTree` → `gen-hierarchy.mjs` → two new nullable columns (`lessons.label`, `lessons.icon`) → `LessonStepStrip`. Overrides only: unauthored fields stay NULL and fall back to the render layer's existing kind-defaults (`KIND_I18N`/`KIND_ICON`), keeping default labels translatable; icon names resolve through a curated `ICON_REGISTRY` allowlist. Design: [plans/2026-07-14-lesson-display-metadata-design.md](plans/2026-07-14-lesson-display-metadata-design.md). |
| [plans/2026-06-30-quests-daily-practice-implementation.md](plans/2026-06-30-quests-daily-practice-implementation.md) | Greenfield "quests" (daily-practice) feature replacing legacy `practice_options`/`lesson_practice`/`user_practice`. New `quests`/`user_quests` tables + 6 `SECURITY DEFINER` RPCs (add/pause/archive/repeat/log/undo) + quest-unlock branch in the `on_lesson_completed` trigger. App layer: `questDots`/`questCache` utils, offline-first keyed mutations, dashboard quest cards + detail sheet, Available/Active/Archived catalog page, client-only unlock badge (Zustand seen-set) + post-lesson modal. Design: [plans/2026-06-23-quests-daily-practice-design.md](plans/2026-06-23-quests-daily-practice-design.md). |
| [plans/2026-06-15-markdown-lesson-content-design.md](plans/2026-06-15-markdown-lesson-content-design.md) | Render markdown in all lesson text (info paragraphs, question stems, answers/options, feedback). Adds a themed `<Markdown>` UI component (`src/components/ui/Markdown.tsx`) backed by `react-native-marked`'s `useMarkdown` hook + a custom Tamagui `Renderer`, with `inline` (bold/italic) and `block` (lists, blockquotes) variants; swaps the six lesson screen components off raw `<Text>`. (Design doc; implemented directly per the approved design.) |
| [plans/2026-06-13-seed-noop-lesson-hash-plan.md](plans/2026-06-13-seed-noop-lesson-hash-plan.md) | Make re-applying content seeds to an already-populated DB a true no-op for unchanged lessons. Adds a nullable `lessons.seed_hash`; the generated per-lesson SQL is wrapped in a `DO`-block guard (`seed_hash IS DISTINCT FROM <hash>`) that skips the shift/upsert/prune unless the lesson's screens hash changed — avoiding redundant writes, `updated_at` churn, and FK cascades into `user_exercise_mistakes`. Design: [plans/2026-06-13-seed-noop-lesson-hash-design.md](plans/2026-06-13-seed-noop-lesson-hash-design.md). |
| [plans/2026-06-12-content-seeding-pipeline.md](plans/2026-06-12-content-seeding-pipeline.md) | Implements the content-seeding spec as a Claude Code skill. Deterministic dependency-free Node scripts (`skills/content-seeding/`, `node:test`-tested) handle tree scanning, UUIDv5, hierarchy SQL, JSON validation, SQL emission and staleness detection; the single LLM step converts `.publish.md` lesson markdown → per-lesson `*.screens.json` (validated against `src/types/screen-content.ts`). |
| [plans/2026-06-11-src-reorganization.md](plans/2026-06-11-src-reorganization.md) | Moved all source from the repo root into `src/` (`src/app`, `src/lib`, `src/types`, `src/ui/{components,hooks,stores,…}`) with no runtime change; `@/*` alias remapped with a fallback array so existing imports resolve unchanged. |

## Completed specs (`archive/`)

Implemented features, kept for reference.

| Spec | Summary |
|------|---------|
| [archive/001-unified-oauth-auth/](archive/001-unified-oauth-auth/) | Single auth screen with OAuth providers (Google; Apple gated) — no separate sign-up vs login. |
| [archive/001-dashboard-lesson-list/](archive/001-dashboard-lesson-list/) | Dashboard overview (streak, active practice, continue-learning) and the lesson-list screen. |
| [archive/002-2-auth/](archive/002-2-auth/) | Email/password authentication & onboarding with 30-day session persistence and auth-state guards. |
| [archive/003-onboarding-design-fixes/](archive/003-onboarding-design-fixes/) | Onboarding flow + visual design fixes/polish. |
| [archive/004-schema-first-db/](archive/004-schema-first-db/) | Schema-first DB workflow: `supabase/schemas/*` authoritative, migrations generated; baseline schema. |
| [archive/adaptive-repetition-queue/](archive/adaptive-repetition-queue/) | Re-injects previously failed exercises into later lessons (`user_exercise_mistakes`) for adaptive review. |
| [archive/lesson-integration/](archive/lesson-integration/) | Wiring the lesson engine end-to-end (screens, validation, completion) against live data. |
| [archive/topic-hierarchy/](archive/topic-hierarchy/) | Inserted a `topics` level between sections and lessons (`courses → sections → topics → lessons`). |
