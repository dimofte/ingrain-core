# Lesson Display Metadata (`label` / `icon` / `name`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the content repo override a lesson's display name, short label, and icon via the topic `info.yaml` `lessons:` block, so a topic holding multiple primers (e.g. "Why" / "How") renders distinct nodes instead of two identically-named ones.

**Architecture:** The overrides ride the existing hierarchy path — `parseInfoYaml` → `scanTree` → `gen-hierarchy.mjs` → `hierarchy.sql` → two new nullable `lessons` columns (`label`, `icon`) → `fetchCourseStructure` (`select('*')`, already wildcard) → `LessonStepStrip`. **Overrides only:** the seeder writes `label`/`icon` **only** when content supplies them; NULL otherwise. All kind-defaults stay in the render layer's existing `KIND_I18N` / `KIND_ICON` maps, so default labels remain translatable and seed diffs stay limited to genuine overrides. Icon names resolve through a curated `ICON_REGISTRY` allowlist (tree-shaking-safe), falling back to the kind-default on an unknown name.

**Tech Stack:** Node ESM (zero-dep seeder scripts, `node --test`), Supabase Postgres (schema-first: edit `supabase/schemas/`, generate migration via `db diff`), TypeScript strict, React 19 + Tamagui, `@tamagui/lucide-icons`, Playwright.

**Design source:** [`2026-07-14-lesson-display-metadata-design.md`](./2026-07-14-lesson-display-metadata-design.md) (stub) and the authoritative cross-repo contract `<content-repo>/docs/plans/2026-07-14-ui-contract-lesson-display-metadata.md`.

---

## Decisions locked before implementation

Both were flagged "UI team's call" by the content-side contract; the user chose:

1. **Icon resolution — curated allowlist.** An explicit `ICON_REGISTRY` in `LessonStepStrip.tsx` maps content-authored names to named imports. A namespace import (`import * as Icons`) would defeat tree-shaking and pull ~1400 icon components into the web bundle. Cost: a new content icon needs a one-line UI change; until then it falls back to the kind-default and nothing breaks.
2. **Kind-defaults live at render time; DB columns are nullable.** Baking `'Discover'` into seed SQL would bypass `KIND_I18N` (untranslatable) and churn every lesson row.
3. **Column names:** `label` and `icon` (matching the content-side field names — no `icon_name`).

## Known-accepted limitation (do not "fix" in this plan)

`lessonKind()` sniffs the practice sub-kind (`refresh` / `reconnect`) from the lesson **name suffix** (`— Review` / `— Recap`). A `name` override on a *practice* lesson therefore degrades that lesson to `anchor`. No content does this today (only theory lessons carry overrides), and an explicit `label`/`icon` override supersedes the derived display anyway. Task 6 documents this in a code comment. A proper fix (a practice sub-kind column) is out of scope.

## File structure

| File | Responsibility | Change |
|---|---|---|
| `skills/content-seeding/scripts/lib.mjs` | `parseInfoYaml` (nested `lessons:` block), `scanTree` (attach overrides) | Modify |
| `skills/content-seeding/scripts/lib.test.mjs` | Unit tests for both | Modify |
| `skills/content-seeding/scripts/fixtures/content/draft/01/02-staying-calm/02-multi-primer/` | New fixture topic: 2 primers + a `lessons:` block | Create |
| `skills/content-seeding/scripts/gen-hierarchy.mjs` | Name override + emit `label`/`icon` columns | Modify |
| `skills/content-seeding/scripts/gen-hierarchy.test.mjs` | SQL emission tests; fix two prune tests | Modify |
| `supabase/schemas/tables.sql` | Add nullable `label`/`icon` to `lessons` | Modify |
| `supabase/migrations/<ts>_lesson_display_metadata.sql` | Generated artifact | Create (via `db diff`) |
| `src/types/database.ts` | Regenerated Supabase types | Regenerate |
| `src/types/lesson.ts` | `LessonWithStatus` gains `label`/`icon` | Modify |
| `src/lib/utils/courseStructure.ts` | Thread `label`/`icon` through both compute paths | Modify |
| `src/lib/utils/courseStructure.test.ts` | Cover the threading | Modify |
| `src/lib/utils/lessonLabel.ts` | `lessonKindLabel` prefers `lesson.label` | Modify |
| `src/components/domain/lesson-list/LessonStepStrip.tsx` | `ICON_REGISTRY` + `resolveLessonIcon` | Modify |
| `e2e/tests/lesson-list-topics.spec.ts` | E2E: override renders, unauthored lesson keeps its kind label | Modify |
| `docs/specs/content-seeding/content-source-contract.md` | Document the `lessons:` block | Modify |
| `docs/specs/INDEX.md` | Index this plan (implementation-time rule) | Modify |

`src/lib/api/topics.ts` needs **no change** — `fetchCourseStructure` already does `select('*')` on `lessons`.

---

### Task 1: `parseInfoYaml` reads the nested `lessons:` block

The current parser matches only `^key: value` and silently skips indented lines, so today it would set `out.lessons = ''` and drop every entry. Content authors the block in **inline flow form**, one line per `NN`.

