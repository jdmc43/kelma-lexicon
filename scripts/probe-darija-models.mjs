// Which model conjugates Darija best: each writes the tables of verbs Wiktionary has in
// full, scored cell by cell against Wiktionary (by Kelma's Arabic keys).
//   node scripts/probe-darija-models.mjs model1 model2 …
import { createReadStream } from 'node:fs'
import { createGunzip } from 'node:zlib'
import readline from 'node:readline'
import { arabicKey } from '../src/keys.mjs'
// Darija writes a plural's ending و or وا (حمارو, حماروا): one spelling for scoring.
export const darijaKey = (word) => arabicKey(word).replace(/وا$/u, 'و')
import { askJson, pool, spentThisRun } from '../src/ai.mjs'

const root = new URL('..', import.meta.url).pathname
export const PERSONS = ['ana', 'nta', 'nti', 'huwa', 'hiya', 'hna', 'ntuma', 'huma']
const PERSON_TAGS = {
  ana: ['first-person', 'singular'], nta: ['second-person', 'singular', 'masculine'], nti: ['second-person', 'singular', 'feminine'],
  huwa: ['third-person', 'singular', 'masculine'], hiya: ['third-person', 'singular', 'feminine'], hna: ['first-person', 'plural'],
  ntuma: ['second-person', 'plural'], huma: ['third-person', 'plural']
}

export function wiktionaryCells(forms) {
  const cells = {}
  for (const [form, tagText] of forms) {
    const tags = new Set(tagText.split(' '))
    const tense = tags.has('imperative') ? 'imperative' : tags.has('non-past') ? 'nonpast' : tags.has('past') ? 'past' : ''
    if (!tense) continue
    for (const person of PERSONS) {
      if (PERSON_TAGS[person].every((tag) => tags.has(tag))) {
        const cell = `${tense}.${person}`
        if (!cells[cell]) cells[cell] = form
      }
    }
  }
  return cells
}

export const VERB_SCHEMA = {
  type: 'object',
  properties: {
    verbs: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          lemma: { type: 'string' },
          past: { type: 'object', properties: Object.fromEntries(PERSONS.map((p) => [p, { type: 'string' }])), required: PERSONS, additionalProperties: false },
          nonpast: { type: 'object', properties: Object.fromEntries(PERSONS.map((p) => [p, { type: 'string' }])), required: PERSONS, additionalProperties: false },
          imperative: { type: 'object', properties: { nta: { type: 'string' }, nti: { type: 'string' }, ntuma: { type: 'string' } }, required: ['nta', 'nti', 'ntuma'], additionalProperties: false }
        },
        required: ['lemma', 'past', 'nonpast', 'imperative'],
        additionalProperties: false
      }
    }
  },
  required: ['verbs'],
  additionalProperties: false
}

export const VERB_SYSTEM = `You are an expert in Moroccan Arabic (Darija) morphology. For each verb, given as its citation form (3rd person masculine singular past) in Arabic script with its English meaning, write its conjugation as Moroccans write Darija in Arabic script: no short-vowel marks, no shadda, the spelling used in Moroccan subtitles and social media.
- past: the 8 persons (ana, nta, nti, huwa, hiya, hna, ntuma, huma).
- nonpast: the bare non-past (imperfective) WITHOUT the present prefix ka-/ta- and without future غادي: e.g. for شرب: نشرب، تشرب، تشربي، يشرب، تشرب، نشربو، تشربو، يشربو.
- imperative: nta, nti, ntuma.
Use Darija, never Modern Standard Arabic forms. Return JSON only.`

async function main() {
  const models = process.argv.slice(2)
  const verbs = []
  const input = createReadStream(`${root}data/raw/ary.wikt.jsonl.gz`).pipe(createGunzip())
  for await (const line of readline.createInterface({ input })) {
    const entry = JSON.parse(line)
    if (entry.p !== 'verb' || !entry.l) continue
    const cells = wiktionaryCells(entry.f || [])
    if (Object.keys(cells).length >= 19) verbs.push({ word: cells['past.huwa'] || entry.w, gloss: entry.g, cells })
  }
  // Every 13th verb: a spread sample of 20.
  const sample = verbs.filter((_, index) => index % 13 === 0).slice(0, 20)
  console.log(`${verbs.length} verbs with full tables; probing ${sample.length}`)
  const prompt = sample.map((verb) => `${verb.word.replace(/[\u064B-\u0652]/g, '')} — ${verb.gloss}`).join('\n')
  for (const model of models) {
    const halves = [sample.slice(0, 10), sample.slice(10)]
    const answers = await pool(halves, 2, async (half) => (await askJson({
      model, task: 'probe-darija', system: VERB_SYSTEM, schema: VERB_SCHEMA,
      user: half.map((verb) => `${verb.word.replace(/[\u064B-\u0652]/g, '')} — ${verb.gloss}`).join('\n')
    })).answer.verbs)
    const got = answers.flat()
    let right = 0
    let total = 0
    const wrong = []
    sample.forEach((verb, index) => {
      const answer = got[index]
      for (const [cell, expected] of Object.entries(verb.cells)) {
        const [tense, person] = cell.split('.')
        const value = answer?.[tense]?.[person] || ''
        total++
        if (darijaKey(value) === darijaKey(expected)) right++
        else if (wrong.length < 12) wrong.push(`${verb.word} ${cell}: ${value || '—'} (Wiktionary ${expected})`)
      }
    })
    console.log(`\n${model}: ${right}/${total} cells = ${(100 * right / total).toFixed(1)}%`)
    for (const line of wrong) console.log(`  ✗ ${line}`)
  }
  console.log(`\nspent $${spentThisRun().toFixed(4)}`)
  void prompt
}

if (import.meta.url === `file://${process.argv[1]}`) await main()
