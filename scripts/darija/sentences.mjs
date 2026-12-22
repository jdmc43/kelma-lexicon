// The Darija Open Dataset's sentences (its MIT-licensed version, commit f6b952c: English and Darija in Latin letters),
// written in Arabic script by a model that may not change a word; the Latin line stays beside it.
//   node scripts/darija/sentences.mjs   → sources/ary/sentences.jsonl   (OPENROUTER_API_KEY)
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { askJson, pool, spentThisRun } from '../../src/ai.mjs'
import { LEFT_OUT } from '../course/words.mjs'

const root = new URL('../..', import.meta.url).pathname
const OUT = `${root}sources/ary/sentences.jsonl`
const MODEL = process.env.LEXICON_DARIJA_MODEL || 'google/gemini-3.8-flash'
const BATCH = 25
const MOST = 4000

const SYSTEM = `You transliterate Moroccan Arabic (Darija) sentences from Latin script ("Arabizi") into Arabic script, as Moroccans write Darija in subtitles and messages: no short-vowel marks, no shadda.
Arabizi digits: 3 = ع, 7 = ح, 9 = ق, 2 = ء, 5 or kh = خ, 8 or gh = غ; ch = ش; S, T, D are the emphatic ص ط ض.
Transliterate word for word: never correct, translate, add or drop a word. Write the present's prefix with alif: kan- كان, kat- كات, kay- كاي (kanakl → كاناكل, kaychrb → كايشرب). Write the article as ال whatever letter follows (rrajl → الراجل, ddar → الدار). Write the negation as two words (ma3reftch → ما عرفتش). Keep the punctuation, with ؟ and ،.
ok is false when the sentence isn't Darija, is garbled, or doesn't mean what its English says; or when it is vulgar, sexual, violent or insulting.`
const SCHEMA = {
  type: 'object',
  properties: { items: { type: 'array', items: { type: 'object', properties: { id: { type: 'integer' }, arabic: { type: 'string' }, ok: { type: 'boolean' } }, required: ['id', 'arabic', 'ok'], additionalProperties: false } } },
  required: ['items'], additionalProperties: false
}

/** RFC 4180 rows. */
function csv(text) {
  const rows = [[]]
  for (const [, quoted, plain, end] of text.matchAll(/(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/g)) {
    rows.at(-1).push(quoted === undefined ? plain : quoted.replaceAll('""', '"'))
    if (end !== ',') rows.push([])
    if (!end) break
  }
  return rows.filter((row) => row.length > 1)
}

/** The sentences a course can use: a few words, said plainly. */
export function candidates() {
  const seen = new Set()
  return csv(fs.readFileSync(`${root}data/darija/sentences-mit.csv`, 'utf8')).slice(1).map(([english, latin], at) => ({ id: at + 1, english: english.trim(), latin: latin.trim() })).filter(({ english, latin }) => {
    const words = latin.split(/\s+/).length
    const key = latin.toLowerCase()
    if (words < 2 || words > 9 || seen.has(key) || LEFT_OUT.test(english) || /["“”()\[\]…/]|\.\.\./.test(latin + english) || !/[.!?]$/.test(english)) return false
    seen.add(key)
    return true
  })
}

export function darijaSentences() {
  if (!fs.existsSync(OUT)) return []
  return fs.readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map(JSON.parse).map(({ id, latin, english, arabic }) => ({ id, text: arabic, english, roman: latin, native: true }))
}

async function main() {
  const all = candidates()
  const chosen = all.sort((a, b) => a.latin.split(' ').length - b.latin.split(' ').length || a.id - b.id).filter((_, at, list) => at % Math.max(1, list.length / MOST) < 1).slice(0, MOST)
  console.log(`${all.length} usable, ${chosen.length} to write`)
  if (process.argv.includes('--count')) return
  const batches = []
  for (let at = 0; at < chosen.length; at += BATCH) batches.push(chosen.slice(at, at + BATCH))
  const answers = await pool(batches, 16, async (batch, index) => {
    const user = batch.map((item) => `${item.id}. ${item.latin}   ["${item.english}"]`).join('\n')
    try {
      const { answer } = await askJson({ model: MODEL, task: 'darija-sentences', system: SYSTEM, schema: SCHEMA, user })
      if (index % 20 === 0) console.log(`  ${index + 1}/${batches.length}, $${spentThisRun().toFixed(3)}`)
      return answer.items
    } catch (error) {
      console.error(`batch ${index}: ${error.message}`)
      return []
    }
  })
  const byId = new Map(chosen.map((item) => [item.id, item]))
  const kept = answers.flat().filter((item) => item.ok && byId.has(item.id) && /^[\p{Script=Arabic}\p{M}\s\p{P}]+$/u.test(item.arabic))
  fs.writeFileSync(OUT, kept.map((item) => JSON.stringify({ ...byId.get(item.id), arabic: item.arabic.trim() })).join('\n') + '\n')
  console.log(`${kept.length} kept of ${chosen.length}, $${spentThisRun().toFixed(3)}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