**Files:**
- Modify: `skills/content-seeding/scripts/lib.mjs:28-43`
- Test: `skills/content-seeding/scripts/lib.test.mjs:22-27`

- [ ] **Step 1: Write the failing tests**

Add to `skills/content-seeding/scripts/lib.test.mjs`, immediately after the existing `parseInfoYaml reads quoted strings and numbers` test:

```js
test('parseInfoYaml reads the optional nested lessons: block', () => {
  const y = [
    'name: "The Why and the How"',
    'teaser: ""',
    'lessons:',
    '  01: { label: "Why", icon: "BadgeHelp", name: "Why Invest in Your Relationship" }',
    '  02: { label: "How", icon: "Map", name: "How Insight Becomes Lasting Skill" }',
    '',
  ].join('\n')
  assert.deepEqual(parseInfoYaml(y), {
    name: 'The Why and the How',
    teaser: '',
    lessons: {
      '01': { label: 'Why', icon: 'BadgeHelp', name: 'Why Invest in Your Relationship' },
      '02': { label: 'How', icon: 'Map', name: 'How Insight Becomes Lasting Skill' },
    },
  })
})

test('parseInfoYaml: lessons entries may set any subset of fields', () => {
  const y = 'name: "T"\nlessons:\n  01: { label: "Why" }\n  03: { icon: "Split" }\n'
  assert.deepEqual(parseInfoYaml(y).lessons, { '01': { label: 'Why' }, '03': { icon: 'Split' } })
})

test('parseInfoYaml: a name containing a comma survives the flow parse', () => {
  const y = 'name: "T"\nlessons:\n  01: { label: "Why", name: "Why, really" }\n'
  assert.deepEqual(parseInfoYaml(y).lessons['01'], { label: 'Why', name: 'Why, really' })
})

test('parseInfoYaml: no lessons: block → no lessons key (byte-identical legacy path)', () => {
  assert.deepEqual(parseInfoYaml('name: "T"\nteaser: "x"\n'), { name: 'T', teaser: 'x' })
})

test('parseInfoYaml: an unsupported line inside lessons: is a hard error, not silent data loss', () => {
  const y = 'name: "T"\nlessons:\n  01:\n    label: "Why"\n'
  assert.throws(() => parseInfoYaml(y), /unsupported line in `lessons:`/)
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test "skills/content-seeding/scripts/lib.test.mjs"`
Expected: FAIL — the nested-block test reports `lessons: ''` instead of the object; the throw test reports "Missing expected exception".

- [ ] **Step 3: Implement the parser**

Replace `skills/content-seeding/scripts/lib.mjs:28-43` (the whole `parseInfoYaml` function and its comment) with:

```js
// Parses an inline flow map body: `label: "Why", icon: "BadgeHelp", name: "Why, really"`.
// Quoted values may contain commas; bare values may not.
function parseFlowMap(inner) {
  const out = {}
  const re = /([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(?:"([^"]*)"|'([^']*)'|([^,}]*))/g
  let m
  while ((m = re.exec(inner)) !== null) {
    const v = (m[2] ?? m[3] ?? m[4] ?? '').trim()
    if (v !== '') out[m[1]] = v
  }
  return out
}

// info.yaml is flat key/value plus ONE optional nested block — `lessons:`, keyed by the
// lesson NN prefix, authored as inline flow lines (see docs/specs/content-seeding/
// content-source-contract.md). A full YAML parser would be a dependency for no gain, but
// anything inside `lessons:` we cannot parse throws rather than silently dropping metadata.
export function parseInfoYaml(text) {
  const out = {}
  const lines = text.split('\n')
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(#|$)/.test(lines[i])) continue
    if (/^lessons:\s*$/.test(lines[i])) {
      const lessons = {}
      while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) {
        const entry = lines[++i]
        if (/^\s*#/.test(entry)) continue
        const e = entry.match(/^\s+(\d{2}):\s*\{(.*)\}\s*$/)
        if (!e) throw new Error(`info.yaml: unsupported line in \`lessons:\` block: ${entry.trim()}`)
        lessons[e[1]] = parseFlowMap(e[2])
      }
      out.lessons = lessons
      continue
    }
    const m = lines[i].match(/^([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$/)
    if (!m) continue
    let v = m[2].trim()
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1)
    } else if (/^\d+$/.test(v)) {
      v = Number(v)
    }
    out[m[1]] = v
  }
  return out
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test "skills/content-seeding/scripts/lib.test.mjs"`
Expected: PASS — all tests, including the pre-existing `parseInfoYaml reads quoted strings and numbers` and the `scanTree` tests (unchanged behavior when no block is present).

- [ ] **Step 5: Commit**

```bash
git add skills/content-seeding/scripts/lib.mjs skills/content-seeding/scripts/lib.test.mjs
git commit -m "feat(seeding): parse the optional info.yaml lessons: block"
```

---

### Task 2: `scanTree` attaches `label` / `icon` / `name` to each lesson

**Files:**
- Modify: `skills/content-seeding/scripts/lib.mjs` (`scanTree`, the `topic.lessons.push({...})` call and the doc comment above `scanTree`)
- Create: `skills/content-seeding/scripts/fixtures/content/draft/01/02-staying-calm/02-multi-primer/info.yaml`
- Create: `skills/content-seeding/scripts/fixtures/content/draft/01/02-staying-calm/02-multi-primer/01-theory.publish.md`
- Create: `skills/content-seeding/scripts/fixtures/content/draft/01/02-staying-calm/02-multi-primer/02-theory.publish.md`
- Create: `skills/content-seeding/scripts/fixtures/content/draft/01/02-staying-calm/02-multi-primer/json/01-theory.screens.json`
- Create: `skills/content-seeding/scripts/fixtures/content/draft/01/02-staying-calm/02-multi-primer/json/02-theory.screens.json`
- Test: `skills/content-seeding/scripts/lib.test.mjs`

The fixture topic mirrors the real seeded topic 1.1: two primers in one topic, with overrides. The existing `01-noticing` topic stays block-free — it is the byte-identical regression guard.

- [ ] **Step 1: Create the fixture topic**

`skills/content-seeding/scripts/fixtures/content/draft/01/02-staying-calm/02-multi-primer/info.yaml`:

```yaml
name: "Two Primers"
teaser: "A topic with two primers"
lessons:
  01: { label: "Why", icon: "BadgeHelp", name: "Why It Matters" }
  02: { label: "How", icon: "Map" }
