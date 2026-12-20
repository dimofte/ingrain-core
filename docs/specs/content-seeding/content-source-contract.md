# Content source contract

How this app (`eql/ui`) consumes couple-course content from the sibling **content repo**
(`eql/content`) to seed the PostgreSQL database.

- **Status:** v2 — supersedes the tracker/watermark design (2026-06). Both sides implemented:
  content side in `../content/instructions/publish/`, app side in `skills/content-seeding/`.
- **Owner split:** the content repo owns authoring AND markdown→screens conversion; its
  committed `*.screens.json` files are the published artifact. **This repo owns turning those
  JSONs into seed SQL** — UUID derivation, upserts. The content repo never
  produces SQL; this repo never parses lesson markdown.

## 1. Where content lives

Sibling checkout (default `../content`, configurable via `CONTENT_REPO_PATH`):

    draft/<CC>/<SS-slug>/<TT-slug>/<NN>-<kind>.publish.md       ← a published lesson (source)
    draft/<CC>/<SS-slug>/<TT-slug>/meta/json/<NN>-<kind>.screens.json ← its conversion (committed artifact)
    draft/<CC>/info.yaml                                      ← course: name, format_version, schema
    draft/<CC>/<SS-slug>/info.yaml                            ← section: name, teaser (optional)
    draft/<CC>/<SS-slug>/<TT-slug>/info.yaml                  ← topic: name, teaser, lessons (optional)

`<kind>` ∈ `primer|anchor|review|recap`. A `primer` is the topic's teaching lesson (it
replaced the retired `theory` kind, which the seeder now rejects); it seeds as
`lesson_type 'theory'`. Only `*.publish.md` lessons exist for seeding purposes; drafts and
noise dirs (`reviews/`, `bak/`, and everything under `meta/` except the `meta/json/`
conversions) are ignored. The filesystem
is the source of truth — no manifest, no git-history dependency.

## 2. Identity

Positional ids from directory number prefixes: course `CC`, section `CC-SS`, topic
`CC-SS-TT`, lesson `CC-SS-TT-NN`. Renaming display names is safe; renumbering changes
identity (= delete+create in the DB; coordinate post-launch). The app derives DB UUIDs as
UUIDv5 over these ids (fixed namespace in `skills/content-seeding/scripts/lib.mjs` —
never change it). Screen UUIDs: UUIDv5 over `<lesson-id>/screen-<NN>` (array position).

## 3. The screens JSON (the actual contract artifact)

    {
      "_meta": {
        "lessonId": "01-02-07-01",
        "kind": "primer",
        "sourcePath": "draft/01/.../01-primer.publish.md",
        "sourceSha256": "<sha256 of the source md bytes at conversion time>",
        "formatVersion": 1
      },
      "screens": [ { "type": "<screen_type>", "content": { ... } }, ... ]
    }

- `screens[].type` ∈ `info | multiple_choice_single | multiple_choice_multi | ordering | matching`;
  `content` shapes are canonically defined in `src/types/screen-content.ts` (this repo).
- Array position = screen order.
- `sourceSha256` is the staleness signal: conversion is stale iff it differs from the
  current md hash. No git dates, no watermark.
- Validated twice with equivalent rules: at authoring time
  (`../content/instructions/publish/assets/validate-screens.mjs`) and at consumption time
  (`skills/content-seeding/scripts/gen-lesson-sql.mjs`). Keep both in sync.

### Ordering feedback

`ordering` content carries feedback in two optional places, mirroring
`../content/instructions/quiz/ordering.md`:

- `correctFeedback` — the authored `- (complete) …` line; shown when the
  sequence is right. Optional.
- `phrases[].feedback` — the authored `- (n) …` line for item *n*; the **error
  piece** for that item's relationship to its predecessor. It fires when the
  learner places item *n* anywhere **before** item *n−1* (relative order, not
  adjacency), so a wrong arrangement can fire fewer notes than it has misplaced
  cards. Never authored on `correctOrder: 1`; both validators reject it there.

The app never prints the correct order on a wrong answer — only the fired
pieces, and a bare "Not quite" if none are authored.

## 3.5 Per-lesson display metadata (`info.yaml`, hierarchy-only)

A topic's `info.yaml` may carry an **optional** `lessons:` block, keyed by the lesson `NN`
prefix and authored as inline flow lines. It exists so one topic can hold several primers
(`01-primer`, `02-primer`, …) that render as distinct nodes:

    name: "The Why and the How"
    teaser: ""
    lessons:                       # OPTIONAL — omit and nothing changes
      01: { label: "Why", icon: "BadgeHelp", name: "Why Invest in Your Relationship" }
      02: { label: "How", icon: "Map" }

- `label` — short word on the lesson node. Omitted → the app's kind-default.
- `icon` — a lucide icon name, opaque to content. Omitted **or unresolvable** → the
  kind-default. Resolution is an allowlist (`ICON_REGISTRY` in `LessonStepStrip.tsx`); a new
  icon needs a one-line app change, and falls back harmlessly until then.
- `name` — full lesson title. Omitted → the derived `LESSON_NAME[kind](topic.name)`.

All three are **overrides**: the seeder writes them only when authored and `NULL` otherwise
(`lessons.label` / `lessons.icon`), so the kind-defaults stay in the render layer and remain
translatable. There is **no `type`/`kind` key** — kind stays filename-derived, the single
source of truth. This is hierarchy metadata: it lives only in `info.yaml`, never in
`screens.json._meta`, so neither structural validator (§3) is affected. `parseInfoYaml`
throws on a line inside `lessons:` it cannot parse rather than silently dropping metadata.

## 4. App-side pipeline

`node skills/content-seeding/scripts/gen-seeds.mjs` wipes and regenerates
`server/db/seeds/content/` (committed): per course a `hierarchy.sql` (courses/sections/
topics/lessons upserts; `lesson_type`: primer→theory, others→practice; lesson names from the
info.yaml override else derived from topic name + kind; label/icon written only when
overridden) and per lesson a `sql/<lesson-id>.sql` (screens upsert,
idempotent against a live DB). Lessons without a `.screens.json` are excluded, and
emptied topics/sections pruned; stale conversions are seeded (last good version) and
reported. Generation is deterministic → `git diff server/db/seeds/content/` is the change
detector. Applied with `pnpm --filter eql-server db:seed -- --content` (locally) and by
`deploy.sh` on every deploy (idempotent; see `server/deploy/README.md`).

## 5. format_version

Course-level, global, migrate-forward. The pipeline hard-fails on an unknown value
(`SUPPORTED_FORMAT_VERSION` in `gen-hierarchy.mjs`); bumping it means updating the
content repo's converter, both validators, and this constant — then reconverting.

## 6. Production

Generated SQL is idempotent against a live DB, and unchanged lessons are a no-op (`seed_hash`).
Every deploy runs the content seed after the migrations (`server/deploy/README.md`).

## References
- Conversion skill + conventions: `../content/instructions/publish/SKILL.md`
- Conversion guide (md → screens JSON): `../content/instructions/publish/authoring.md`
- Canonical screen shapes: `src/types/screen-content.ts` (this repo)
