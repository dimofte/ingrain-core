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