```

Note lesson `02` deliberately omits `name` — it must still derive `"Two Primers"` from the topic name.

`.../02-multi-primer/01-theory.publish.md`:

```markdown
# Screens: Why It Matters

Why body.
```

`.../02-multi-primer/02-theory.publish.md`:

```markdown
# Screens: How It Works

How body.
```

`.../02-multi-primer/json/01-theory.screens.json`:

```json
{
  "_meta": {
    "lessonId": "01-02-02-01",
    "kind": "theory",
    "sourcePath": "draft/01/02-staying-calm/02-multi-primer/01-theory.publish.md",
    "sourceSha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "formatVersion": 1
  },
  "screens": [
    { "type": "info", "content": { "title": "Why It Matters", "paragraphs": ["Why body."] } }
  ]
}
```

`.../02-multi-primer/json/02-theory.screens.json`:

```json
{
  "_meta": {
    "lessonId": "01-02-02-02",
    "kind": "theory",
    "sourcePath": "draft/01/02-staying-calm/02-multi-primer/02-theory.publish.md",
    "sourceSha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "formatVersion": 1
  },
  "screens": [
    { "type": "info", "content": { "title": "How It Works", "paragraphs": ["How body."] } }
  ]
}
```

(The fake `sourceSha256` matches the existing fixture's convention — these fixtures exercise scan/hierarchy, not staleness.)

- [ ] **Step 2: Write the failing test**

Add to `skills/content-seeding/scripts/lib.test.mjs`, after the existing `scanTree walks the draft tree…` test:

```js
test('scanTree attaches per-lesson display overrides, null when absent', () => {
  const [course] = scanTree(FIXTURE_REPO)
  const topics = course.sections[0].topics
  // Block-free topic → every override null (regression guard).
  assert.deepEqual(
    topics[0].lessons.map((l) => ({ label: l.label, icon: l.icon, name: l.name })),
    [{ label: null, icon: null, name: null }, { label: null, icon: null, name: null }]
  )
  // Multi-primer topic → overrides attached by NN; omitted fields stay null.
  const multi = topics.find((t) => t.id === '01-02-02')
  assert.deepEqual(
    multi.lessons.map((l) => ({ id: l.id, label: l.label, icon: l.icon, name: l.name })),
    [
      { id: '01-02-02-01', label: 'Why', icon: 'BadgeHelp', name: 'Why It Matters' },
      { id: '01-02-02-02', label: 'How', icon: 'Map', name: null },
    ]
  )
})
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `node --test "skills/content-seeding/scripts/lib.test.mjs"`
Expected: FAIL — `label`/`icon`/`name` are `undefined`, not `null`.

- [ ] **Step 4: Implement**

In `skills/content-seeding/scripts/lib.mjs`, update the `scanTree` doc comment. Replace:

```js
// Returns [{id, name, format_version, sections:[{id, order, name, topics:[{id, order,
// name, teaser, lessons:[{id, order, kind, path, screensPath}]}]}]}].
```

with:

```js
// Returns [{id, name, format_version, sections:[{id, order, name, topics:[{id, order,
// name, teaser, lessons:[{id, order, kind, path, screensPath, label, icon, name}]}]}]}].
// label/icon/name are the topic info.yaml `lessons:` overrides (null when not authored);
// `name` null means "derive from the topic name + kind" (see gen-hierarchy.mjs).
```

Then in the lesson loop, replace the `topic.lessons.push({...})` call:

