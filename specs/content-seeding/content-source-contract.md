# Content source & change-tracking contract

How this app (`eql/ui`) consumes couple-course content from the sibling **content repo** (`eql/content`) to seed the Supabase DB.

- **Status:** contract reference (the content side is implemented; the app-side seeder is the work this informs).
- **Owner split:** the content repo owns authoring + a `tracker` that reports *what changed*. **This repo owns all seeding** — markdown→screens conversion, DB UUIDs, upserts, supabase config. The content repo never produces SQL.

---

## 1. Where content lives

Sibling checkout: `../content` (repo `eql/content`). Source of truth is its `draft/` tree:

```
draft/<CC>/<SS-slug>/<TT-slug>/<NN>-<kind>.publish.md   ← a final lesson
draft/<CC>/info.yaml                                     ← course metadata
draft/<CC>/<SS-slug>/info.yaml                           ← section metadata
draft/<CC>/<SS-slug>/<TT-slug>/info.yaml                 ← topic metadata
```

- `CC` = course dir (2 digits, e.g. `01`). `SS-slug`/`TT-slug` = section/topic dirs with a numeric prefix (e.g. `02-why-you-lose-your-mind`, `07-co-regulation`).
- `<kind>` ∈ `theory | anchor | review | recap`.
- The content repo has **no manifest/index file** — the filesystem is the source of truth. There is also a `couple-dirs.txt` *plan* file; **ignore it** (it lists intended-but-not-yet-built topics and is not the actual tree).

---

## 2. Conventions you must honor

**`.publish.md` = the only seedable lessons (opt-in).** A lesson counts **only** when its file is `<NN>-<kind>.publish.md`. Un-suffixed `<NN>-<kind>.md` files are drafts and stray review files (`meta/`, `reviews/`, `bak/`, `article.md`, `*-flags.md`) are noise — **never seed them.** The tracker already filters all of this out; don't re-derive the rule yourself.

**Positional identity.** Each entity has a stable string id derived from the directory number prefixes:

| Entity | id format | Example |
|--------|-----------|---------|
| course | `CC` | `01` |
| section | `CC-SS` | `01-02` |
| topic | `CC-SS-TT` | `01-02-07` |
| lesson | `CC-SS-TT-NN` | `01-02-07-01` |

Renaming a display *name* is safe (id unchanged). **Renumbering/reordering a dir changes the id** — coordinate with the content team before doing that post-launch, or you'll orphan user progress (see §6).

**Lesson kind → DB `lesson_type`:** `theory → theory`; `anchor | review | recap → practice`. `NN` is the lesson's order within its topic.

**`info.yaml` fields:** course = `name`, `format_version`, `schema`; section = `name`; topic = `name`, `teaser`. The tracker reads `name` for you (see §3); read the file yourself if you need `teaser`/`format_version`.

---

## 3. The tracker query — your entry point

Run in the content repo (needs its git history — use a full checkout, not a shallow clone):

```bash
node instructions/tracker/assets/tracker.mjs stale --since <ISO8601> [--course CC]
```

Returns a JSON array of **changed entities**, sorted hierarchically by id:

```jsonc
[
  { "type": "course",  "id": "01",          "name": "Couple Foundations", "path": "draft/01/info.yaml" },
  { "type": "section", "id": "01-02",        "name": "Why You Lose Your Mind", "path": "draft/01/02-why-you-lose-your-mind/info.yaml" },
  { "type": "topic",   "id": "01-02-07",     "name": "Co-Regulation — Calming Together", "path": "draft/01/02-why-you-lose-your-mind/07-co-regulation/info.yaml" },
  { "type": "lesson",  "id": "01-02-07-01",  "kind": "theory",
    "path": "draft/01/02-why-you-lose-your-mind/07-co-regulation/01-theory.publish.md" }
]
```

