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

test('a short sentence that says a word twice is left out', async () => {
  const { repeats } = await import('../scripts/course/sentences.mjs')
  for (const text of ['Tom ist Tom.', 'Ich bin, was ich bin.', 'Soy lo que soy.', 'لا لا ما عارفش']) assert.ok(repeats(text), text)
  for (const text of ['Das ist Karl.', 'Der Mann sieht den Mann im Park nicht.', '私は学生です。']) assert.ok(!repeats(text), text)
})

test('every built course teaches enough words (its report)', () => {
  // (Darija, Urdu, Thai and Persian have fewer sentences to choose from.)
  for (const code of codes) {
    const report = JSON.parse(fs.readFileSync(new URL(`../reports/${code}-course.json`, import.meta.url)))
    assert.ok(report.lemmas >= 600, `${code}: ${report.lemmas} words`)
    assert.ok(report.sentences >= 600, `${code}: ${report.sentences} sentences`)
    assert.equal(report.grammar, report.grammar - report.problems.length, `${code}: ${report.problems}`)
  }
})
