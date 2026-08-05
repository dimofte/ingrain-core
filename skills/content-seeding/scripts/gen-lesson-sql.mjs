// skills/content-seeding/scripts/gen-lesson-sql.mjs
// Validates a parsed *.screens.json document and emits its per-lesson SQL.
// Library only; the CLI entry point is gen-seeds.mjs.
// KEEP IN SYNC with the authoring-time validator in the content repo
// (instructions/publish/assets/validate-screens.mjs) and src/types/screen-content.ts.
import { sha256, sqlQuote, uuidv5 } from './lib.mjs'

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
      if (c.correctFeedback !== undefined && !nonEmptyString(c.correctFeedback))
        errors.push(`${at}: ordering.correctFeedback, when present, must be non-empty`)
      ph.forEach((p) => {
        if (p.feedback === undefined) return
        if (!nonEmptyString(p.feedback))
          errors.push(`${at}: phrase ${p.id ?? '?'}: feedback, when present, must be non-empty`)
        if (p.correctOrder === 1)
          errors.push(`${at}: phrase ${p.id ?? '?'}: correctOrder 1 carries no error piece`)
      })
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

// Hash of exactly the data emitted into screen rows. Unchanged content -> identical
// hash -> identical .sql file, so `git diff` still equals the change set.
export function lessonHash(doc) {
  return sha256(JSON.stringify(doc.screens.map((s, i) => ({ order: i + 1, type: s.type, content: s.content }))))
}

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
  const hash = lessonHash(doc)
  return [
    `-- GENERATED by skills/content-seeding (gen-seeds.mjs) — do not edit by hand.`,
    `-- Lesson ${lessonId} ← ${sourcePath}`,
    `BEGIN;`,
    `DO $$`,
    `BEGIN`,
    `IF (SELECT seed_hash FROM public.lessons WHERE id = '${lessonUuid}') IS DISTINCT FROM '${hash}' THEN`,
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
    `UPDATE public.lessons SET seed_hash = '${hash}' WHERE id = '${lessonUuid}';`,
    `END IF;`,
    `END $$;`,
    `COMMIT;`,
    ``,
  ].join('\n')
}
