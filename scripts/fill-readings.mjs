// Readings for the frequent words a net's dictionaries don't read (Hebrew, Persian and Urdu written without their
// vowels, Thai): written with AI once, when the net is built, in the style of the net's own readings (Wiktionary's),
// and checked against them first (--probe: how often the model agrees with Wiktionary on words it reads). The answers
// go to sources/<code>/readings-ai.jsonl (source "a"): a reading only, never a lemma; a dictionary's reading of the
// same word comes first.
//   node scripts/fill-readings.mjs he fa ur th        (LEXICON_READING_LIMIT frequent words each, default 30000)
//   node scripts/fill-readings.mjs --probe he fa ur th
//   node scripts/fill-readings.mjs --choose he fa ur th
// --choose: a frequent word Wiktionary reads several ways (Hebrew אתה: atá "you", itáh "with her"), its reading as it
// is most often meant, chosen by the model among Wiktionary's (sources/<code>/readings-chosen.jsonl, ranked above
// the others: pri 5).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { wordKey } from '../src/keys.mjs'
import { language } from '../src/languages.mjs'
import { readNet } from '../src/net.mjs'
import { askJson, ledgerTotal, pool, spentThisRun } from '../src/ai.mjs'
import { readFrequency } from './build-net.mjs'
import { romanizeWord } from '@kelma/words'

