# Content Seeding Pipeline Implementation Plan (UI repo side)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a fully deterministic (no-LLM) seeding pipeline that turns the content repo's committed `*.screens.json` files + directory tree into Supabase seed SQL under `supabase/seeds/content/`, applied on `supabase db reset`.

**Architecture:** The sibling content repo (`eql/content`) owns lesson authoring AND the markdown→screens-JSON conversion; each lesson's `<NN>-<kind>.screens.json` lives in a `json/` subdir of its topic and records the source file's sha256 (see the companion plan `../content/docs/plans/2026-06-12-screens-conversion-pipeline.md`). This repo consumes those JSONs with zero-dependency Node scripts: scan tree → validate JSON (again, at the consumption boundary) → derive UUIDv5 ids → **regenerate ALL seed SQL from scratch** every run. Because generation is deterministic, unchanged inputs produce byte-identical files and `git diff` IS the change detector — no tracker, no watermark, no state file. A thin agent skill (`skills/content-seeding/`, symlinked into `.claude/skills/`) wraps regenerate → reset → verify → commit.

**Tech Stack:** Node 20+ (ESM `.mjs`, `node:crypto`, `node:test` directory runner — zero npm dependencies), Supabase CLI seeds (`config.toml` `sql_paths` globs), PostgreSQL upserts.

---

## Context you must internalize before starting

Read these first (in this order):

1. `docs/specs/content-seeding/content-source-contract.md` — the cross-repo contract. **It is rewritten by Task 10 of this plan** to reflect the architecture above (the committed version still describes a tracker/watermark design and points to a `screen-data-format.ts` that never existed). Until Task 10, treat THIS plan as authoritative where they disagree.
2. `src/types/screen-content.ts` — canonical JSONB shapes for the 5 screen types. The validator in Task 5 mirrors these.
3. `supabase/schemas/tables.sql` — `courses → sections → topics → lessons → screens`. Note `screens` has `UNIQUE(lesson_id, screen_order)` and `lessons.lesson_type IN ('theory','practice')`.
4. `supabase/seed.sql` — existing hand-written demo seed (stays untouched; e2e tests depend on it).

Facts about the content repo (default location `../content`, configurable):

- Tree: `draft/<CC>/<SS-slug>/<TT-slug>/<NN>-<kind>.publish.md`, kind ∈ `theory|anchor|review|recap`. `info.yaml` at course (`name`, `format_version`, `schema`), section (`name`), topic (`name`, `teaser`) levels. Topic dirs also contain noise (`meta/`, `reviews/`, `bak/`, drafts without `.publish.`) — only `NN-<kind>.publish.md` counts.
- After the content-repo plan runs, each converted lesson has a `<topic>/json/<NN>-<kind>.screens.json`. Its shape:

```json
{
  "_meta": {
    "lessonId": "01-02-07-01",
    "kind": "theory",
    "sourcePath": "draft/01/02-why-you-lose-your-mind/07-co-regulation/01-theory.publish.md",
    "sourceSha256": "<sha256 hex of the source .publish.md bytes>",
    "formatVersion": 1
  },
  "screens": [
    { "type": "info", "content": { "title": "...", "paragraphs": ["..."] } },
    { "type": "multiple_choice_single", "content": { "question": "...", "options": [], "correctFeedback": "..." } }
  ]
}
```

Key design decisions (already made — do not relitigate):