```js
        for (const f of readdirSync(tpath).sort()) {
          const m = f.match(LESSON_FILE_RE)
          if (!m) continue
          // Conversion artifacts live in a `json/` subdir of the topic, not beside the source.
          const screensAbs = path.join(tpath, 'json', f.replace(/\.publish\.md$/, '.screens.json'))
          const display = tinfo.lessons?.[m[1]] ?? {}
          topic.lessons.push({
            id: `${topic.id}-${m[1]}`,
            order: Number(m[1]),
            kind: m[2],
            path: rel(path.join(tpath, f)),
            screensPath: existsSync(screensAbs) ? rel(screensAbs) : null,
            label: display.label ?? null,
            icon: display.icon ?? null,
            name: display.name ?? null,
          })
        }
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `node --test "skills/content-seeding/scripts/**/*.test.mjs"`
Expected: `lib.test.mjs` PASSes. `gen-hierarchy.test.mjs` **fails 2 tests** — the new fixture topic breaks two assertions that assume the section has exactly one topic. That is expected and fixed in Task 3.

- [ ] **Step 6: Commit**

```bash
git add skills/content-seeding/scripts/lib.mjs skills/content-seeding/scripts/lib.test.mjs skills/content-seeding/scripts/fixtures
git commit -m "feat(seeding): attach per-lesson display overrides in scanTree"
```

---

### Task 3: `gen-hierarchy.mjs` emits the name override and the `label`/`icon` columns

**Files:**
- Modify: `skills/content-seeding/scripts/gen-hierarchy.mjs:9-15` (naming) and `:55-59`, `:78-85` (lesson INSERT)
- Test: `skills/content-seeding/scripts/gen-hierarchy.test.mjs`

- [ ] **Step 1: Fix the two prune tests broken by the new fixture topic**

Both null out only `sections[0].topics[0]`'s lessons and then assert the whole course collapses — true when the section had one topic, false now. Make them null out every lesson.

In `skills/content-seeding/scripts/gen-hierarchy.test.mjs`, inside `pruneUnconverted drops JSON-less lessons and empty containers`, replace:

```js
  const none = structuredClone(course)
  none.sections[0].topics[0].lessons.forEach((l) => { l.screensPath = null })
  assert.deepEqual(pruneUnconverted(none).sections, [])
```

with:

```js
  const none = structuredClone(course)
  none.sections.flatMap((s) => s.topics).flatMap((t) => t.lessons).forEach((l) => { l.screensPath = null })
  assert.deepEqual(pruneUnconverted(none).sections, [])
```

Apply the identical replacement inside `hierarchySql for an all-pruned course emits only the course row`.

- [ ] **Step 2: Write the failing tests**

Add to `skills/content-seeding/scripts/gen-hierarchy.test.mjs`:

```js
test('hierarchySql uses the name override and emits label/icon; NULL when unauthored', () => {
  const [course] = scanTree(FIXTURE_REPO)
  const sql = hierarchySql(pruneUnconverted(course))
  assert.ok(sql.includes('INSERT INTO public.lessons (id, topic_id, name, lesson_type, "order", label, icon) VALUES'))
  // Block-free topic → derived name, NULL overrides.
  assert.ok(sql.includes("'Noticing Early', 'theory', 1, NULL, NULL"))
  // Override present → authored name + label + icon.
  assert.ok(sql.includes("'Why It Matters', 'theory', 1, 'Why', 'BadgeHelp'"))
  // name omitted → still derives from the topic name, but label/icon apply.
  assert.ok(sql.includes("'Two Primers', 'theory', 2, 'How', 'Map'"))
  assert.ok(sql.includes('label = EXCLUDED.label, icon = EXCLUDED.icon'))
})
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `node --test "skills/content-seeding/scripts/gen-hierarchy.test.mjs"`
Expected: the two prune tests PASS again; the new test FAILs — the INSERT has no `label, icon` columns.

- [ ] **Step 4: Implement**

In `skills/content-seeding/scripts/gen-hierarchy.mjs`, replace the `LESSON_NAME` comment block at `:9-15`:

```js
// Lesson display names are app-derived unless the content repo overrides them per-lesson
// (topic info.yaml `lessons:` block → scanTree's l.name). Adjust here if product wants
// different copy for the derived case.
const LESSON_NAME = {
  theory: (topic) => topic,
  anchor: (topic) => `${topic} — Practice`,
  review: (topic) => `${topic} — Review`,
  recap: (topic) => `${topic} — Recap`,
}
```

Replace the lesson row builder at `:55-59`:

```js
      for (const l of t.lessons) {
        // label/icon are OVERRIDES ONLY — NULL means "use the app's kind-default", which lives
        // in the render layer (KIND_I18N / KIND_ICON) so default labels stay translatable.
        const name = l.name ?? LESSON_NAME[l.kind](t.name)
        lessons.push(
          `  (${sqlQuote(uuidv5(l.id))}, ${sqlQuote(uuidv5(t.id))}, ${sqlQuote(name)}, ${sqlQuote(LESSON_TYPE[l.kind])}, ${l.order}, ${sqlQuote(l.label)}, ${sqlQuote(l.icon)})`
        )
      }
```

Replace the lessons INSERT at `:78-85`:

```js
  if (lessons.length) {
    lines.push(
      ``,
      `INSERT INTO public.lessons (id, topic_id, name, lesson_type, "order", label, icon) VALUES`,
      lessons.join(',\n'),
      `ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, lesson_type = EXCLUDED.lesson_type, "order" = EXCLUDED."order", label = EXCLUDED.label, icon = EXCLUDED.icon;`
    )
  }
```

