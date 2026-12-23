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
export const SEEDS_DIR = path.join(REPO_ROOT, 'example/content/seeds')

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

export function sqlQuote(value) {
  if (value === null || value === undefined || value === '') return 'NULL'
  return `'${String(value).replaceAll("'", "''")}'`
}

export function sha256(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

// --- content tree -----------------------------------------------------------

const LESSON_FILE_RE = /^(\d{2})-(primer|anchor|review|recap)\.publish\.md$/
const NUMBERED_DIR_RE = /^(\d{2})-/

function numberedSubdirsWithInfo(parent) {
  return readdirSync(parent)
    .filter((d) => NUMBERED_DIR_RE.test(d))
    .sort()
    .map((d) => path.join(parent, d))
    .filter((p) => statSync(p).isDirectory() && existsSync(path.join(p, 'info.yaml')))
}

// Returns [{id, name, format_version, sections:[{id, order, name, teaser, topics:[{id, order,
// name, teaser, lessons:[{id, order, kind, path, screensPath, label, icon, name}]}]}]}].
// label/icon/name are the topic info.yaml `lessons:` overrides (null when not authored);
// `name` null means "derive from the topic name + kind" (see gen-hierarchy.mjs).
// `path`/`screensPath` are relative to the content repo root (POSIX separators).
// screensPath is the conversion artifact at <topic>/meta/json/<NN>-<kind>.screens.json,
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
      const section = { id: `${cdir}-${sNum}`, order: Number(sNum), name: sinfo.name, teaser: sinfo.teaser ?? '', topics: [], questsPath: null }
      const questsAbs = path.join(spath, 'section', 'quests.json')
      section.questsPath = existsSync(questsAbs) ? rel(questsAbs) : null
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
          // Conversion artifacts live in the topic's `meta/json/` subdir, not beside the source.
          const screensAbs = path.join(tpath, 'meta', 'json', f.replace(/\.publish\.md$/, '.screens.json'))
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
        section.topics.push(topic)
      }
      course.sections.push(section)
    }
    courses.push(course)
  }
  return courses
}

// --- content repo location ---------------------------------------------------
// Precedence: explicit arg > $CONTENT_REPO_PATH > CONTENT_REPO_PATH in example/app/.env.local > example/content/ (the sample course)
export function resolveContentRepo(explicit) {
  const fromEnvLocal = () => {
    const envFile = path.join(REPO_ROOT, 'example/app/.env.local')
    if (!existsSync(envFile)) return undefined
    const raw = readFileSync(envFile, 'utf8').match(/^CONTENT_REPO_PATH=(.+)$/m)?.[1]?.trim()
    // .env.local is shell-sourced elsewhere, so values may be quoted
    return raw?.replace(/^["']|["']$/g, '')
  }
  const p = explicit ?? process.env.CONTENT_REPO_PATH ?? fromEnvLocal() ?? 'example/content'
  const abs = path.resolve(REPO_ROOT, p)
  if (!existsSync(path.join(abs, 'draft'))) {
    throw new Error(
      `Content repo not found at ${abs} (no draft/ directory). ` +
        `Set CONTENT_REPO_PATH in example/app/.env.local or pass --content-repo=<path>.`
    )
  }
  return abs
}

export function cliFlag(name) {
  const pref = `--${name}=`
  return process.argv.find((a) => a.startsWith(pref))?.slice(pref.length)
}
