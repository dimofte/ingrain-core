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
