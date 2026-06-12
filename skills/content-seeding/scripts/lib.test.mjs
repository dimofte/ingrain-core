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