- **`info.yaml` change** → the course/section/topic entity is returned (with its current `name`) so you re-seed that row.
- **`.publish.md` change** → the lesson entity is returned (with `kind` + `path`) so you re-parse + re-seed it.
- **Full initial seed:** pass an early date (e.g. `--since 2000-01-01T00:00:00Z`) → everything currently published.
- **Incremental seed:** pass your last successful seed timestamp.
- Only **committed** changes count (a commit is "the mark"). Deletions are **not** reported (the tracker uses `--diff-filter=ACMR`); handle removals via a separate reconciliation if you need to.

---

## 4. Mapping entities → the DB

DB hierarchy (existing): `courses → sections → topics → lessons → screens`.

1. **Derive a stable DB UUID from the content id.** Recommended: deterministic UUIDv5 over the id string (e.g. `uuidv5("01-02-07-01", NAMESPACE)`). This keeps `lesson_id`/`screen_id` stable across re-seeds so `user_lesson_progress` / `user_course_progress` / `user_exercise_mistakes` FKs aren't orphaned. (The content id is the join key; the UUID is your internal mapping.)
2. **Upsert per entity** (idempotent, keyed on the derived UUID):
   - `course` → `courses` (name from entity; image/`is_published` are app-side).
   - `section` → `sections` (name; `section_order` = the `SS` number).
   - `topic` → `topics` (name; `order` = the `TT` number).
   - `lesson` → `lessons` (`lesson_type` from `kind`; `order` = the `NN` number; lesson `name` is app-derived — e.g. from the topic name + kind) **and** parse the `.publish.md` into screens, then upsert `screens` (delete-and-replace or diff the set for that lesson).
3. **Ordering** is entirely positional: `section_order = SS`, topic `order = TT`, lesson `order = NN`.

---

## 5. Parsing `.publish.md` → screens

The lesson markdown converts into the `screens.content` JSONB, discriminated by `screen_type` ∈ `info | multiple_choice_single | multiple_choice_multi | ordering | matching`. The canonical shape is defined in the content repo at `instructions/assets/screen-data-format.ts` (mirror of this app's screen types). This conversion (prose + inline MCQs → structured screens) is the app's job and the costly step — change-detection (§3) exists precisely so you only re-run it for changed lessons.

**`format_version`** (course `info.yaml`) declares the screen-content format your parser must expect. It's a single global, migrate-forward number — when it bumps, run a one-time migration and update the parser; there is no per-screen format branching.

---

## 6. Semantics & caveats (read before building the seeder)

- **Consume a committed checkout with history.** The tracker reads git committer dates; a shallow clone or an export without `.git` breaks change-detection.
- **Advance your watermark only on full success.** A single "last seed date" can't express partial failures: a lesson committed *before* your stored date that failed to seed won't reappear in the next `stale`. Either persist `last_seed_at` only after a fully successful run, or track per-entity seed success and reconcile.
- **Re-seed is cheap for hierarchy, expensive for lessons.** Name/teaser edits surface as course/section/topic entities (just upsert the row). Only `.publish.md` changes require re-parsing screens.
- **Don't snapshot per user.** The existing schema fetches content fresh (not snapshotted), so latest published content always wins — that's by design.
- **Renumbering = identity change.** If the content team reorders/inserts a section/topic/lesson, its id (and your derived UUID) changes → looks like delete+create. Pre-launch this is free; post-launch treat it as a deliberate migration.

---

## 7. Suggested seeder flow

1. Pull/checkout `../content` at a known commit (full history).
2. `tracker stale --since <last_seed_at or early-date> [--course CC]`.
3. Process entities in returned order (course → section → topic → lesson). Upsert each row by derived UUID; for lessons, parse `.publish.md` → screens → upsert.
4. On full success, persist the new `last_seed_at` (now, or the max committer date observed).

---

## References
- Content design brief: `../content/docs/superpowers/specs/2026-06-09-content-tracking-design.md`
- Tracker skill (commands + conventions): `../content/instructions/tracker/SKILL.md`
- Screen JSONB shape: `../content/instructions/assets/screen-data-format.ts`
