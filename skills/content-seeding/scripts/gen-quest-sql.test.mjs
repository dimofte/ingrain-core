import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { questSql, validateQuestsFile } from './gen-quest-sql.mjs'
import { uuidv5 } from './lib.mjs'

function courseWithQuests(root, quests) {
  const rel = 'draft/01/02-sec/section/quests.json'
  mkdirSync(path.join(root, 'draft/01/02-sec/section'), { recursive: true })
  writeFileSync(path.join(root, rel), JSON.stringify({ _meta: { sectionId: '01-02' }, quests }))
  return {
    id: '01',
    sections: [{
      id: '01-02', questsPath: rel,
      topics: [{ id: '01-02-01', lessons: [{ id: '01-02-01-01', screensPath: 'x' }] }],
    }],
  }
}

test('validateQuestsFile catches bad rows', () => {
  assert.deepEqual(validateQuestsFile({ quests: [] }), [])
  const errs = validateQuestsFile({ quests: [{ questId: 'q', lessonId: 'l', title: '', questType: 'x', targetReps: 99, tips: [] }] })
  assert.ok(errs.length >= 3)
})

test('questSql upserts included quests, prunes, skips missing-lesson', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'gq-'))
  const course = courseWithQuests(root, [
    { questId: '01-02-01-q01', lessonId: '01-02-01-01', title: 'A', description: 'd', guidance: null, tips: ['t1', "it's"], questType: 'countable', targetReps: 3, displayOrder: 0 },
    { questId: '01-02-01-q02', lessonId: '01-02-09-01', title: 'B', description: 'd', guidance: 'g', tips: [], questType: 'one_time', targetReps: 1, displayOrder: 1 },
  ])
  const r = questSql(course, root)
  assert.deepEqual(r.missingLesson, ['01-02-01-q02'])
  assert.equal(r.included.length, 1)
  assert.ok(r.sql.includes(uuidv5('01-02-01-q01')))
  assert.ok(r.sql.includes(uuidv5('01-02-01-01')))    // lesson_id
  assert.ok(r.sql.includes("ARRAY['t1', 'it''s']::text[]"))
  assert.ok(r.sql.includes('ON CONFLICT (id) DO UPDATE'))
  assert.ok(r.sql.includes('DELETE FROM public.quests'))
  rmSync(root, { recursive: true, force: true })
})

test('no quests.json in course → sql null', () => {
  const r = questSql({ id: '01', sections: [{ id: '01-02', questsPath: null, topics: [] }] }, '/tmp')
  assert.equal(r.sql, null)
})

test('invalid quests.json reported, excluded', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'gq-'))
  const course = courseWithQuests(root, [
    { questId: '01-02-01-q01', lessonId: '01-02-01-01', title: '', questType: 'nope', targetReps: 0, tips: [] },
  ])
  const r = questSql(course, root)
  assert.equal(r.invalid.length, 1)
  assert.equal(r.included.length, 0)
  rmSync(root, { recursive: true, force: true })
})
