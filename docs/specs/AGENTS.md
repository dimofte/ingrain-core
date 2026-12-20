# `docs/specs/` — Spec & Plan Conventions

Rules for the feature specs and implementation plans under this folder. The index of what lives here is [`INDEX.md`](INDEX.md).

## What lives here

- **Feature specs (speckit):** `docs/specs/{###-feature}/` — `spec.md`, `plan.md`, `tasks.md`, …
- **Implementation plans (superpowers):** `docs/specs/plans/YYYY-MM-DD-<feature-name>.md` (plus an optional `…-design.md` from the brainstorming step). This overrides the superpowers default of `docs/superpowers/plans/`.
- **Completed specs:** `docs/specs/archive/{feature}/`.
- **Archived plans:** `docs/specs/archive/plans/` — implemented plans whose stack details are out of date, plus superseded or one-off plans. Move a plan there (and its `INDEX.md` row to the Archived plans table) when the code it describes has been replaced.

## Keeping `INDEX.md` current

`INDEX.md` is the map of this folder — keep it accurate. Two different rules, by artifact type:

- **Specs** (feature folders, archive): when you add, move, rename, or remove one, update `INDEX.md` in the **same change**. This is the general structural rule from the root `AGENTS.md`.

- **Plans** (`plans/`): **list a plan in `INDEX.md` only once it has been implemented — not when the plan file is first written.** When you finish implementing a plan, add its row to the Plans table as part of the final implementation change (same commit/PR that lands the work).
  - The plan-file's creation is intentionally *not* an index event, so the Plans table reflects shipped work, not pending intentions.
  - For this reason the Plans table has **no status column**: every plan listed there is, by definition, implemented. (Design docs are not indexed on their own; link them from the plan's row.)

## Why plans are indexed at implementation time

A plan written today may be revised, superseded, or abandoned before any code lands. Indexing at creation time fills the map with intentions that may never ship and forces status bookkeeping. Indexing at implementation time keeps `INDEX.md` an honest record of what the codebase actually contains.
