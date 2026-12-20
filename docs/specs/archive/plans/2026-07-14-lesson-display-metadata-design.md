# Lesson Display Metadata (`label` / `icon` / `name`) — Design Stub

**Date:** 2026-07-14
**Status:** STUB — to be expanded + implemented in a separate thread.
**Driver:** content repo. This is the `../ui` side of a cross-repo change.

## Context

The content repo now lets a topic hold **multiple primers** (`01-theory`, `02-theory`,
`03-theory` — e.g. a why/when/how intro) and adds an **optional per-lesson display-metadata
channel** — `label` / `icon` / `name` — in the topic's `info.yaml` `lessons:` block. These are
**overrides** layered on top of the display defaults this app already derives from `lesson_type`;
omitting them changes nothing.

**Authoritative contract (read these first):**
- Full contract: `<content-repo>/docs/plans/2026-07-14-ui-contract-lesson-display-metadata.md`
- Design + decisions: `<content-repo>/docs/superpowers/specs/2026-07-14-multi-primer-topics-design.md`
- Convention owner: `<content-repo>/instructions/publish/SKILL.md` (the `info.yaml` `lessons:` block)

`<content-repo>` resolves via `CONTENT_REPO_PATH` (`.env.local`) or `../content`.

## Content shape (input)

```yaml
# topic info.yaml
name: "The Foundation"
teaser: ""
lessons:                       # OPTIONAL. Omit → current behavior, byte-identical.
  01: { label: "why",  icon: "BadgeHelp", name: "Why it matters" }
  02: { label: "when", icon: "Split",     name: "When it shows up" }
  03: { label: "how",  icon: "Map",       name: "How to shift it" }
```

- `label` — short node word (overrides the kind-derived label).
- `icon` — a **tamagui/lucide icon name** (overrides the kind-derived icon; resolve + fall back on
  unknown name).
- `name` — full lesson title (overrides the derived name).
- Keyed by lesson `NN`; all fields + the block itself optional. **No `type` key** — kind stays
  filename-derived. Authored as **inline flow lines** (one line per `NN`).

## Defaults already in place (no change needed to the default path)

- `src/lib/utils/lessonLabel.ts` — `lessonKind()` maps `theory → 'discover'`, practice name-suffix →
  `refresh`/`reconnect`, else `anchor`; `KIND_I18N` gives the label (`discover → "Discover"`).
- `src/components/domain/lesson-list/LessonStepStrip.tsx` — `KIND_ICON` (`discover → Lightbulb`, …).

The new fields **override** these; when absent, primers keep showing Discover/Lightbulb.

## Work sketch (expand in the impl thread)

1. **Seeder — read the block.**
   `skills/content-seeding/scripts/lib.mjs`: ⚠️ `parseInfoYaml` is a **flat line-parser** and
   cannot read the nested `lessons:` block today — extend it (targeted parse of the inline-flow form,
   or a real YAML parse for `info.yaml`). Then in `scanTree`, attach `label`/`icon`/`name` onto each
   `topic.lessons[]` entry (match by `NN`/`order`).

2. **Seeder — emit to hierarchy.**
   `skills/content-seeding/scripts/gen-hierarchy.mjs`: lesson `name` = override else current
   `LESSON_NAME[kind](topic.name)`; emit `label` + `icon` (nullable) into the `lessons` INSERT +
   `ON CONFLICT`. Keep kind-default fallback behavior for absent values.

3. **DB.**
   `supabase/schemas/tables.sql` + migration: add nullable `lessons.label` and `lessons.icon`
   (`TEXT`). Regenerate types.

4. **Render — prefer overrides.**
   `lessonLabel.ts` / `LessonStepStrip.tsx`: when a lesson has `label`/`icon`, use them; else the
   existing kind mapping. Resolve `icon` name → lucide component with a fallback to the kind-default.
   **Subtlety:** `lessonKind()` sniffs practice sub-kind from the `name` suffix (`— Review`/`— Recap`);
   a custom `name` on a *practice* lesson breaks that heuristic — read the explicit override first, or
   thread sub-kind another way. Primers (all `theory → discover`) are unaffected.

5. **Docs + validators.**
   Update `docs/specs/content-seeding/content-source-contract.md`; keep the two in-sync structural
   validators aligned (no `screens.json` structural change — this is hierarchy-only).

## Compatibility

Every existing topic has no `lessons:` block → names derive as today, primers show Discover/Lightbulb.
A `gen-seeds.mjs` regression run against unchanged content should be byte-identical apart from the new
(all-default/NULL) `label`/`icon` columns.

## Open decisions (ours)

- Column names (`label`/`icon` vs `icon_name`, …).
- Whether to add a real YAML dependency vs. a targeted inline-flow parse in `parseInfoYaml`.