`sqlQuote(null)` already returns `'NULL'` — no new helper needed.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `node --test "skills/content-seeding/scripts/**/*.test.mjs"`
Expected: PASS — all files (`lib`, `gen-hierarchy`, `gen-lesson-sql`, `gen-seeds`).

- [ ] **Step 6: Commit**

```bash
git add skills/content-seeding/scripts/gen-hierarchy.mjs skills/content-seeding/scripts/gen-hierarchy.test.mjs
git commit -m "feat(seeding): emit lesson name override + label/icon in hierarchy.sql"
```

---

### Task 4: DB columns + migration + types

Schema-first (Constitution VII): edit the schema file, stop the DB, `db diff`, review, `db reset`.

**Files:**
- Modify: `supabase/schemas/tables.sql:77-85`
- Create: `supabase/migrations/<timestamp>_lesson_display_metadata.sql` (generated — do not hand-write)
- Regenerate: `src/types/database.ts`

- [ ] **Step 1: Edit the authoritative schema**

In `supabase/schemas/tables.sql`, replace the `lessons` table definition:

```sql
CREATE TABLE public.lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic_id UUID REFERENCES public.topics(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    lesson_type TEXT CHECK (lesson_type IN ('theory', 'practice')),
    "order" SMALLINT NOT NULL,
    label TEXT,  -- content override for the node's short word; NULL = app kind-default
    icon TEXT,   -- content override: a lucide icon name; NULL/unknown = app kind-default
    created_at TIMESTAMPTZ DEFAULT NOW(),
    seed_hash TEXT  -- set by content-seeding; gates no-op re-apply (NULL = never seeded)
);
```

- [ ] **Step 2: Generate the migration**

```bash
supabase stop
supabase db diff -f lesson_display_metadata
```

- [ ] **Step 3: Review the generated migration**

Run: `cat supabase/migrations/*_lesson_display_metadata.sql`
Expected: exactly two additive statements and nothing else —

```sql
alter table "public"."lessons" add column "icon" text;

alter table "public"."lessons" add column "label" text;
```

Against the review checklist in `docs/core/project-context.md`: no auth triggers involved, no RLS/policy change (`lessons` RLS is unchanged and column-agnostic), no DROP, no functions, no indexes. **If any DROP or unrelated statement appears, stop and investigate — do not apply.**

- [ ] **Step 4: Apply and regenerate types**

```bash
supabase start
supabase db reset
pnpm db:types
```

- [ ] **Step 5: Verify the types picked up the columns**

Run: `grep -n "icon\|label" src/types/database.ts | head`
Expected: `icon: string | null` and `label: string | null` appear in the `lessons` Row/Insert/Update blocks.

- [ ] **Step 6: Commit**

```bash
git add supabase/schemas/tables.sql supabase/migrations src/types/database.ts
git commit -m "feat(db): add nullable lessons.label and lessons.icon"
```

---

### Task 5: Thread `label` / `icon` through the course-structure types and compute path

`fetchCourseStructure` already selects `*`, so the columns arrive in the raw rows — but `computeCourseStructureStatuses` builds `LessonWithStatus` field-by-field and would drop them. `advanceCourseStructureForCompletion` re-derives raw lessons from the computed structure, so it must carry them too or the strip would lose its icons after an optimistic completion.

**Files:**
- Modify: `src/types/lesson.ts:10-18`
- Modify: `src/lib/utils/courseStructure.ts:70-77` (params), `:172-179` (mapping), `:242-253` (round-trip)
- Test: `src/lib/utils/courseStructure.test.ts`

- [ ] **Step 1: Write the failing test**

