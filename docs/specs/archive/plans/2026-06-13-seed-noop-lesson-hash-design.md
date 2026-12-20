# Design: No-op seed re-apply via lesson seed-hash gate

**Date:** 2026-06-13
**Status:** Approved (Plan 1)
**Relates to:** [content-seeding pipeline](./2026-06-12-content-seeding-pipeline.md)

## Problem

Re-applying the generated content seeds to an **already-populated** DB (remote dev / staging / prod) rewrites every screen row on every apply — even when the lesson is unchanged. This is more than churn: the `+1000` shift and the upsert fire `trg_screens_updated_at` for nothing, and the prune `DELETE … NOT IN (…)` runs against rows whose `id` is FK-referenced by `user_exercise_mistakes (ON DELETE CASCADE)`.

Goal: when a lesson's content is unchanged, applying its seed SQL is a **true no-op** — no UPDATE, no DELETE, no trigger, no cascade. (On `supabase db reset` the DB is empty, so this only matters for re-apply to a live DB.)

## Approach (Plan 1 — lesson-level seed-hash gate)

Add a nullable `seed_hash TEXT` column to `public.lessons`. The generator computes a `sha256` over the lesson's canonical screens payload and wraps the existing shift/upsert/prune in a guard that runs only when the stored hash differs.

### Schema (schema-first)

Add to `supabase/schemas/tables.sql`, `public.lessons`:

```sql
seed_hash TEXT  -- set by content-seeding; gates no-op re-apply. NULL = never seeded.
```

Then follow the standard schema-first flow (`supabase stop` → `db diff -f add_lessons_seed_hash` → review → `db reset`). The hierarchy upsert does **not** touch `seed_hash`, so re-seeding preserves it.

### Generator (`skills/content-seeding/scripts/gen-lesson-sql.mjs`)

- Compute `hash = sha256(JSON.stringify(doc.screens.map((s, i) => ({ order: i + 1, type: s.type, content: s.content }))))` using the existing `sha256` helper in `lib.mjs`. The payload is exactly the data emitted into the rows, so any content/type/order change trips the gate; identical content → identical hash → identical `.sql` file (the "git diff is the change set" property is preserved).
- Wrap the body in a guard. The existing statements move unchanged inside an `IF`:

```sql
BEGIN;
DO $$
BEGIN
  IF (SELECT seed_hash FROM public.lessons WHERE id = '<lessonUuid>') IS DISTINCT FROM '<hash>' THEN
    UPDATE public.screens SET screen_order = screen_order + 1000 WHERE lesson_id = '<lessonUuid>';
    INSERT INTO public.screens (...) VALUES (...) ON CONFLICT (id) DO UPDATE SET ...;
    DELETE FROM public.screens WHERE lesson_id = '<lessonUuid>' AND id NOT IN (...);
    UPDATE public.lessons SET seed_hash = '<hash>' WHERE id = '<lessonUuid>';
  END IF;
END $$;
COMMIT;
```

`IS DISTINCT FROM` handles the first apply (`seed_hash` NULL → runs) and any later change. The outer `BEGIN;/COMMIT;` keeps the file atomic.

## Why this fits

- True no-op on unchanged re-apply (skips the shift too) — directly removes the cascade/trigger risk.
- DB is the source of truth, so it is correct under reset, manual `psql`, or any future apply runner — no repo/DB drift.
- Additive: existing shift/upsert/prune logic is untouched, just guarded. One nullable column.

## Out of scope

- Per-screen surgical writes (that was Plan 2 — deferrable unique + conditional upsert). Composable later if wanted; not now.
- Any apply-runner tooling (Plan 3).

## Test impact

`gen-lesson-sql.test.mjs` asserts the emitted SQL — update expectations to include the guard and a stable hash literal. Hierarchy SQL/tests are unaffected.
