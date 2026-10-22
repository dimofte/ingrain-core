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
  const jsonDir = join(topic, 'meta', 'json') // conversion artifacts live here, not beside the source
  mkdirSync(jsonDir, { recursive: true })
  writeFileSync(join(root, 'draft/01/info.yaml'), 'name: "C1"\nformat_version: 1\nschema: 1\n')
  writeFileSync(join(root, 'draft/01/02-sec/info.yaml'), 'name: "S2"\n')
  writeFileSync(join(topic, 'info.yaml'), 'name: "T7"\nteaser: ""\n')
  return { root, topic, jsonDir }
}

const screensDoc = (md, sha) => JSON.stringify({
  _meta: {
    lessonId: '01-02-07-01', kind: 'primer',
    sourcePath: 'draft/01/02-sec/07-top/01-primer.publish.md',
    sourceSha256: sha, formatVersion: 1,
  },
  screens: [{ type: 'info', content: { paragraphs: ['p'] } }],
})

test('generateSeeds: seeds converted lessons, reports missing ones', () => {
  const { root, topic, jsonDir } = makeRepo()
  const md = '# Screens: T7\n\nBody.\n'
  writeFileSync(join(topic, '01-primer.publish.md'), md)
  writeFileSync(join(jsonDir, '01-primer.screens.json'), screensDoc(md, sha256(md)))
  writeFileSync(join(topic, '02-anchor.publish.md'), '## Screen 1\n') // no JSON
  const { files, report } = generateSeeds(root)
  assert.deepEqual(files.map((f) => f.rel).sort(), ['01/hierarchy.sql', '01/sql/01-02-07-01.sql'])
  assert.deepEqual(report.seeded, ['01-02-07-01'])
  assert.deepEqual(report.missing, ['01-02-07-02'])
  assert.deepEqual(report.stale, [])
  assert.deepEqual(report.invalid, [])
})

test('generateSeeds: seeds quests, skips missing-lesson quests', () => {
  const { root, topic, jsonDir } = makeRepo()
  const md = '# Screens: T7\n\nBody.\n'
  writeFileSync(join(topic, '01-primer.publish.md'), md)
  writeFileSync(join(jsonDir, '01-primer.screens.json'), screensDoc(md, sha256(md)))
  const secDir = join(root, 'draft/01/02-sec/section')
  mkdirSync(secDir, { recursive: true })
  writeFileSync(join(secDir, 'quests.json'), JSON.stringify({
    _meta: { sectionId: '01-02' },
    quests: [
      { questId: '01-02-07-q01', lessonId: '01-02-07-01', title: 'Q', description: 'd', guidance: null, tips: ['a'], questType: 'countable', targetReps: 3, displayOrder: 0 },
      { questId: '01-02-07-q02', lessonId: '01-02-07-09', title: 'X', description: 'd', guidance: null, tips: [], questType: 'one_time', targetReps: 1, displayOrder: 1 },
    ],
  }))
  const { files, report } = generateSeeds(root)
  assert.deepEqual(report.questsSeeded, ['01-02-07-q01'])
  assert.deepEqual(report.questsMissingLesson, ['01-02-07-q02'])
  assert.deepEqual(report.questsInvalid, [])
  assert.ok(files.some((f) => f.rel === '01/quests.sql'))
})

test('generateSeeds: stale JSON is still seeded but reported', () => {
  const { root, topic, jsonDir } = makeRepo()
  const md = '# Screens: T7\n\nEdited after conversion.\n'
  writeFileSync(join(topic, '01-primer.publish.md'), md)
  writeFileSync(join(jsonDir, '01-primer.screens.json'), screensDoc(md, 'f'.repeat(64))) // wrong sha
  const { files, report } = generateSeeds(root)
  assert.ok(files.some((f) => f.rel === '01/sql/01-02-07-01.sql'))
  assert.deepEqual(report.stale, ['01-02-07-01'])
})

test('generateSeeds: invalid JSON is excluded and reported', () => {
  const { root, topic, jsonDir } = makeRepo()
  const md = 'x'
  writeFileSync(join(topic, '01-primer.publish.md'), md)
  const bad = JSON.parse(screensDoc(md, sha256(md)))
  bad.screens = [] // structurally invalid
  writeFileSync(join(jsonDir, '01-primer.screens.json'), JSON.stringify(bad))
  const { files, report } = generateSeeds(root)
  assert.equal(report.invalid.length, 1)
  assert.equal(report.invalid[0].id, '01-02-07-01')
  // nothing converted → course collapses to course-row-only hierarchy, no lesson sql
  assert.deepEqual(files.map((f) => f.rel), ['01/hierarchy.sql'])
})