Add to `src/lib/utils/courseStructure.test.ts` (match the file's existing fixture helpers if it has them; this test is self-contained and does not depend on them):

```ts
import {
  computeCourseStructureStatuses,
  advanceCourseStructureForCompletion,
} from './courseStructure';

describe('lesson display metadata threading', () => {
  const sections = [
    {
      id: 's1',
      course_id: 'c1',
      name: 'S1',
      description: null,
      section_order: 1,
      created_at: null,
    },
  ];
  const topics = [
    { id: 't1', section_id: 's1', name: 'T1', description: null, order: 1, created_at: null },
  ];
  const lessons = [
    {
      id: 'l1',
      topic_id: 't1',
      name: 'Why It Matters',
      lesson_type: 'theory',
      order: 1,
      created_at: null,
      label: 'Why',
      icon: 'BadgeHelp',
    },
    {
      id: 'l2',
      topic_id: 't1',
      name: 'T1',
      lesson_type: 'theory',
      order: 2,
      created_at: null,
      label: null,
      icon: null,
    },
  ];
  const progress = {
    currentLessonId: 'l1',
    currentTopicId: 't1',
    currentSectionId: 's1',
    completedAt: null,
  };

  it('carries label/icon onto the computed lessons', () => {
    const result = computeCourseStructureStatuses(sections, topics, lessons, progress);
    expect(result[0].topics[0].lessons.map((l) => ({ label: l.label, icon: l.icon }))).toEqual([
      { label: 'Why', icon: 'BadgeHelp' },
      { label: null, icon: null },
    ]);
  });

  it('preserves label/icon across an optimistic completion', () => {
    const computed = computeCourseStructureStatuses(sections, topics, lessons, progress);
    const advanced = advanceCourseStructureForCompletion(computed, 'l1');
    expect(advanced[0].topics[0].lessons[0]).toMatchObject({
      label: 'Why',
      icon: 'BadgeHelp',
      status: 'complete',
    });
    expect(advanced[0].topics[0].lessons[1]).toMatchObject({ label: null, status: 'current' });
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm test:unit -- courseStructure`
Expected: FAIL — TypeScript rejects `label`/`icon` on the lesson arg, and/or the received lessons have `label: undefined`.

- [ ] **Step 3: Add the fields to the type**

In `src/types/lesson.ts`, replace the `LessonWithStatus` definition:

```ts
// New lesson type for topic hierarchy (matches contracts/data-layer.ts)
// Used by useCourseStructure and TopicCard components
export type LessonWithStatus = {
  id: string;
  topic_id: string;
  name: string;
  lesson_type: 'theory' | 'practice';
  order: number;
  status: LessonStatus;
  /** Content override for the node's short word. NULL → app kind-default (see lessonLabel.ts). */
  label: string | null;
  /** Content override: a lucide icon name. NULL/unknown → app kind-default. */
  icon: string | null;
};
```

- [ ] **Step 4: Thread the fields through `computeCourseStructureStatuses`**

In `src/lib/utils/courseStructure.ts`, extend the `lessons` parameter type (`:70-77`):

```ts
  lessons: Array<{
    id: string;
    topic_id: string | null;
    name: string;
    lesson_type: string | null;
    order: number;
    created_at: string | null;
    label?: string | null;
    icon?: string | null;
  }>,
```

and the returned lesson object (`:172-179`):

```ts
          return {
            id: lesson.id,
            topic_id: lesson.topic_id ?? '',
            name: lesson.name,
            lesson_type: (lesson.lesson_type ?? 'theory') as 'theory' | 'practice',
            order: lesson.order,
            status: lessonStatus,
            label: lesson.label ?? null,
            icon: lesson.icon ?? null,
          };
```

- [ ] **Step 5: Thread the fields through `advanceCourseStructureForCompletion`**

In the same file, replace the `rawLessons` reconstruction (`:242-253`):

```ts
  const rawLessons = sections.flatMap((s) =>
    s.topics.flatMap((t) =>
      t.lessons.map((l) => ({
        id: l.id,
        topic_id: l.topic_id ?? null,
        name: l.name,
        lesson_type: l.lesson_type,
        order: l.order,
        created_at: null as string | null,
        label: l.label,
        icon: l.icon,
      }))
    )
  );
```

- [ ] **Step 6: Run the tests + typecheck to verify they pass**

Run: `pnpm test:unit -- courseStructure && pnpm exec tsc --noEmit`
Expected: PASS, and no type errors. If `tsc` reports other call sites constructing a `LessonWithStatus` literal (test factories, mocks), add `label: null, icon: null` to each.

- [ ] **Step 7: Commit**

```bash
git add src/types/lesson.ts src/lib/utils/courseStructure.ts src/lib/utils/courseStructure.test.ts
git commit -m "feat: thread lesson label/icon through the course structure"
```

---

### Task 6: Render the overrides, with kind-default fallback

**Files:**
- Modify: `src/lib/utils/lessonLabel.ts:24-48`
- Modify: `src/components/domain/lesson-list/LessonStepStrip.tsx:5-20`, `:81`

- [ ] **Step 1: Prefer the content label in `lessonKindLabel`**

In `src/lib/utils/lessonLabel.ts`, replace the `lessonKind` doc comment's closing lines and the `lessonKindLabel` function. First, append this paragraph to the `lessonKind` doc comment (after the "if a dedicated practice-subtype column is ever added" sentence):

```
 * Caveat: a content-authored `name` override on a *practice* lesson defeats the suffix
 * sniff and yields "anchor". Only theory lessons carry overrides today, and an explicit
 * `label`/`icon` override supersedes the kind-derived display anyway.
```

Then replace `lessonKindLabel` (`:38-48`) with:

```ts
/**
 * Learner-facing label for a lesson within a topic card. Uses the content-authored
 * `label` override when present (already in the content's language, so not routed through
 * i18n); otherwise derives it from the lesson's kind. Pass the `t` from `useTranslation()`.
 */
export function lessonKindLabel(
  lesson: Pick<LessonWithStatus, 'lesson_type' | 'name' | 'label'>,
  t: TranslateFn
): string {
  if (lesson.label) return lesson.label;
  const { key, default: defaultValue } = KIND_I18N[lessonKind(lesson)];
  return t(key, defaultValue);
}
```

- [ ] **Step 2: Add the icon registry and resolver**

In `src/components/domain/lesson-list/LessonStepStrip.tsx`, replace the import at `:5` and the `KIND_ICON` map at `:15-20`:

```tsx
import {
  Anchor,
  BadgeHelp,
  ChevronRight,
  Lightbulb,
  Map,
  RotateCw,
  Split,
  Waypoints,
} from '@tamagui/lucide-icons';
```

```tsx
const KIND_ICON: Record<LessonKind, typeof Anchor> = {
  discover: Lightbulb,
  anchor: Anchor,
  refresh: RotateCw,
  reconnect: Waypoints,
};

/**
 * Icons a lesson's content-authored `icon` may name (see the topic info.yaml `lessons:`
 * block in docs/specs/content-seeding/content-source-contract.md). Deliberately an
 * allowlist of named imports rather than a namespace import: `import * as` from
 * @tamagui/lucide-icons defeats tree-shaking and drags the whole icon set into the bundle.
 * Adding a new content icon = one line here; until then it falls back to the kind-default.
 */
const ICON_REGISTRY: Record<string, typeof Anchor> = {
  Anchor,
  BadgeHelp,
  Lightbulb,
  Map,
  RotateCw,
  Split,
  Waypoints,
};

/** The lesson's authored icon if it resolves, else the kind-default. */
function resolveLessonIcon(lesson: LessonWithStatus): typeof Anchor {
  return (lesson.icon ? ICON_REGISTRY[lesson.icon] : undefined) ?? KIND_ICON[lessonKind(lesson)];
}
```

- [ ] **Step 3: Use the resolver**

In the same file, replace `:81`:

```tsx
        const Icon = resolveLessonIcon(lesson);
```

- [ ] **Step 4: Typecheck and lint**

Run: `pnpm exec tsc --noEmit && pnpm lint`
Expected: no errors. (`type LessonKind` and `lessonKind` remain imported and used by `KIND_ICON` / `resolveLessonIcon`.)

- [ ] **Step 5: Commit**

```bash
git add src/lib/utils/lessonLabel.ts src/components/domain/lesson-list/LessonStepStrip.tsx
git commit -m "feat(lesson-list): render content label/icon overrides with kind fallback"
```

---

### Task 7: Regenerate seeds and confirm the regression guard

The whole point: topic 1.1's two primers currently both seed as `'The Why and the How'`.

**Files:**
- Modify: `supabase/seeds/content/01/hierarchy.sql` (generated — never hand-edit)

- [ ] **Step 1: Regenerate**

```bash
node skills/content-seeding/scripts/gen-seeds.mjs
```

- [ ] **Step 2: Verify the diff is exactly the new columns plus the topic-1.1 names**

Run: `git diff --stat supabase/seeds/content/ && git diff supabase/seeds/content/01/hierarchy.sql | head -30`

Expected: **only** `01/hierarchy.sql` changed (no `sql/*.sql` lesson file churn — `seed_hash` derives from screens only, which are untouched). Within it: the lessons INSERT/ON CONFLICT column lists gain `label, icon`; every lesson row gains `, NULL, NULL` **except** topic 1.1's two primers, which become:

```sql
  ('c5285ab7-e1a6-506a-9e93-a4cc07752b1e', '739bc529-d300-5c55-a137-a5b87f6c70c1', 'Why Invest in Your Relationship', 'theory', 1, 'Why', 'BadgeHelp'),
  ('9d5bf58d-65d0-55f8-a474-3bb611de7595', '739bc529-d300-5c55-a137-a5b87f6c70c1', 'How Insight Becomes Lasting Skill', 'theory', 2, 'How', 'Map'),
```

If any *other* lesson name changes, the parser is over-reaching — stop and fix Task 1. **No UUID may change** — identity is positional, and this change touches no id.

- [ ] **Step 3: Apply to the local DB**

```bash
supabase db reset
```
Expected: completes without error (the seeds now reference `lessons.label`/`lessons.icon`, so a
failure here means Task 4's migration did not apply). The row-level check happens in Task 10 Step 2,
against the running app.

- [ ] **Step 4: Commit**

```bash
git add supabase/seeds/content
git commit -m "content: regenerate seeds with lesson display metadata"
```

---

### Task 8: E2E coverage (Constitution I — E2E is the primary strategy)

This spec mocks the PostgREST responses (`mockCourseStructure`), so the test drives the render path
off mock rows — no dependency on the seeded DB, and it runs in CI unchanged. Reuse
`mockCourseStructure`; do not add a second mocking path (Constitution 0).

**Files:**
- Modify: `e2e/tests/lesson-list-topics.spec.ts:71-120` (mock `LESSONS`), and the `Lesson Items` describe at `:324-341`

- [ ] **Step 1: Give the TOPIC_1 lessons overrides in the mock**

`LESSON_1` (theory) gets a full override; `LESSON_2` (practice) stays override-free so the same
strip proves the kind-default fallback still works. **Leave `LESSON_3`/`LESSON_4` untouched** — the
existing `displays lesson steps labelled by kind` test asserts they still read anchor/discover, which
is the regression guard for unauthored lessons.

In `e2e/tests/lesson-list-topics.spec.ts`, replace the `LESSON_1` and `LESSON_2` entries of `LESSONS`:

```ts
  {
    id: LESSON_1,
    name: 'When Nothing Means Something',
    lesson_type: 'theory',
    order: 1,
    topic_id: TOPIC_1,
    created_at: '2025-01-01T00:00:00.000Z',
    label: 'Why',
    icon: 'BadgeHelp',
  },
  {
    id: LESSON_2,
    name: 'Turning Toward Bids',
    lesson_type: 'practice',
    order: 2,
    topic_id: TOPIC_1,
    created_at: '2025-01-01T00:00:00.000Z',
    label: null,
    icon: null,
  },
```

- [ ] **Step 2: Write the failing test**

Add to the `Lesson Items` describe (`:324`), after the existing
`displays lesson steps labelled by kind within expanded topic` test:

```ts
    test('content-authored label overrides the kind label; unauthored lessons keep theirs', async ({
      page,
    }) => {
      await page.goto('/lessons');

      // TOPIC_1 is completed and collapsed by default — expand it.
      await page.getByTestId(`topic-card-${TOPIC_1}-toggle`).click();

      // LESSON_1 is theory: without an override it would read "Discover".
      const lesson1 = page.getByTestId(`lesson-${LESSON_1}`);
      await expect(lesson1).toContainText('Why');
      await expect(lesson1).not.toContainText(/discover/i);

      // LESSON_2 has no override → still the kind-default.
      await expect(page.getByTestId(`lesson-${LESSON_2}`)).toContainText(/anchor/i);
    });
```

- [ ] **Step 3: Build and run**

The e2e config serves `dist/`, so a stale build silently tests old code:

```bash
pnpm build:web
pnpm test -- lesson-list-topics
```
Expected: PASS — the new test plus every pre-existing test in the file.

- [ ] **Step 4: Commit**

```bash
git add e2e/tests/lesson-list-topics.spec.ts
git commit -m "test(e2e): cover multi-primer lesson labels"
```

---

### Task 9: Docs

**Files:**
- Modify: `docs/specs/content-seeding/content-source-contract.md` (§1, §4, and a new §3.5)
- Modify: `docs/specs/INDEX.md`

- [ ] **Step 1: Document the `lessons:` block in the contract**

In `docs/specs/content-seeding/content-source-contract.md` §1, replace the topic line:

```
    draft/<CC>/<SS-slug>/<TT-slug>/info.yaml                  ← topic: name, teaser, lessons (optional)
```

Add a new section between §3 and §4:

```markdown
## 3.5 Per-lesson display metadata (`info.yaml`, hierarchy-only)

A topic's `info.yaml` may carry an **optional** `lessons:` block, keyed by the lesson `NN`
prefix and authored as inline flow lines. It exists so one topic can hold several primers
(`01-theory`, `02-theory`, …) that render as distinct nodes:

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
```

In §4, replace `lesson names derived from topic name + kind` with `lesson names from the info.yaml override else derived from topic name + kind; label/icon written only when overridden`.

- [ ] **Step 2: Index this plan (implementation-time rule, per `docs/specs/CLAUDE.md`)**

The Plans table is newest-first. In `docs/specs/INDEX.md`, insert this row directly under the
`|------|---------|` separator at `:16`, above the `2026-06-30-quests-daily-practice` row:

```markdown
| [plans/2026-07-17-lesson-display-metadata.md](plans/2026-07-17-lesson-display-metadata.md) | Per-lesson display overrides (`label`/`icon`/`name`) authored in the content repo's topic `info.yaml` `lessons:` block, so one topic can hold several primers that render as distinct nodes. Extends `parseInfoYaml` to read the nested block, threads the overrides through `scanTree` → `gen-hierarchy.mjs` → two new nullable columns (`lessons.label`, `lessons.icon`) → `LessonStepStrip`. Overrides only: unauthored fields stay NULL and fall back to the render layer's existing kind-defaults (`KIND_I18N`/`KIND_ICON`), keeping default labels translatable; icon names resolve through a curated `ICON_REGISTRY` allowlist. Design: [plans/2026-07-14-lesson-display-metadata-design.md](plans/2026-07-14-lesson-display-metadata-design.md). |
```

- [ ] **Step 3: Commit**

```bash
git add docs/specs/content-seeding/content-source-contract.md docs/specs/INDEX.md
git commit -m "docs: document the info.yaml lessons: display-metadata block"
```

---

### Task 10: Full verification

- [ ] **Step 1: Run every suite**

```bash
pnpm test:seeding
pnpm test:unit
pnpm exec tsc --noEmit
pnpm lint
pnpm build:web && pnpm test
```
Expected: all green. Report any failure with its output — do not claim completion without it (superpowers:verification-before-completion).

- [ ] **Step 2: Confirm the feature in the running app**

Log in at `/email-login` (`test@eql.com` / `test`), open the dashboard, expand the first topic card. Expected: two primer nodes reading **WHY** (badge-help icon) and **HOW** (map icon), followed by the anchor node still reading **ANCHOR** — no `Discover`, no duplicate names. Every other topic card is visually unchanged.

- [ ] **Step 3: Confirm the byte-identical regression guard**

Run: `git diff --stat main -- supabase/seeds/content/`
Expected: only `01/hierarchy.sql`. Every lesson row outside topic 1.1 differs from `main` **only** by the appended `, NULL, NULL` — no name changed, no UUID changed.