| Decision | Choice |
|---|---|
| Ownership split | Content repo: authoring + md→JSON conversion (LLM) + authoring-time validation. This repo: JSON→SQL (deterministic) + consumption-time re-validation. The `.screens.json` format is the inter-repo contract. |
| Content repo path | CLI `--content-repo=PATH` > env `CONTENT_REPO_PATH` > `CONTENT_REPO_PATH=` line in `.env.local` > default `../content` (resolved from this repo's root) |
| Change detection | None at runtime. Regenerate everything; deterministic output → `git diff supabase/seeds/content/` shows real changes. Conversion staleness (md edited after JSON authored) is detected by comparing `_meta.sourceSha256` to the current md hash — **reported, but the stale JSON is still seeded** (it's the last good conversion). |
| Lessons without JSON | Excluded from seeds (and topics/sections left empty by exclusions are pruned) — the DB never contains screen-less lessons. Reported as `missing`. |
| DB UUIDs | RFC-4122 UUIDv5 over the positional id (`"01-02-07-01"`), fixed namespace constant. Screen ids: UUIDv5 over `"<lesson-id>/screen-<NN>"` (NN = 1-based array position) |
| Generated artifacts (committed) | `supabase/seeds/content/<CC>/hierarchy.sql` + `supabase/seeds/content/<CC>/sql/<lesson-id>.sql`. The whole `supabase/seeds/content/` dir is wiped and rewritten each run. |
| Lesson display names | theory → `<topic name>`, anchor → `<topic name> — Practice`, review → `<topic name> — Review`, recap → `<topic name> — Recap` (constant in gen-hierarchy) |
| `lesson_type` | `theory → theory`; `anchor|review|recap → practice` |
| Course/section `description` | `NULL`; topic `description` ← `teaser` (NULL if empty); course `is_published` ← `true` |
| Tests | `node --test` (NOT jest — jest-expo is configured for React Native and would need config surgery for standalone `.mjs`). Directory test discovery requires Node ≥ 20. |
| Demo seed | `supabase/seed.sql` untouched; content seeds load after it via `sql_paths` globs |

**Cross-plan dependency:** the content repo plan (`../content/docs/plans/2026-06-12-screens-conversion-pipeline.md`) produces the real `.screens.json` files. Task 9 (smoke test) needs at least lesson `01-02-07-01` converted — if the content plan hasn't run yet, Task 9 Step 1 tells you how to hand-author that one file.

## File structure

```
skills/content-seeding/
├── SKILL.md                          # thin workflow: regenerate → reset → verify → commit
└── scripts/
    ├── lib.mjs                       # uuidv5, yaml-lite, tree scan, config, SQL helpers
    ├── lib.test.mjs
    ├── gen-hierarchy.mjs             # course tree → hierarchy.sql (+ pruneUnconverted)
    ├── gen-hierarchy.test.mjs
    ├── gen-lesson-sql.mjs            # screens JSON → validate → per-lesson SQL (library, no CLI)
    ├── gen-lesson-sql.test.mjs
    ├── gen-seeds.mjs                 # THE entry point: wipe + regenerate all + report
    ├── gen-seeds.test.mjs
    └── fixtures/
        └── content/draft/01/         # mini content tree for tests (md + one screens.json)
.claude/skills/content-seeding        # symlink → ../../skills/content-seeding
supabase/seeds/content/               # generated output (committed, fully regenerated each run)
```

---

### Task 1: Scaffolding (folders, symlink, config plumbing)

**Files:**
- Create: `skills/content-seeding/scripts/fixtures/` (dirs), `.claude/skills/content-seeding` (symlink)
- Modify: `supabase/config.toml:71`, `.env.example`, `package.json` (scripts block)

- [ ] **Step 1: Create folders and the symlink**

```bash
mkdir -p skills/content-seeding/scripts/fixtures
mkdir -p .claude/skills
ln -s ../../skills/content-seeding .claude/skills/content-seeding
```

Verify: `readlink .claude/skills/content-seeding` prints `../../skills/content-seeding`. The symlink is relative so it survives clones at any absolute path; git stores symlinks natively (mode 120000) and `.claude/` is not gitignored.

- [ ] **Step 2: Register content seeds in `supabase/config.toml`**

Change line 71 from:

```toml
sql_paths = ["./seed.sql"]
```

to:

```toml
sql_paths = ["./seed.sql", "./seeds/content/*/hierarchy.sql", "./seeds/content/*/sql/*.sql"]
```

List order is load order; globs sort alphabetically within each entry, so every course's `hierarchy.sql` (parent rows) loads before any `sql/*.sql` (screens). Globs that match nothing are fine — `db reset` keeps working before the first generation run.

- [ ] **Step 3: Document the config knob in `.env.example`**

Append:

```bash
# Path to the sibling eql/content repo checkout (consumed by skills/content-seeding).
# Relative paths are resolved from this repo's root. Override in .env.local if yours differs.
CONTENT_REPO_PATH=../content
```

- [ ] **Step 4: Add a test script to `package.json`**

In the `"scripts"` block, after `"test:unit"`:

```json
"test:seeding": "node --test skills/content-seeding/scripts/",
```

- [ ] **Step 5: Commit**

```bash
git add skills .claude/skills/content-seeding supabase/config.toml .env.example package.json
git commit -m "feat(content-seeding): scaffold skill folder, symlink, seed paths"
```

---

### Task 2: `lib.mjs` — uuidv5, yaml-lite, SQL helpers

**Files:**
- Create: `skills/content-seeding/scripts/lib.mjs`
- Test: `skills/content-seeding/scripts/lib.test.mjs`

- [ ] **Step 1: Write the failing tests**

```js
// skills/content-seeding/scripts/lib.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { uuidv5, CONTENT_NAMESPACE, parseInfoYaml, sqlQuote, sha256 } from './lib.mjs'

test('uuidv5 is deterministic and RFC-4122 shaped', () => {
  const a = uuidv5('01-02-07-01')
  const b = uuidv5('01-02-07-01')
  assert.equal(a, b)
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  assert.notEqual(uuidv5('01-02-07-02'), a)
})

test('uuidv5 matches the RFC reference vector', () => {
  // RFC 4122: uuidv5(DNS namespace, "www.example.com")
  assert.equal(
    uuidv5('www.example.com', '6ba7b810-9dad-11d1-80b4-00c04fd430c8'),
    '2ed6657d-e927-568b-95e3-3c52e9991b2c'
  )
})

test('parseInfoYaml reads quoted strings and numbers', () => {
  const y = 'name: "Couple Foundations"\nformat_version: 1\nschema: 1\n'
  assert.deepEqual(parseInfoYaml(y), { name: 'Couple Foundations', format_version: 1, schema: 1 })
  assert.deepEqual(parseInfoYaml('name: "Co-Regulation — Calming Together"\nteaser: ""'),
    { name: 'Co-Regulation — Calming Together', teaser: '' })
})

test('sqlQuote escapes single quotes', () => {
  assert.equal(sqlQuote("you'll"), "'you''ll'")
  assert.equal(sqlQuote(null), 'NULL')
  assert.equal(sqlQuote(''), 'NULL') // empty teaser → NULL description
})

test('sha256 hashes text', () => {
  assert.equal(sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
})

test('CONTENT_NAMESPACE is a frozen valid uuid', () => {
  assert.match(CONTENT_NAMESPACE, /^[0-9a-f-]{36}$/)
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm test:seeding`
Expected: FAIL — `Cannot find module './lib.mjs'`

- [ ] **Step 3: Implement `lib.mjs` (part 1)**

```js
// skills/content-seeding/scripts/lib.mjs
// Shared helpers for the content-seeding pipeline. Zero npm dependencies.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Fixed namespace for all content-derived UUIDs. NEVER change this value:
// every course/section/topic/lesson/screen id in the DB is uuidv5(<positional id>, THIS).
// Changing it re-keys every row and orphans all user progress.
export const CONTENT_NAMESPACE = 'c4f93e3b-7d29-4b8a-9a6e-1d6e8f0b2a51'

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
export const SEEDS_DIR = path.join(REPO_ROOT, 'supabase/seeds/content')

export function uuidv5(name, namespace = CONTENT_NAMESPACE) {
  const ns = Buffer.from(namespace.replaceAll('-', ''), 'hex')
  const digest = createHash('sha1')
    .update(Buffer.concat([ns, Buffer.from(name, 'utf8')]))
    .digest()
  const b = digest.subarray(0, 16)
  b[6] = (b[6] & 0x0f) | 0x50 // version 5
  b[8] = (b[8] & 0x3f) | 0x80 // RFC 4122 variant
  const h = b.toString('hex')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

// info.yaml files are flat key/value — a full YAML parser is not needed.
export function parseInfoYaml(text) {
  const out = {}
  for (const line of text.split('\n')) {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$/)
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

export function sqlQuote(value) {
  if (value === null || value === undefined || value === '') return 'NULL'
  return `'${String(value).replaceAll("'", "''")}'`
}

export function sha256(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm test:seeding`
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add skills/content-seeding/scripts/lib.mjs skills/content-seeding/scripts/lib.test.mjs
git commit -m "feat(content-seeding): uuidv5, yaml-lite, sql helpers"
```

---

### Task 3: `lib.mjs` — content tree scan + repo path resolution

**Files:**
- Modify: `skills/content-seeding/scripts/lib.mjs` (append)
- Create: fixture tree under `skills/content-seeding/scripts/fixtures/content/draft/01/`
- Test: `skills/content-seeding/scripts/lib.test.mjs` (append)

- [ ] **Step 1: Create the fixture tree** (theory lesson HAS a `json/` conversion artifact; anchor does NOT — that asymmetry drives later tests)

```bash
F=skills/content-seeding/scripts/fixtures/content/draft/01
mkdir -p "$F/02-staying-calm/01-noticing/meta" "$F/02-staying-calm/01-noticing/json" "$F/02-staying-calm/bak"
printf 'name: "Test Course"\nformat_version: 1\nschema: 1\n' > "$F/info.yaml"
printf 'name: "Staying Calm"\n' > "$F/02-staying-calm/info.yaml"
printf 'name: "Noticing Early"\nteaser: "Spot it before it spikes"\n' > "$F/02-staying-calm/01-noticing/info.yaml"
printf '# Screens: Noticing Early\n\nBody one.\n\nBody two.\n' > "$F/02-staying-calm/01-noticing/01-theory.publish.md"
printf '## Screen 1\n' > "$F/02-staying-calm/01-noticing/02-anchor.publish.md"
printf 'draft, must be ignored\n' > "$F/02-staying-calm/01-noticing/03-review.md"
printf 'noise, must be ignored\n' > "$F/02-staying-calm/01-noticing/meta/notes.md"
printf 'noise, must be ignored\n' > "$F/02-staying-calm/bak/old.md"
cat > "$F/02-staying-calm/01-noticing/json/01-theory.screens.json" <<'EOF'
{
  "_meta": {
    "lessonId": "01-02-01-01",
    "kind": "theory",
    "sourcePath": "draft/01/02-staying-calm/01-noticing/01-theory.publish.md",
    "sourceSha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "formatVersion": 1
  },
  "screens": [
    { "type": "info", "content": { "title": "Noticing Early", "paragraphs": ["Body one.", "Body two."] } }
  ]
}
EOF
```

(The dummy `sourceSha256` is deliberate: scanTree/hierarchy tests don't check freshness; the gen-seeds tests that DO check freshness build their own tmpdir fixtures with real hashes.)

- [ ] **Step 2: Append failing tests**

```js
// append to lib.test.mjs
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { scanTree, resolveContentRepo } from './lib.mjs'

const FIXTURE_REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/content')

test('scanTree walks the draft tree, publish-only, noise-free, with screensPath', () => {
  const courses = scanTree(FIXTURE_REPO)
  assert.equal(courses.length, 1)
  const c = courses[0]
  assert.deepEqual(
    { id: c.id, name: c.name, format_version: c.format_version },
    { id: '01', name: 'Test Course', format_version: 1 }
  )
  const s = c.sections[0]
  assert.deepEqual({ id: s.id, name: s.name, order: s.order }, { id: '01-02', name: 'Staying Calm', order: 2 })
  const t = s.topics[0]
  assert.deepEqual(
    { id: t.id, name: t.name, teaser: t.teaser, order: t.order },
    { id: '01-02-01', name: 'Noticing Early', teaser: 'Spot it before it spikes', order: 1 }
  )
  // 03-review.md (draft), meta/, bak/ are excluded; only the two .publish.md files count
  assert.deepEqual(t.lessons.map((l) => [l.id, l.kind, l.order]), [
    ['01-02-01-01', 'theory', 1],
    ['01-02-01-02', 'anchor', 2],
  ])
  // theory has a json/ conversion artifact; anchor does not
  assert.equal(t.lessons[0].screensPath, 'draft/01/02-staying-calm/01-noticing/json/01-theory.screens.json')
  assert.equal(t.lessons[1].screensPath, null)
})

test('resolveContentRepo prefers explicit arg and validates draft/ exists', () => {
  assert.equal(resolveContentRepo(FIXTURE_REPO), FIXTURE_REPO)
  assert.throws(() => resolveContentRepo('/nonexistent/path'), /draft/)
})
```

- [ ] **Step 3: Run tests to verify the new ones fail**

Run: `pnpm test:seeding`
Expected: FAIL — `scanTree` is not exported

- [ ] **Step 4: Append the implementation to `lib.mjs`**

```js
// --- content tree -----------------------------------------------------------

const LESSON_FILE_RE = /^(\d{2})-(theory|anchor|review|recap)\.publish\.md$/
const NUMBERED_DIR_RE = /^(\d{2})-/

function numberedSubdirsWithInfo(parent) {
  return readdirSync(parent)
    .filter((d) => NUMBERED_DIR_RE.test(d))
    .sort()
    .map((d) => path.join(parent, d))
    .filter((p) => statSync(p).isDirectory() && existsSync(path.join(p, 'info.yaml')))
}

// Returns [{id, name, format_version, sections:[{id, order, name, topics:[{id, order,
// name, teaser, lessons:[{id, order, kind, path, screensPath}]}]}]}].
// `path`/`screensPath` are relative to the content repo root (POSIX separators).
// screensPath is the conversion artifact at <topic>/json/<NN>-<kind>.screens.json,
// or null when it does not exist yet.
export function scanTree(contentRepo) {
  const rel = (abs) => path.relative(contentRepo, abs).split(path.sep).join('/')
  const draft = path.join(contentRepo, 'draft')
  const courses = []
  for (const cdir of readdirSync(draft).filter((d) => /^\d{2}$/.test(d)).sort()) {
    const cpath = path.join(draft, cdir)
    if (!statSync(cpath).isDirectory()) continue
    const cinfo = parseInfoYaml(readFileSync(path.join(cpath, 'info.yaml'), 'utf8'))
    const course = { id: cdir, name: cinfo.name, format_version: cinfo.format_version, sections: [] }
    for (const spath of numberedSubdirsWithInfo(cpath)) {
      const sNum = path.basename(spath).slice(0, 2)
      const sinfo = parseInfoYaml(readFileSync(path.join(spath, 'info.yaml'), 'utf8'))
      const section = { id: `${cdir}-${sNum}`, order: Number(sNum), name: sinfo.name, topics: [] }
      for (const tpath of numberedSubdirsWithInfo(spath)) {
        const tNum = path.basename(tpath).slice(0, 2)
        const tinfo = parseInfoYaml(readFileSync(path.join(tpath, 'info.yaml'), 'utf8'))
        const topic = {
          id: `${section.id}-${tNum}`,
          order: Number(tNum),
          name: tinfo.name,
          teaser: tinfo.teaser ?? '',
          lessons: [],
        }
        for (const f of readdirSync(tpath).sort()) {
          const m = f.match(LESSON_FILE_RE)
          if (!m) continue
          // Conversion artifacts live in a `json/` subdir of the topic, not beside the source.
          const screensAbs = path.join(tpath, 'json', f.replace(/\.publish\.md$/, '.screens.json'))
          topic.lessons.push({
            id: `${topic.id}-${m[1]}`,
            order: Number(m[1]),
            kind: m[2],
            path: rel(path.join(tpath, f)),
            screensPath: existsSync(screensAbs) ? rel(screensAbs) : null,
          })
        }
        section.topics.push(topic)
      }
      course.sections.push(section)
    }
    courses.push(course)
  }
  return courses
}

// --- content repo location ---------------------------------------------------
// Precedence: explicit arg > $CONTENT_REPO_PATH > CONTENT_REPO_PATH in .env.local > ../content
export function resolveContentRepo(explicit) {
  const fromEnvLocal = () => {
    const envFile = path.join(REPO_ROOT, '.env.local')
    if (!existsSync(envFile)) return undefined
    const raw = readFileSync(envFile, 'utf8').match(/^CONTENT_REPO_PATH=(.+)$/m)?.[1]?.trim()
    // .env.local is shell-sourced elsewhere, so values may be quoted
    return raw?.replace(/^["']|["']$/g, '')
  }
  const p = explicit ?? process.env.CONTENT_REPO_PATH ?? fromEnvLocal() ?? '../content'
  const abs = path.resolve(REPO_ROOT, p)
  if (!existsSync(path.join(abs, 'draft'))) {
    throw new Error(
      `Content repo not found at ${abs} (no draft/ directory). ` +
        `Set CONTENT_REPO_PATH in .env.local or pass --content-repo=<path>.`
    )
  }
  return abs
}

export function cliFlag(name) {
  const pref = `--${name}=`
  return process.argv.find((a) => a.startsWith(pref))?.slice(pref.length)
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `pnpm test:seeding`
Expected: PASS (8 tests)

- [ ] **Step 6: Commit**

```bash
git add skills/content-seeding/scripts/
git commit -m "feat(content-seeding): content tree scan + repo path resolution"
```

---

### Task 4: `gen-hierarchy.mjs` — hierarchy SQL + pruning of unconverted lessons

Courses/sections/topics/lessons are fully derivable from the tree — no LLM, no state. Lessons without a `.screens.json` are pruned (and topics/sections left empty by that are pruned too) so the DB never contains screen-less lessons or empty containers.

**Files:**
- Create: `skills/content-seeding/scripts/gen-hierarchy.mjs` (library only — the CLI entry point is `gen-seeds.mjs`, Task 7)
- Test: `skills/content-seeding/scripts/gen-hierarchy.test.mjs`

- [ ] **Step 1: Write the failing tests**

```js
// skills/content-seeding/scripts/gen-hierarchy.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { hierarchySql, pruneUnconverted } from './gen-hierarchy.mjs'
import { scanTree, uuidv5 } from './lib.mjs'

const FIXTURE_REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/content')

test('pruneUnconverted drops JSON-less lessons and empty containers', () => {
  const [course] = scanTree(FIXTURE_REPO)
  const pruned = pruneUnconverted(course)
  // anchor (no screens.json) dropped; theory kept
  assert.deepEqual(pruned.sections[0].topics[0].lessons.map((l) => l.id), ['01-02-01-01'])
  // a course where nothing is converted collapses to zero sections
  const none = structuredClone(course)
  none.sections[0].topics[0].lessons.forEach((l) => { l.screensPath = null })
  assert.deepEqual(pruneUnconverted(none).sections, [])
})

test('hierarchySql emits idempotent upserts for the pruned course', () => {
  const [course] = scanTree(FIXTURE_REPO)
  const sql = hierarchySql(pruneUnconverted(course))
  assert.ok(sql.startsWith('-- GENERATED by skills/content-seeding'))
  assert.ok(sql.includes('BEGIN;') && sql.trimEnd().endsWith('COMMIT;'))
  assert.ok(sql.includes(`'${uuidv5('01')}'`))          // course uuid
  assert.ok(sql.includes("'Test Course'"))
  assert.ok(sql.includes(`'${uuidv5('01-02')}'`))       // section uuid
  assert.ok(sql.includes("'Spot it before it spikes'")) // teaser → topic description
  assert.ok(sql.includes("'Noticing Early', 'theory', 1"))
  assert.ok(!sql.includes('— Practice'))                // pruned anchor row absent
  assert.equal((sql.match(/ON CONFLICT \(id\) DO UPDATE/g) ?? []).length, 4)
})

test('hierarchySql for an all-pruned course emits only the course row', () => {
  const [course] = scanTree(FIXTURE_REPO)
  const none = structuredClone(course)
  none.sections[0].topics[0].lessons.forEach((l) => { l.screensPath = null })
  const sql = hierarchySql(pruneUnconverted(none))
  assert.equal((sql.match(/ON CONFLICT \(id\) DO UPDATE/g) ?? []).length, 1)
})

test('hierarchySql refuses unknown format_version', () => {
  const [course] = scanTree(FIXTURE_REPO)
  assert.throws(() => hierarchySql({ ...course, format_version: 2 }), /format_version/)
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm test:seeding`
Expected: FAIL — `Cannot find module './gen-hierarchy.mjs'`

- [ ] **Step 3: Implement**

```js
// skills/content-seeding/scripts/gen-hierarchy.mjs
// Builds <CC>/hierarchy.sql content from a scanned course tree. Library only;
// the CLI entry point is gen-seeds.mjs.
import { sqlQuote, uuidv5 } from './lib.mjs'

// The seeder understands exactly this content format (course info.yaml format_version).
export const SUPPORTED_FORMAT_VERSION = 1

// Lesson display names are app-derived. Adjust here if product wants different copy.
const LESSON_NAME = {
  theory: (topic) => topic,
  anchor: (topic) => `${topic} — Practice`,
  review: (topic) => `${topic} — Review`,
  recap: (topic) => `${topic} — Recap`,
}
const LESSON_TYPE = { theory: 'theory', anchor: 'practice', review: 'practice', recap: 'practice' }

// Drop lessons without a converted .screens.json, then topics/sections left empty.
// The DB must never contain screen-less lessons or empty containers.
export function pruneUnconverted(course) {
  const sections = course.sections
    .map((s) => ({
      ...s,
      topics: s.topics
        .map((t) => ({ ...t, lessons: t.lessons.filter((l) => l.screensPath) }))
        .filter((t) => t.lessons.length > 0),
    }))
    .filter((s) => s.topics.length > 0)
  return { ...course, sections }
}

export function hierarchySql(course) {
  if (course.format_version !== SUPPORTED_FORMAT_VERSION) {
    throw new Error(
      `Course ${course.id} has format_version=${course.format_version}; this seeder supports ` +
        `${SUPPORTED_FORMAT_VERSION}. Update the pipeline first (see content-source-contract.md).`
    )
  }
  const lines = [
    `-- GENERATED by skills/content-seeding (gen-seeds.mjs) — do not edit by hand.`,
    `-- Source: content repo draft/${course.id} (positional ids → UUIDv5).`,
    `BEGIN;`,
    ``,
    `INSERT INTO public.courses (id, name, description, is_published) VALUES`,
    `  (${sqlQuote(uuidv5(course.id))}, ${sqlQuote(course.name)}, NULL, true)`,
    `ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, is_published = EXCLUDED.is_published;`,
  ]
  const sections = []
  const topics = []
  const lessons = []
  for (const s of course.sections) {
    sections.push(`  (${sqlQuote(uuidv5(s.id))}, ${sqlQuote(uuidv5(course.id))}, ${sqlQuote(s.name)}, NULL, ${s.order})`)
    for (const t of s.topics) {
      topics.push(`  (${sqlQuote(uuidv5(t.id))}, ${sqlQuote(uuidv5(s.id))}, ${sqlQuote(t.name)}, ${sqlQuote(t.teaser)}, ${t.order})`)
      for (const l of t.lessons) {
        lessons.push(
          `  (${sqlQuote(uuidv5(l.id))}, ${sqlQuote(uuidv5(t.id))}, ${sqlQuote(LESSON_NAME[l.kind](t.name))}, ${sqlQuote(LESSON_TYPE[l.kind])}, ${l.order})`
        )
      }
    }
  }
  if (sections.length) {
    lines.push(
      ``,
      `INSERT INTO public.sections (id, course_id, name, description, section_order) VALUES`,
      sections.join(',\n'),
      `ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, section_order = EXCLUDED.section_order;`
    )
  }
  if (topics.length) {
    lines.push(
      ``,
      `INSERT INTO public.topics (id, section_id, name, description, "order") VALUES`,
      topics.join(',\n'),
      `ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, "order" = EXCLUDED."order";`
    )
  }
  if (lessons.length) {
    lines.push(
      ``,
      `INSERT INTO public.lessons (id, topic_id, name, lesson_type, "order") VALUES`,
      lessons.join(',\n'),
      `ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, lesson_type = EXCLUDED.lesson_type, "order" = EXCLUDED."order";`
    )
  }
  lines.push(``, `COMMIT;`, ``)
  return lines.join('\n')
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm test:seeding`
Expected: PASS (12 tests)

- [ ] **Step 5: Commit**

```bash
git add skills/content-seeding/scripts/gen-hierarchy.mjs skills/content-seeding/scripts/gen-hierarchy.test.mjs
git commit -m "feat(content-seeding): hierarchy SQL generator with unconverted-lesson pruning"
```

---

### Task 5: `gen-lesson-sql.mjs` — screens JSON validation

The validator is the consumption-side quality gate. The content repo validates at authoring time with an equivalent script, but this repo re-validates everything it consumes — that double check is the drift detector between repos. Rules come from `src/types/screen-content.ts` plus DB CHECK constraints.

**Files:**
- Create: `skills/content-seeding/scripts/gen-lesson-sql.mjs` (validation half)
- Test: `skills/content-seeding/scripts/gen-lesson-sql.test.mjs`

- [ ] **Step 1: Write the failing tests**

```js
// skills/content-seeding/scripts/gen-lesson-sql.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateLessonFile } from './gen-lesson-sql.mjs'

const meta = {
  lessonId: '01-02-01-01',
  kind: 'theory',
  sourcePath: 'draft/01/02-staying-calm/01-noticing/01-theory.publish.md',
  sourceSha256: 'a'.repeat(64),
  formatVersion: 1,
}
const info = { type: 'info', content: { title: 'T', paragraphs: ['p1', 'p2'] } }
const mcqSingle = {
  type: 'multiple_choice_single',
  content: {
    question: 'Q?',
    options: [
      { id: 'a', text: 'right', isCorrect: true },
      { id: 'b', text: 'wrong', isCorrect: false, feedback: 'why b is wrong' },
      { id: 'c', text: 'wrong', isCorrect: false, feedback: 'why c is wrong' },
    ],
    correctFeedback: 'yes!',
  },
}
const valid = { _meta: meta, screens: [info, mcqSingle] }

test('accepts a valid lesson file', () => {
  assert.deepEqual(validateLessonFile(valid), [])
})

test('rejects bad _meta and unknown screen types', () => {
  assert.ok(validateLessonFile({ _meta: { ...meta, lessonId: 'nope' }, screens: [info] }).length > 0)
  assert.ok(
    validateLessonFile({ _meta: meta, screens: [{ type: 'video', content: {} }] })
      .some((e) => /screen 1.*type/i.test(e))
  )
  assert.ok(validateLessonFile({ _meta: meta, screens: [] }).some((e) => /at least one screen/.test(e)))
})

test('info: paragraphs must be non-empty strings', () => {
  const bad = { _meta: meta, screens: [{ type: 'info', content: { paragraphs: [] } }] }
  assert.ok(validateLessonFile(bad).length > 0)
})

test('mcq single: exactly one correct, feedback on every incorrect option', () => {
  const twoCorrect = structuredClone(mcqSingle)
  twoCorrect.content.options[1].isCorrect = true
  assert.ok(validateLessonFile({ _meta: meta, screens: [twoCorrect] }).some((e) => /exactly one/.test(e)))
  const noFeedback = structuredClone(mcqSingle)
  delete noFeedback.content.options[1].feedback
  assert.ok(validateLessonFile({ _meta: meta, screens: [noFeedback] }).some((e) => /feedback/.test(e)))
})

test('mcq multi: feedback required on ALL options, at least one correct', () => {
  const multi = {
    type: 'multiple_choice_multi',
    content: {
      question: 'Q?',
      options: [
        { id: 'a', text: 't', isCorrect: true, feedback: 'f' },
        { id: 'b', text: 't', isCorrect: false }, // missing feedback
      ],
      correctFeedback: 'ok',
    },
  }
  assert.ok(validateLessonFile({ _meta: meta, screens: [multi] }).some((e) => /feedback/.test(e)))
})

test('ordering: correctOrder must be 1..N exactly once', () => {
  const ord = {
    type: 'ordering',
    content: {
      question: 'Arrange:',
      phrases: [
        { id: 'p1', text: 'a', correctOrder: 1 },
        { id: 'p2', text: 'b', correctOrder: 3 }, // gap
      ],
    },
  }
  assert.ok(validateLessonFile({ _meta: meta, screens: [ord] }).some((e) => /correctOrder/.test(e)))
})

test('matching: pairs need unique ids and both texts', () => {
  const match = {
    type: 'matching',
    content: {
      question: 'Match:',
      pairs: [
        { leftId: 'l1', leftText: 'a', rightId: 'r1', rightText: 'x' },
        { leftId: 'l1', leftText: 'b', rightId: 'r2', rightText: 'y' }, // dup leftId
      ],
    },
  }
  assert.ok(validateLessonFile({ _meta: meta, screens: [match] }).some((e) => /unique/.test(e)))
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm test:seeding`
Expected: FAIL — `Cannot find module './gen-lesson-sql.mjs'`

- [ ] **Step 3: Implement the validator**

```js
// skills/content-seeding/scripts/gen-lesson-sql.mjs
// Validates a parsed *.screens.json document and emits its per-lesson SQL.
// Library only; the CLI entry point is gen-seeds.mjs.
// KEEP IN SYNC with the authoring-time validator in the content repo
// (instructions/publish/assets/validate-screens.mjs) and src/types/screen-content.ts.
import { sqlQuote, uuidv5 } from './lib.mjs'

const SCREEN_TYPES = ['info', 'multiple_choice_single', 'multiple_choice_multi', 'ordering', 'matching']

const nonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0

// Returns [] when valid, otherwise human-readable error strings.
export function validateLessonFile(doc) {
  const errors = []
  const m = doc?._meta
  if (!m || !/^\d{2}-\d{2}-\d{2}-\d{2}$/.test(m.lessonId ?? '')) {
    errors.push('_meta.lessonId must match CC-SS-TT-NN')
  }
  if (!['theory', 'anchor', 'review', 'recap'].includes(m?.kind)) errors.push('_meta.kind invalid')
  if (!nonEmptyString(m?.sourcePath)) errors.push('_meta.sourcePath required')
  if (!/^[0-9a-f]{64}$/.test(m?.sourceSha256 ?? '')) errors.push('_meta.sourceSha256 must be a sha256 hex')
  if (m?.formatVersion !== 1) errors.push('_meta.formatVersion must be 1')
  if (!Array.isArray(doc?.screens) || doc.screens.length === 0) {
    errors.push('screens: need at least one screen')
    return errors
  }
  doc.screens.forEach((s, i) => {
    const at = `screen ${i + 1}`
    if (!SCREEN_TYPES.includes(s.type)) {
      errors.push(`${at}: type "${s.type}" not in ${SCREEN_TYPES.join('|')}`)
      return
    }
    const c = s.content
    if (!c || typeof c !== 'object') return void errors.push(`${at}: content object required`)
    if (s.type === 'info') {
      if (!Array.isArray(c.paragraphs) || c.paragraphs.length === 0 || !c.paragraphs.every(nonEmptyString))
        errors.push(`${at}: info.paragraphs must be a non-empty array of non-empty strings`)
      if (c.title !== undefined && !nonEmptyString(c.title)) errors.push(`${at}: info.title, when present, must be non-empty`)
    } else if (s.type === 'multiple_choice_single' || s.type === 'multiple_choice_multi') {
      if (!nonEmptyString(c.question)) errors.push(`${at}: question required`)
      if (!nonEmptyString(c.correctFeedback)) errors.push(`${at}: correctFeedback required`)
      const opts = Array.isArray(c.options) ? c.options : []
      if (opts.length < 2) errors.push(`${at}: need >= 2 options`)
      if (new Set(opts.map((o) => o.id)).size !== opts.length) errors.push(`${at}: option ids must be unique`)
      opts.forEach((o) => {
        if (!nonEmptyString(o.id) || !nonEmptyString(o.text) || typeof o.isCorrect !== 'boolean')
          errors.push(`${at}: option ${o.id ?? '?'} needs id, text, isCorrect`)
      })
      const correct = opts.filter((o) => o.isCorrect).length
      if (s.type === 'multiple_choice_single') {
        if (correct !== 1) errors.push(`${at}: exactly one option must have isCorrect=true (got ${correct})`)
        opts.filter((o) => !o.isCorrect).forEach((o) => {
          if (!nonEmptyString(o.feedback)) errors.push(`${at}: option ${o.id}: feedback required on incorrect options`)
        })
      } else {
        if (correct < 1) errors.push(`${at}: at least one option must have isCorrect=true`)
        opts.forEach((o) => {
          if (!nonEmptyString(o.feedback)) errors.push(`${at}: option ${o.id}: feedback required on ALL multi options`)
        })
      }
    } else if (s.type === 'ordering') {
      if (!nonEmptyString(c.question)) errors.push(`${at}: question required`)
      const ph = Array.isArray(c.phrases) ? c.phrases : []
      if (ph.length < 2) errors.push(`${at}: need >= 2 phrases`)
      if (new Set(ph.map((p) => p.id)).size !== ph.length) errors.push(`${at}: phrase ids must be unique`)
      ph.forEach((p) => {
        if (!nonEmptyString(p.id) || !nonEmptyString(p.text)) errors.push(`${at}: phrases need id and text`)
      })
      const orders = ph.map((p) => p.correctOrder).sort((a, b) => a - b)
      if (!orders.every((o, i) => o === i + 1))
        errors.push(`${at}: correctOrder values must be exactly 1..${ph.length} (got ${orders.join(',')})`)
    } else if (s.type === 'matching') {
      if (!nonEmptyString(c.question)) errors.push(`${at}: question required`)
      const pairs = Array.isArray(c.pairs) ? c.pairs : []
      if (pairs.length < 2) errors.push(`${at}: need >= 2 pairs`)
      if (new Set(pairs.map((p) => p.leftId)).size !== pairs.length) errors.push(`${at}: leftId values must be unique`)
      if (new Set(pairs.map((p) => p.rightId)).size !== pairs.length) errors.push(`${at}: rightId values must be unique`)
      pairs.forEach((p) => {
        if (![p.leftId, p.leftText, p.rightId, p.rightText].every(nonEmptyString))
          errors.push(`${at}: every pair needs leftId/leftText/rightId/rightText`)
      })
    }
  })
  return errors
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm test:seeding`
Expected: PASS (19 tests)

- [ ] **Step 5: Commit**

```bash
git add skills/content-seeding/scripts/gen-lesson-sql.mjs skills/content-seeding/scripts/gen-lesson-sql.test.mjs
git commit -m "feat(content-seeding): screens JSON validator (consumption side)"
```

---

### Task 6: `gen-lesson-sql.mjs` — SQL emission

Screen UUIDs are `uuidv5("<lesson-id>/screen-<NN>")` — stable across re-seeds while a screen keeps its position. **Known consequence:** inserting/reordering screens mid-lesson shifts later positions → new UUIDs → the prune `DELETE` removes the old rows, and `user_exercise_mistakes.screen_id` is `ON DELETE CASCADE`, so mistake history for shifted screens is wiped. Acceptable pre-launch (content changed anyway); revisit post-launch if mistake retention matters. Emission must also be idempotent against a **live** DB (for future selective production applies); `UNIQUE(lesson_id, screen_order)` makes naive upserts collide during reorders, so existing rows are shifted out of the way first.

**Files:**
- Modify: `skills/content-seeding/scripts/gen-lesson-sql.mjs` (append)
- Test: `skills/content-seeding/scripts/gen-lesson-sql.test.mjs` (append)

- [ ] **Step 1: Append failing tests**

```js
// append to gen-lesson-sql.test.mjs
import { lessonSql } from './gen-lesson-sql.mjs'
import { uuidv5 } from './lib.mjs'

test('lessonSql emits shift + upsert + prune inside one transaction', () => {
  const sql = lessonSql(valid)
  const lessonUuid = uuidv5('01-02-01-01')
  const screen1 = uuidv5('01-02-01-01/screen-01')
  assert.ok(sql.includes('BEGIN;') && sql.trimEnd().endsWith('COMMIT;'))
  assert.ok(sql.includes(`SET screen_order = screen_order + 1000 WHERE lesson_id = '${lessonUuid}'`))
  assert.ok(sql.includes(`'${screen1}'`))
  assert.ok(sql.includes('ON CONFLICT (id) DO UPDATE'))
  assert.ok(sql.includes(`DELETE FROM public.screens WHERE lesson_id = '${lessonUuid}' AND id NOT IN`))
  assert.ok(sql.includes('::jsonb'))
})

test('lessonSql escapes apostrophes inside content', () => {
  const doc = structuredClone(valid)
  doc.screens[0].content.paragraphs = ["you'll see"]
  assert.ok(lessonSql(doc).includes("you''ll see"))
})

test('lessonSql throws on invalid input', () => {
  assert.throws(() => lessonSql({ _meta: meta, screens: [] }), /invalid/i)
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm test:seeding`
Expected: FAIL — `lessonSql` is not exported

- [ ] **Step 3: Append the implementation**

```js
export function lessonSql(doc) {
  const errors = validateLessonFile(doc)
  if (errors.length) throw new Error(`invalid lesson file:\n  ${errors.join('\n  ')}`)
  const { lessonId, sourcePath } = doc._meta
  const lessonUuid = uuidv5(lessonId)
  const rows = doc.screens.map((s, i) => {
    const order = i + 1
    const screenUuid = uuidv5(`${lessonId}/screen-${String(order).padStart(2, '0')}`)
    const json = JSON.stringify(s.content).replaceAll("'", "''")
    return { screenUuid, line: `  ('${screenUuid}', '${lessonUuid}', ${order}, ${sqlQuote(s.type)}, '${json}'::jsonb)` }
  })
  return [
    `-- GENERATED by skills/content-seeding (gen-seeds.mjs) — do not edit by hand.`,
    `-- Lesson ${lessonId} ← ${sourcePath}`,
    `BEGIN;`,
    ``,
    `-- Shift existing rows clear of UNIQUE(lesson_id, screen_order) before re-ordering upserts.`,
    `UPDATE public.screens SET screen_order = screen_order + 1000 WHERE lesson_id = '${lessonUuid}';`,
    ``,
    `INSERT INTO public.screens (id, lesson_id, screen_order, screen_type, content) VALUES`,
    rows.map((r) => r.line).join(',\n'),
    `ON CONFLICT (id) DO UPDATE SET`,
    `  screen_order = EXCLUDED.screen_order,`,
    `  screen_type = EXCLUDED.screen_type,`,
    `  content = EXCLUDED.content,`,
    `  updated_at = NOW();`,
    ``,
    `-- Prune screens removed from the lesson.`,
    `DELETE FROM public.screens WHERE lesson_id = '${lessonUuid}' AND id NOT IN (`,
    rows.map((r) => `  '${r.screenUuid}'`).join(',\n'),
    `);`,
    ``,
    `COMMIT;`,
    ``,
  ].join('\n')
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm test:seeding`
Expected: PASS (22 tests)

- [ ] **Step 5: Commit**

```bash
git add skills/content-seeding/scripts/gen-lesson-sql.mjs skills/content-seeding/scripts/gen-lesson-sql.test.mjs
git commit -m "feat(content-seeding): lesson screens SQL emitter"
```

---

### Task 7: `gen-seeds.mjs` — the single entry point (wipe + regenerate + report)

One command regenerates everything and reports conversion gaps. No output content depends on time or randomness, so unchanged inputs reproduce byte-identical files and `git diff` after a run is the complete change set.

**Files:**
- Create: `skills/content-seeding/scripts/gen-seeds.mjs`
- Test: `skills/content-seeding/scripts/gen-seeds.test.mjs`

- [ ] **Step 1: Write the failing tests** (tmpdir fixtures with REAL hashes, unlike the committed fixture)

```js
// skills/content-seeding/scripts/gen-seeds.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { generateSeeds } from './gen-seeds.mjs'
import { sha256 } from './lib.mjs'

function makeRepo() {
  const root = mkdtempSync(join(tmpdir(), 'genseeds-'))
  const topic = join(root, 'draft/01/02-sec/07-top')
  const jsonDir = join(topic, 'json') // conversion artifacts live here, not beside the source
  mkdirSync(jsonDir, { recursive: true })
  writeFileSync(join(root, 'draft/01/info.yaml'), 'name: "C1"\nformat_version: 1\nschema: 1\n')
  writeFileSync(join(root, 'draft/01/02-sec/info.yaml'), 'name: "S2"\n')
  writeFileSync(join(topic, 'info.yaml'), 'name: "T7"\nteaser: ""\n')
  return { root, topic, jsonDir }
}

const screensDoc = (md, sha) => JSON.stringify({
  _meta: {
    lessonId: '01-02-07-01', kind: 'theory',
    sourcePath: 'draft/01/02-sec/07-top/01-theory.publish.md',
    sourceSha256: sha, formatVersion: 1,
  },
  screens: [{ type: 'info', content: { paragraphs: ['p'] } }],
})

test('generateSeeds: seeds converted lessons, reports missing ones', () => {
  const { root, topic, jsonDir } = makeRepo()
  const md = '# Screens: T7\n\nBody.\n'
  writeFileSync(join(topic, '01-theory.publish.md'), md)
  writeFileSync(join(jsonDir, '01-theory.screens.json'), screensDoc(md, sha256(md)))
  writeFileSync(join(topic, '02-anchor.publish.md'), '## Screen 1\n') // no JSON
  const { files, report } = generateSeeds(root)
  assert.deepEqual(files.map((f) => f.rel).sort(), ['01/hierarchy.sql', '01/sql/01-02-07-01.sql'])
  assert.deepEqual(report.seeded, ['01-02-07-01'])
  assert.deepEqual(report.missing, ['01-02-07-02'])
  assert.deepEqual(report.stale, [])
  assert.deepEqual(report.invalid, [])
})

test('generateSeeds: stale JSON is still seeded but reported', () => {
  const { root, topic, jsonDir } = makeRepo()
  const md = '# Screens: T7\n\nEdited after conversion.\n'
  writeFileSync(join(topic, '01-theory.publish.md'), md)
  writeFileSync(join(jsonDir, '01-theory.screens.json'), screensDoc(md, 'f'.repeat(64))) // wrong sha
  const { files, report } = generateSeeds(root)
  assert.ok(files.some((f) => f.rel === '01/sql/01-02-07-01.sql'))
  assert.deepEqual(report.stale, ['01-02-07-01'])
})

test('generateSeeds: invalid JSON is excluded and reported', () => {
  const { root, topic, jsonDir } = makeRepo()
  const md = 'x'
  writeFileSync(join(topic, '01-theory.publish.md'), md)
  const bad = JSON.parse(screensDoc(md, sha256(md)))
  bad.screens = [] // structurally invalid
  writeFileSync(join(jsonDir, '01-theory.screens.json'), JSON.stringify(bad))
  const { files, report } = generateSeeds(root)
  assert.equal(report.invalid.length, 1)
  assert.equal(report.invalid[0].id, '01-02-07-01')
  // nothing converted → course collapses to course-row-only hierarchy, no lesson sql
  assert.deepEqual(files.map((f) => f.rel), ['01/hierarchy.sql'])
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm test:seeding`
Expected: FAIL — `Cannot find module './gen-seeds.mjs'`

- [ ] **Step 3: Implement**

```js
// skills/content-seeding/scripts/gen-seeds.mjs
// THE pipeline entry point. Wipes supabase/seeds/content/ and regenerates every
// seed file from the content repo. Deterministic: unchanged inputs → byte-identical
// output, so `git diff supabase/seeds/content/` after a run is the change set.
// Usage:
//   node skills/content-seeding/scripts/gen-seeds.mjs [--content-repo=PATH] [--strict]
//   node skills/content-seeding/scripts/gen-seeds.mjs --check    # report only, no writes
// Exit codes: 0 ok; 1 conversion gaps found (--check or --strict only).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SEEDS_DIR, cliFlag, resolveContentRepo, scanTree, sha256 } from './lib.mjs'
import { hierarchySql, pruneUnconverted } from './gen-hierarchy.mjs'
import { lessonSql, validateLessonFile } from './gen-lesson-sql.mjs'

// Returns { files: [{rel, text}], report: {seeded, missing, stale, invalid} }.
// missing = .publish.md without .screens.json (excluded from seeds)
// stale   = JSON's sourceSha256 != current md hash (seeded anyway: last good conversion)
// invalid = JSON fails validation or lessonId mismatch (excluded from seeds)
export function generateSeeds(contentRepo) {
  const report = { seeded: [], missing: [], stale: [], invalid: [] }
  const files = []
  for (const course of scanTree(contentRepo)) {
    for (const s of course.sections) for (const t of s.topics) for (const l of t.lessons) {
      if (!l.screensPath) { report.missing.push(l.id); continue }
      const doc = JSON.parse(readFileSync(path.join(contentRepo, l.screensPath), 'utf8'))
      const errors = validateLessonFile(doc)
      if (doc._meta?.lessonId && doc._meta.lessonId !== l.id)
        errors.push(`_meta.lessonId "${doc._meta.lessonId}" does not match file position "${l.id}"`)
      if (errors.length) {
        report.invalid.push({ id: l.id, errors })
        l.screensPath = null // exclude from hierarchy too (pruneUnconverted reads this)
        continue
      }
      const currentSha = sha256(readFileSync(path.join(contentRepo, l.path), 'utf8'))
      if (doc._meta.sourceSha256 !== currentSha) report.stale.push(l.id)
      files.push({ rel: `${course.id}/sql/${l.id}.sql`, text: lessonSql(doc) })
      report.seeded.push(l.id)
    }
    const pruned = pruneUnconverted(course)
    files.unshift({ rel: `${course.id}/hierarchy.sql`, text: hierarchySql(pruned) })
  }
  return { files, report }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const contentRepo = resolveContentRepo(cliFlag('content-repo'))
  const checkOnly = process.argv.includes('--check')
  const strict = process.argv.includes('--strict')
  const { files, report } = generateSeeds(contentRepo)
  if (!checkOnly) {
    rmSync(SEEDS_DIR, { recursive: true, force: true })
    for (const f of files) {
      const abs = path.join(SEEDS_DIR, f.rel)
      mkdirSync(path.dirname(abs), { recursive: true })
      writeFileSync(abs, f.text)
    }
  }
  console.log(JSON.stringify({
    mode: checkOnly ? 'check' : 'write',
    filesWritten: checkOnly ? 0 : files.length,
    seeded: report.seeded.length,
    missing: report.missing,
    stale: report.stale,
    invalid: report.invalid,
  }, null, 2))
  const gaps = report.missing.length + report.stale.length + report.invalid.length
  if ((checkOnly || strict) && gaps > 0) process.exit(1)
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm test:seeding`
Expected: PASS (25 tests)

- [ ] **Step 5: Smoke-run against the real content repo**

Run: `node skills/content-seeding/scripts/gen-seeds.mjs --check`
Expected: JSON report. If the content-repo plan hasn't run yet, every lesson (~40) appears in `missing` and exit code is 1 — that's correct behavior, not a bug. If some are converted, they appear in `seeded`.

- [ ] **Step 6: Commit**

```bash
git add skills/content-seeding/scripts/gen-seeds.mjs skills/content-seeding/scripts/gen-seeds.test.mjs
git commit -m "feat(content-seeding): gen-seeds entry point (wipe + regenerate + report)"
```

---

### Task 8: `SKILL.md` — the workflow for the executing agent

The skill is now thin and LLM-free: the executor runs commands and reads reports. Written for a Sonnet-class executor: numbered steps, exact commands, hard gates.

**Files:**
- Create: `skills/content-seeding/SKILL.md`

- [ ] **Step 1: Write the skill file**

```markdown
---
name: content-seeding
description: Regenerate Supabase content seeds from the eql/content repo's published lessons and screens JSON. Use when asked to seed content, sync lessons from the content repo, or refresh course/section/topic/lesson/screen seeds.
---

# Content Seeding

You regenerate the committed seed files under `supabase/seeds/content/` from the content
repo's directory tree and `*.screens.json` files, then apply and verify locally. This
pipeline is fully deterministic — you run scripts and read their reports; you never
author content, SQL, or UUIDs.

All commands run from the repo root. The content repo location is auto-resolved
(`CONTENT_REPO_PATH` env / `.env.local`, default `../content`); pass
`--content-repo=PATH` to override.

## Rules (read first)

- NEVER edit anything under `supabase/seeds/content/` by hand — the whole directory is
  wiped and regenerated by `gen-seeds.mjs`.
- The markdown→JSON conversion is NOT your job. It belongs to the content repo's
  `publish` skill (in `../content/instructions/publish/`). If conversions are missing or
  stale, report that to the user — do not try to write `.screens.json` files yourself.
- A failing gate means STOP and report; do not continue with a partial pipeline.

## Workflow

1. **Regenerate.**
   Run: `node skills/content-seeding/scripts/gen-seeds.mjs`
   Read the JSON report:
   - `missing` / `stale` / `invalid` all empty → clean run, continue.
   - `missing` non-empty → those lessons have no `.screens.json` yet; they are EXCLUDED
     from the seeds. `stale` non-empty → the lesson markdown changed after conversion;
     the old conversion was seeded. Either way: tell the user to run the content repo's
     `publish` skill for those lessons, and ask whether to continue with the partial
     seed or stop. `invalid` non-empty → a `.screens.json` is malformed; report the
     errors verbatim and stop (that's a content-repo bug to fix first).

2. **Review the diff.**
   Run: `git status --short supabase/seeds/content/ && git diff --stat supabase/seeds/content/`
   If there are no changes at all, report "content seeds already up to date" and skip to
   step 5 only if the user asked for verification; otherwise stop here.

3. **Apply and smoke-test locally.**
   Run: `pnpm supa:start` (if not running), then `supabase db reset`.
   Gate: reset completes without SQL errors. Then:
   `psql "$(supabase status -o env | grep DB_URL | cut -d= -f2- | tr -d '"')" -c "SELECT (SELECT count(*) FROM courses) AS courses, (SELECT count(*) FROM lessons) AS lessons, (SELECT count(*) FROM screens) AS screens;"`
   Sanity: lessons = demo(6) + the report's `seeded` count; screens > lessons.

4. **Regression check.**
   Run: `pnpm tsc && pnpm test`
   Gate: both pass. (Dashboard e2e tests must tolerate the extra course; if one assumed
   a single course, fix the test to select by name `Active Listening` — never delete
   seed data to make a test pass.)

5. **Commit** everything under `supabase/seeds/content/` with message
   `content: regenerate seeds (<N> lessons)` where N = the report's `seeded` count.
   Do not push unless asked.

## Failure recovery

Nothing is stateful. If a run is interrupted, just start again from step 1 — the
directory is wiped and rebuilt every time, and git has the last good version.
```

- [ ] **Step 2: Verify skill discovery**

Run: `ls -la .claude/skills/content-seeding/SKILL.md && head -5 skills/content-seeding/SKILL.md`
Expected: the symlinked path resolves and frontmatter prints. (Discovery by a live Claude session can only be confirmed in a fresh session — note this for the user.)

- [ ] **Step 3: Commit**

```bash
git add skills/content-seeding/SKILL.md
git commit -m "feat(content-seeding): executor skill workflow"
```

---

### Task 9: End-to-end smoke test (one real lesson through the whole pipe)

**Prerequisite:** at least lesson `01-02-07-01` has a `.screens.json` in the content repo — produced by the content-repo plan's smoke task (`../content/docs/plans/2026-06-12-screens-conversion-pipeline.md`, Task 7). If it doesn't exist yet, Step 1 below tells you what to do.

**Files:**
- Create (generated): `supabase/seeds/content/01/hierarchy.sql`, `supabase/seeds/content/01/sql/01-02-07-01.sql` (plus one file per any other converted lesson)

- [ ] **Step 1: Check the conversion exists**

Run: `ls ../content/draft/01/02-why-you-lose-your-mind/07-co-regulation/json/01-theory.screens.json`

If missing: STOP and run the content-repo plan first (its Task 7 converts exactly this lesson). Only if that's impossible, hand-author the file yourself following `../content/instructions/publish/authoring.md` (the conversion guide), then validate it with `cd ../content && node instructions/publish/assets/validate-screens.mjs draft/01/02-why-you-lose-your-mind/07-co-regulation/json/01-theory.screens.json`.

- [ ] **Step 2: Regenerate seeds**

Run: `node skills/content-seeding/scripts/gen-seeds.mjs`
Expected: report with `seeded` ≥ 1 including `01-02-07-01`; the other ~39 lessons in `missing` (fine — they're excluded, and their empty topics/sections are pruned). Inspect `supabase/seeds/content/01/hierarchy.sql`: it must contain the course row, ONLY sections/topics that have converted lessons, and only converted lesson rows.

- [ ] **Step 3: Apply via db reset and verify rows**

```bash
pnpm supa:start   # if not already running
supabase db reset
DB_URL=$(supabase status -o env | grep DB_URL | cut -d= -f2- | tr -d '"')
psql "$DB_URL" -c "SELECT c.name, count(DISTINCT l.id) lessons FROM courses c JOIN sections s ON s.course_id=c.id JOIN topics t ON t.section_id=s.id JOIN lessons l ON l.topic_id=t.id GROUP BY c.name ORDER BY 1;"
psql "$DB_URL" -c "SELECT screen_order, screen_type FROM screens sc JOIN lessons l ON l.id=sc.lesson_id WHERE l.name='Co-Regulation — Calming Together' AND l.lesson_type='theory' ORDER BY screen_order;"
```

Expected: 'Active Listening' (6 lessons, demo seed) + 'Couple Foundations' (= seeded count); second query lists the converted screens in order (mix of `info` and `multiple_choice_single`).

- [ ] **Step 4: Verify idempotency on a live DB** (the shift/upsert/prune path, not just fresh reset)

```bash
psql "$DB_URL" -f supabase/seeds/content/01/sql/01-02-07-01.sql
psql "$DB_URL" -c "SELECT count(*) FROM screens sc JOIN lessons l ON l.id=sc.lesson_id WHERE l.name='Co-Regulation — Calming Together' AND l.lesson_type='theory';"
```

Expected: re-applying succeeds (no unique-constraint errors) and the count is unchanged.

- [ ] **Step 5: Verify determinism**

```bash
node skills/content-seeding/scripts/gen-seeds.mjs
git status --short supabase/seeds/content/
```

Expected: second run produces zero changes (`git status` silent for that path).

- [ ] **Step 6: Regression — existing e2e suite still green**

Run: `pnpm tsc && pnpm test`
Expected: PASS. **Risk to watch:** dashboard/e2e tests now see TWO courses after reset. If a test assumed a single course (e.g. asserts on "the" course card), fix the test to select by course name (`Active Listening`) — do not remove the new seed data.

- [ ] **Step 7: Verify the lesson renders** (manual or via the `verify` skill): start the app (`pnpm start`), log in at `/email-login` with `test@eql.com` / `test`, confirm 'Couple Foundations' appears and the seeded lesson opens and pages through its screens.

- [ ] **Step 8: Commit the seed artifacts**

```bash
git add supabase/seeds/content/
git commit -m "content: first generated seeds (smoke lesson 01-02-07-01)"
```

---

### Task 10: Documentation — rewrite the contract, register the skill

**Files:**
- Modify: `CLAUDE.md`, `docs/specs/content-seeding/content-source-contract.md`

- [ ] **Step 1: Point CLAUDE.md at the skill.** Add under the `## Documentation` section (after the numbered list):

```markdown
### Agent skills

Project-owned agent skills live in `skills/` (symlinked into `.claude/skills/` for discovery).
- `skills/content-seeding/` — regenerates `supabase/seeds/content/` from the sibling
  content repo's published lessons + screens JSON (repo path configurable via
  `CONTENT_REPO_PATH` in `.env.local`). Fully deterministic; the md→JSON conversion
  lives in the content repo (`instructions/publish/`).
```

- [ ] **Step 2: Replace the contract.** Overwrite the body of `docs/specs/content-seeding/content-source-contract.md` with:

```markdown
# Content source contract

How this app (`eql/ui`) consumes couple-course content from the sibling **content repo**
(`eql/content`) to seed the Supabase DB.

- **Status:** v2 — supersedes the tracker/watermark design (2026-06). Both sides implemented:
  content side in `../content/instructions/publish/`, app side in `skills/content-seeding/`.
- **Owner split:** the content repo owns authoring AND markdown→screens conversion; its
  committed `*.screens.json` files are the published artifact. **This repo owns turning those
  JSONs into seed SQL** — UUID derivation, upserts, supabase config. The content repo never
  produces SQL; this repo never parses lesson markdown.

## 1. Where content lives

Sibling checkout (default `../content`, configurable via `CONTENT_REPO_PATH`):

    draft/<CC>/<SS-slug>/<TT-slug>/<NN>-<kind>.publish.md       ← a published lesson (source)
    draft/<CC>/<SS-slug>/<TT-slug>/json/<NN>-<kind>.screens.json ← its conversion (committed artifact)
    draft/<CC>/info.yaml                                      ← course: name, format_version, schema
    draft/<CC>/<SS-slug>/info.yaml                            ← section: name
    draft/<CC>/<SS-slug>/<TT-slug>/info.yaml                  ← topic: name, teaser

`<kind>` ∈ `theory|anchor|review|recap`. Only `*.publish.md` lessons exist for seeding
purposes; drafts and noise dirs (`meta/`, `reviews/`, `bak/`) are ignored. The filesystem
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
        "kind": "theory",
        "sourcePath": "draft/01/.../01-theory.publish.md",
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

## 4. App-side pipeline

`node skills/content-seeding/scripts/gen-seeds.mjs` wipes and regenerates
`supabase/seeds/content/` (committed): per course a `hierarchy.sql` (courses/sections/
topics/lessons upserts; `lesson_type`: theory→theory, others→practice; lesson names
derived from topic name + kind) and per lesson a `sql/<lesson-id>.sql` (screens upsert,
idempotent against a live DB). Lessons without a `.screens.json` are excluded, and
emptied topics/sections pruned; stale conversions are seeded (last good version) and
reported. Generation is deterministic → `git diff supabase/seeds/content/` is the change
detector. Applied locally via `supabase db reset` (`sql_paths` globs in
`supabase/config.toml`).

## 5. format_version

Course-level, global, migrate-forward. The pipeline hard-fails on an unknown value
(`SUPPORTED_FORMAT_VERSION` in `gen-hierarchy.mjs`); bumping it means updating the
content repo's converter, both validators, and this constant — then reconverting.

## 6. Production (future)

Generated SQL is idempotent against a live DB. Selective apply = `git diff --name-only
<deployed-ref> HEAD -- supabase/seeds/content/`, apply `hierarchy.sql` files first, then
lesson files, with `psql -f`. Not built yet.

## References
- Conversion skill + conventions: `../content/instructions/publish/SKILL.md`
- Conversion guide (md → screens JSON): `../content/instructions/publish/authoring.md`
- Canonical screen shapes: `src/types/screen-content.ts` (this repo)
```

- [ ] **Step 3: Commit**

```bash
git add CLAUDE.md docs/specs/content-seeding/content-source-contract.md
git commit -m "docs: contract v2 (screens JSON artifact), register content-seeding skill"
```

---

## Out of scope (deliberately)

- **md→JSON conversion** — owned by the content repo; see `../content/docs/plans/2026-06-12-screens-conversion-pipeline.md`.
- **Full ~40-lesson seed** — happens naturally once the content repo converts all lessons; this repo's part is just re-running `gen-seeds.mjs`.
- **Production selective apply** — the SQL is already live-DB idempotent; when needed:
  `git diff --name-only <deployed-ref> HEAD -- supabase/seeds/content/ | sort` (sorting puts each course's `hierarchy.sql` before its `sql/*.sql`), then `psql "$PROD_DB_URL" -f <file>` per file. Avoids rewriting ~10k unchanged screen rows and keeps `updated_at` meaningful. Not built now (YAGNI).
- **Renumbering migrations** — pre-launch, delete+create semantics are acceptable; revisit post-launch.
- **Screen-position UUID churn** (mistake-history CASCADE on mid-lesson inserts) — accepted pre-launch; revisit post-launch with content-stable screen keys if retention matters.
