// skills/content-seeding/scripts/gen-lesson-sql.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateLessonFile } from './gen-lesson-sql.mjs'

const meta = {
  lessonId: '01-02-01-01',
  kind: 'primer',
  sourcePath: 'draft/01/02-staying-calm/01-noticing/01-primer.publish.md',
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

test('rejects the retired theory kind', () => {
  assert.ok(validateLessonFile({ ...valid, _meta: { ...meta, kind: 'theory' } }).includes('_meta.kind invalid'))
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

import { lessonSql, lessonHash } from './gen-lesson-sql.mjs'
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

test('lessonHash is deterministic and changes when content changes', () => {
  const h1 = lessonHash(valid)
  assert.match(h1, /^[0-9a-f]{64}$/)
  assert.equal(h1, lessonHash(structuredClone(valid)))
  const changed = structuredClone(valid)
  changed.screens[0].content.paragraphs = ['different']
  assert.notEqual(lessonHash(changed), h1)
})

test('lessonSql guards shift/upsert/prune behind a seed_hash check', () => {
  const sql = lessonSql(valid)
  const lessonUuid = uuidv5('01-02-01-01')
  const hash = lessonHash(valid)
  assert.ok(sql.includes('DO $$'))
  assert.ok(sql.includes(`IF (SELECT seed_hash FROM public.lessons WHERE id = '${lessonUuid}') IS DISTINCT FROM '${hash}' THEN`))
  assert.ok(sql.includes(`UPDATE public.lessons SET seed_hash = '${hash}' WHERE id = '${lessonUuid}';`))
  // existing statements still present, now inside the guard
  assert.ok(sql.includes(`SET screen_order = screen_order + 1000 WHERE lesson_id = '${lessonUuid}'`))
  assert.ok(sql.includes('ON CONFLICT (id) DO UPDATE'))
  assert.ok(sql.includes(`DELETE FROM public.screens WHERE lesson_id = '${lessonUuid}' AND id NOT IN`))
})

test('ordering: feedback is optional but must be non-empty when present', () => {
  const ord = {
    type: 'ordering',
    content: {
      question: 'Arrange:',
      phrases: [
        { id: 'p1', text: 'a', correctOrder: 1 },
        { id: 'p2', text: 'b', correctOrder: 2, feedback: '   ' },
      ],
    },
  }
  assert.ok(validateLessonFile({ _meta: meta, screens: [ord] }).some((e) => /feedback/.test(e)))
})

test('ordering: the first phrase may not carry an error piece', () => {
  const ord = {
    type: 'ordering',
    content: {
      question: 'Arrange:',
      phrases: [
        { id: 'p1', text: 'a', correctOrder: 1, feedback: 'nope' },
        { id: 'p2', text: 'b', correctOrder: 2 },
      ],
    },
  }
  assert.ok(
    validateLessonFile({ _meta: meta, screens: [ord] }).some((e) => /correctOrder 1/.test(e))
  )
})

test('ordering: correctFeedback must be non-empty when present', () => {
  const ord = {
    type: 'ordering',
    content: {
      question: 'Arrange:',
      correctFeedback: '',
      phrases: [
        { id: 'p1', text: 'a', correctOrder: 1 },
        { id: 'p2', text: 'b', correctOrder: 2 },
      ],
    },
  }
  assert.ok(
    validateLessonFile({ _meta: meta, screens: [ord] }).some((e) => /correctFeedback/.test(e))
  )
})

test('ordering: a fully authored screen validates', () => {
  const ord = {
    type: 'ordering',
    content: {
      question: 'Arrange:',
      correctFeedback: 'That order is the point.',
      phrases: [
        { id: 'p1', text: 'a', correctOrder: 1 },
        { id: 'p2', text: 'b', correctOrder: 2, feedback: 'b needs a first.' },
      ],
    },
  }
  assert.deepEqual(validateLessonFile({ _meta: meta, screens: [ord] }), [])
})