const root = new URL('..', import.meta.url).pathname
// Gemini 3.8 Flash: the model the lexicon uses for Arabic script (fill-gaps.mjs).
const MODEL = process.env.LEXICON_READING_MODEL || 'google/gemini-3.8-flash'
const LIMIT = Number(process.env.LEXICON_READING_LIMIT || 30000)
const BATCH = 120
const CONCURRENCY = Number(process.env.LEXICON_AI_CONCURRENCY || 8)
// A reading: Latin letters (with their diacritics and Thai's ɛ ɔ ə), apostrophes, hyphens, ʿ ʾ, spaces.
const READING = /^[\p{Script=Latin}\p{M}ʿʾʼ'’ -]+$/u
const NAMES = { he: 'Hebrew', fa: 'Persian (Iranian)', ur: 'Urdu', th: 'Thai' }
const NOTES = {
  he: 'Words are written without niqqud: give the reading of the word as it is most often meant, in modern Israeli pronunciation. A prefixed particle (ו ה ב כ ל מ ש) is read with the word, joined by a hyphen (שאני: she-aní; והבית: ve-ha-báyit). Mark the stressed vowel with an acute accent as the examples do.',
  fa: 'Give the modern Iranian pronunciation (â for the long a, e and o for the short vowels, u and i for the long ones, x for خ, š for ش, č for چ, ž for ژ, ġ for both ق and غ, \' for ع and ء, -e for the ezafe only when it is written), as the examples do.',
  ur: 'Give the standard Urdu pronunciation in the examples\' transliteration (ā ī ū for the long vowels, e o ai au, ṭ ḍ ṛ for the retroflex sounds, bh ph th kh gh for the aspirated, ś for ش, x for خ, ġ for غ, q for ق, z for ز ذ ض ظ, a nasal vowel with a tilde: nahī̃, mẽ, hū̃).',
  th: 'Thai is written without spaces: each item is one word. Give the reading in the examples\' system (Paiboon-style, with tone marks on the vowels: tîi, bɛ̀ɛp, kɔ̌ɔ, dtìt-dtɔ̀ɔ; syllables of one word joined by hyphens).'
}
const SCHEMA = {
  type: 'object',
  properties: {
    items: { type: 'array', items: { type: 'object', properties: { word: { type: 'string' }, reading: { type: 'string' } }, required: ['word', 'reading'], additionalProperties: false } }
  },
  required: ['items'],
  additionalProperties: false
}

const loadNet = (code) => readNet(`${root}nets/${code}.json.gz`)
const isWord = (word) => /\p{L}/u.test(word) && !/[\p{Script=Latin}\d]/u.test(word)

/** Frequent words with Wiktionary's reading, for examples (and the probe). */
function readWords(code, net) {
  const read = []
  for (const [word] of readFrequency(code).slice(0, LIMIT)) {
    if (!isWord(word)) continue
    const reading = net.romanOf(word)
    if (reading) read.push([word, reading])
  }
  return read
}

function system(code, examples) {
  return `You transliterate ${NAMES[code]} words into Latin letters for a learner's dictionary. ${NOTES[code]}\n` +
    `Examples (word = reading):\n${examples.map(([word, reading]) => `${word} = ${reading}`).join('\n')}\n` +
    'Answer every word given, in order, with its one most likely reading. A word that isn\'t ' + NAMES[code] + ' (another language, a typo, a fragment): an empty reading.'
}

async function readAll(code, words, examples) {
  const batches = []
  for (let at = 0; at < words.length; at += BATCH) batches.push(words.slice(at, at + BATCH))
  const out = new Map()
  let done = 0
  await pool(batches, CONCURRENCY, async (batch) => {
    try {
      const { answer } = await askJson({ model: MODEL, task: `readings-${code}`, system: system(code, examples), schema: SCHEMA, user: batch.join('\n'), maxTokens: 6000 })
      for (const item of answer.items || []) {
        const reading = String(item.reading || '').trim()
        if (batch.includes(item.word) && reading && READING.test(reading)) out.set(item.word, reading)
      }
    } catch (err) {
      console.error(`  ${code}: a batch failed: ${err.message}`)
    }
    done++
    if (done % 20 === 0) process.stderr.write(`  ${code}: ${done}/${batches.length} batches, $${spentThisRun().toFixed(2)}\n`)
  })
  return out
}

// Two readings agree when they spell the same sounds: without accents, tone marks, apostrophes, hyphens or spaces.
const plain = (text) => String(text || '').normalize('NFD').replace(/[\p{M}ʿʾʼ'’\s-]/gu, '').toLowerCase()

async function probe(code) {
  const net = loadNet(code)
  const read = readWords(code, net)
  const examples = read.filter((pair, index) => index % 7 === 0).slice(0, 40)
  const sample = read.filter((pair, index) => index % 7 === 3).slice(0, 300)
  const answers = await readAll(code, sample.map(([word]) => word), examples)
  const agree = sample.filter(([word, reading]) => plain(answers.get(word)) === plain(reading))
  const misses = sample.filter(([word, reading]) => plain(answers.get(word)) !== plain(reading)).slice(0, 25).map(([word, reading]) => `${word}: ${reading} / ${answers.get(word) || '—'}`)
  const report = { language: code, model: MODEL, sample: sample.length, agree: +(100 * agree.length / sample.length).toFixed(1), misses }
  mkdirSync(`${root}reports`, { recursive: true })
  writeFileSync(`${root}reports/${code}-readings-ai.json`, JSON.stringify(report, null, 2) + '\n')
  console.log(`${code}: ${report.agree}% of ${sample.length} readings agree with Wiktionary's`)
}

async function fill(code) {
  if (!language(code).readings) throw new Error(`${code}: not a language read from a dictionary`)
  const net = loadNet(code)
  const read = readWords(code, net)
  const examples = read.filter((pair, index) => index % 7 === 0).slice(0, 40)
  const file = `${root}sources/${code}/readings-ai.jsonl`
  const had = new Map()
  if (existsSync(file)) for (const line of readFileSync(file, 'utf8').split('\n').filter(Boolean)) { const record = JSON.parse(line); had.set(record.w, record.r) }
  const words = []
  for (const [word] of readFrequency(code).slice(0, LIMIT)) {
    if (isWord(word) && !had.has(word) && !romanizeWord(word, code, net)) words.push(word)
  }
  console.log(`${code}: ${words.length} frequent words without a reading`)
  const answers = await readAll(code, words, examples)
  for (const [word, reading] of answers) had.set(word, reading)
  mkdirSync(`${root}sources/${code}`, { recursive: true })
  writeFileSync(file, [...had].map(([w, r]) => JSON.stringify({ w, p: '', l: false, s: 'a', r })).join('\n') + '\n')
  console.log(`${code}: ${answers.size} read, $${spentThisRun().toFixed(2)} this run ($${ledgerTotal().toFixed(2)} in all)`)
}

const CHOICE_SCHEMA = {
  type: 'object',
  properties: { items: { type: 'array', items: { type: 'object', properties: { word: { type: 'string' }, choice: { type: 'integer' } }, required: ['word', 'choice'], additionalProperties: false } } },
  required: ['items'],
  additionalProperties: false
}
const CHOOSE_BATCH = 80

/** Each frequent word's readings in Wiktionary, when they differ (not only by their accents or style). */
function ambiguousWords(code) {
  const rules = language(code)
  const readings = new Map()
  const text = (value) => String(value || '').split(' / ').pop().split(',')[0].trim()
  const add = (word, reading) => {
    const key = wordKey(word, rules)
    if (!key || !reading || !READING.test(text(reading))) return
    const list = readings.get(key) || []
    if (!list.includes(text(reading))) list.push(text(reading))
    readings.set(key, list)
  }
  for (const line of gunzipSync(readFileSync(`${root}data/raw/${code}.wikt.jsonl.gz`)).toString('utf8').split('\n')) {
    if (!line) continue
    const record = JSON.parse(line)
    add(record.w, rules.iranian && record.rs ? record.rs[record.rs.length - 1] : record.r)
    for (const [form, , roman] of record.f || []) add(form, roman)
  }
  const out = []
  for (const [word] of readFrequency(code).slice(0, LIMIT)) {
    const list = readings.get(wordKey(word, rules))
    if (list && new Set(list.map(plain)).size > 1 && !out.some(([other]) => other === word)) out.push([word, list])
  }
  return out
}

async function choose(code) {
  const words = ambiguousWords(code)
  console.log(`${code}: ${words.length} frequent words Wiktionary reads several ways`)
  const batches = []
  for (let at = 0; at < words.length; at += CHOOSE_BATCH) batches.push(words.slice(at, at + CHOOSE_BATCH))
  const system = `Each line is a ${NAMES[code]} word written as in everyday text (without vowel marks), then its possible readings, numbered. ` +
    'Choose the reading of the word as it is most often meant when written alone in everyday text and subtitles. Answer with its number.'
  const chosen = new Map()
  await pool(batches, CONCURRENCY, async (batch) => {
    const user = batch.map(([word, list]) => `${word}: ${list.map((reading, index) => `${index + 1}) ${reading}`).join(' ')}`).join('\n')
    try {
      const { answer } = await askJson({ model: MODEL, task: `readings-choose-${code}`, system, schema: CHOICE_SCHEMA, user, maxTokens: 4000 })
      for (const item of answer.items || []) {
        const list = batch.find(([word]) => word === item.word)?.[1]
        const reading = list?.[Number(item.choice) - 1]
        if (reading) chosen.set(item.word, reading)
      }
    } catch (err) {
      console.error(`  ${code}: a batch failed: ${err.message}`)
    }
  })
  writeFileSync(`${root}sources/${code}/readings-chosen.jsonl`, [...chosen].map(([w, r]) => JSON.stringify({ w, p: '', l: false, s: 'a', r, pri: 5 })).join('\n') + '\n')
  console.log(`${code}: ${chosen.size} chosen, $${spentThisRun().toFixed(2)} this run ($${ledgerTotal().toFixed(2)} in all)`)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2)
  if (args[0] === '--probe') for (const code of args.slice(1)) await probe(code)
  else if (args[0] === '--choose') for (const code of args.slice(1)) await choose(code)
  else for (const code of args) await fill(code)
}
