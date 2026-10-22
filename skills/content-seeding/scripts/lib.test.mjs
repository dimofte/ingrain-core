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
    '2ed6657d-e927-568b-95e1-2665a8aea6a2'
  )
})

test('parseInfoYaml reads quoted strings and numbers', () => {
  const y = 'name: "Couple Foundations"\nformat_version: 1\nschema: 1\n'
  assert.deepEqual(parseInfoYaml(y), { name: 'Couple Foundations', format_version: 1, schema: 1 })
  assert.deepEqual(parseInfoYaml('name: "Co-Regulation — Calming Together"\nteaser: ""'),
    { name: 'Co-Regulation — Calming Together', teaser: '' })
})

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
    ['01-02-01-01', 'primer', 1],
    ['01-02-01-02', 'anchor', 2],
  ])
  // primer has a meta/json/ conversion artifact; anchor does not
  assert.equal(t.lessons[0].screensPath, 'draft/01/02-staying-calm/01-noticing/meta/json/01-primer.screens.json')
  assert.equal(t.lessons[1].screensPath, null)
})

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

test('scanTree attaches section.questsPath when section/quests.json exists', () => {
  const [course] = scanTree(FIXTURE_REPO)
  assert.equal(course.sections[0].questsPath, 'draft/01/02-staying-calm/section/quests.json')
})

test('resolveContentRepo prefers explicit arg and validates draft/ exists', () => {
  assert.equal(resolveContentRepo(FIXTURE_REPO), FIXTURE_REPO)
  assert.throws(() => resolveContentRepo('/nonexistent/path'), /draft/)
})
