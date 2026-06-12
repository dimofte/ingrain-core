# docs/specs/ — Feature Specs & Plans Index

Feature specifications (organized by epic/feature) and implementation plans for smaller tasks. Specs & plans are authored with **speckit** (feature folders) and **superpowers** (`./plans`).

Specs are usually (not always) based on user stories from [`../core/epics.md`](../core/epics.md), which are tracked as GitHub issues. Even if implementation details in `epics.md` drift out of sync, the story structure remains authoritative for issue tracking.

> **Maintenance:** Keep this index current. When you add, move, rename, or remove a spec or plan under `docs/specs/`, update this file in the same change.

---

## Active specs

| Spec | Status | Summary |
|------|--------|---------|
| [content-seeding/](content-seeding/) | 🟡 In progress | Pipeline that converts published lessons from the sibling content repo (`eql/content`) into committed Supabase seed files (hierarchy rows + screen JSONB). [content-source-contract.md](content-seeding/content-source-contract.md) defines the source contract: filesystem-as-source-of-truth, `.publish.md` opt-in, content-id → UUIDv5 derivation, change detection / watermarking, and mapping into `courses → sections → topics → lessons → screens`. |

## Plans (`plans/`)

Superpowers-style implementation plans, named `YYYY-MM-DD-<feature>.md`. Task-by-task with `- [ ]` checkboxes.

| Plan | Status | Summary |
|------|--------|---------|
| [plans/2026-06-12-content-seeding-pipeline.md](plans/2026-06-12-content-seeding-pipeline.md) | 🟡 In progress | Implements the content-seeding spec as a Claude Code skill. Deterministic dependency-free Node scripts (`skills/content-seeding/`, `node:test`-tested) handle tree scanning, UUIDv5, hierarchy SQL, JSON validation, SQL emission and staleness detection; the single LLM step converts `.publish.md` lesson markdown → per-lesson `*.screens.json` (validated against `src/types/screen-content.ts`). |
| [plans/2026-06-11-src-reorganization.md](plans/2026-06-11-src-reorganization.md) | ✅ Done | Moved all source from the repo root into `src/` (`src/app`, `src/lib`, `src/types`, `src/ui/{components,hooks,stores,…}`) with no runtime change; `@/*` alias remapped with a fallback array so existing imports resolve unchanged. |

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
