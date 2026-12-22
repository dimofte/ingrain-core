// skills/content-seeding/scripts/gen-seeds.mjs
// THE pipeline entry point. Wipes packages/api/db/seeds/content/ and regenerates every
// seed file from the content repo. Deterministic: unchanged inputs → byte-identical
// output, so `git diff packages/api/db/seeds/content/` after a run is the change set.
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
import { questSql } from './gen-quest-sql.mjs'

// Returns { files: [{rel, text}], report: {seeded, missing, stale, invalid} }.
// missing = .publish.md without .screens.json (excluded from seeds)
// stale   = JSON's sourceSha256 != current md hash (seeded anyway: last good conversion)
// invalid = JSON fails validation or lessonId mismatch (excluded from seeds)
export function generateSeeds(contentRepo) {
  const report = { seeded: [], missing: [], stale: [], invalid: [], questsSeeded: [], questsMissingLesson: [], questsInvalid: [] }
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
    // Quests reference lessons by FK; build them from the (post-invalidation) seeded set.
    const q = questSql(course, contentRepo)
    if (q.invalid.length) report.questsInvalid.push(...q.invalid)
    if (q.missingLesson.length) report.questsMissingLesson.push(...q.missingLesson)
    if (q.sql) {
      files.push({ rel: `${course.id}/quests.sql`, text: q.sql })
      report.questsSeeded.push(...q.included.map((x) => x.questId))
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
    questsSeeded: report.questsSeeded.length,
    questsMissingLesson: report.questsMissingLesson,
    questsInvalid: report.questsInvalid,
  }, null, 2))
  const gaps = report.missing.length + report.stale.length + report.invalid.length
    + report.questsMissingLesson.length + report.questsInvalid.length
  if ((checkOnly || strict) && gaps > 0) process.exit(1)
}
