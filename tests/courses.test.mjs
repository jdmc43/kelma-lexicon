import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const codes = fs.readdirSync(new URL('../courses/spec/', import.meta.url)).filter((name) => name !== 'kit.mjs').map((name) => name.replace('.mjs', ''))

test('every language’s grammar: its own ids, a card on each point, a way to see it', async () => {
  assert.equal(codes.length, 24)
  for (const code of codes) {
    const { default: spec } = await import(`../courses/spec/${code}.mjs`)
    const ids = spec.points.map((point) => point.id)
    assert.equal(new Set(ids).size, ids.length, `${code}: an id twice`)
    for (const point of spec.points) {
      assert.ok(point.title, `${code} ${point.id}`)
      if (point.kind === 'tense') assert.ok(point.t.length && point.en && point.use, `${code} ${point.id}`)
      else assert.ok(point.front && point.back && point.match.length, `${code} ${point.id}`)
      assert.doesNotMatch(`${point.title} ${point.front} ${point.back} ${point.use}`, /—/, `${code} ${point.id}: em dash`)
    }
  }
})

test('patterns know a word’s ends in any script', async () => {
  for (const code of codes) {
    const { default: spec } = await import(`../courses/spec/${code}.mjs`)
    for (const { id, match } of spec.points) for (const { r } of match || []) if (r) {
      assert.doesNotMatch(r, /\\b/, `${code} ${id}: \\b knows Latin letters only`)
      assert.doesNotThrow(() => new RegExp(r, 'u'), `${code} ${id}`)
    }
  }
})
