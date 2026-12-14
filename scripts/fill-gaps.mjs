// Fills a net's gaps with AI: the frequent subtitle words its sources don't know.
// 1. Each word is classified: a form of a lemma, a lemma, a name, a foreign word or an
//    error (subtitle OCR, a fragment); a form or lemma gets its lemma, part of speech
//    and grammatical tags.
// 2. A lemma the net doesn't have yet gets its inflection table.
// Names, foreign words and errors are left out. The answers go to sources/<code>/ai.jsonl
// (source "a"), which build-net.mjs reads with the other sources.
//   node scripts/fill-gaps.mjs de fr …        (LEXICON_GAP_LIMIT words per language, default 4000)
//   LEXICON_FORMLESS=1 LEXICON_FORMS_ONLY=1 node scripts/fill-gaps.mjs ary
//                                             (tables for content words a source has without forms; no reclassifying)
//   node scripts/fill-gaps.mjs --probe model de   (accuracy on words Wiktionary answers)
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { LANGUAGES, language } from '../src/languages.mjs'
import { wordKey } from '../src/keys.mjs'
import { readNet } from '../src/net.mjs'
import { askJson, ledgerTotal, pool, spentThisRun } from '../src/ai.mjs'
import { readFrequency } from './build-net.mjs'

const root = new URL('..', import.meta.url).pathname
// Claude Haiku 5.5 lemmatizes European languages as well as Gemini 3.8 Flash at a fifth
// of the price (probe: 92.5–97.5% of lemmas, tables 99% precise); Arabic and Darija need
// Gemini (Darija probe: 93% of verb cells against Haiku's 77%).
let MODEL = process.env.LEXICON_GAP_MODEL || ''
const modelFor = (rules) => MODEL || (rules.arabic ? 'google/gemini-3.8-flash' : 'anthropic/claude-haiku-5.5')
const LIMIT = Number(process.env.LEXICON_GAP_LIMIT || 4000)
const CLASSIFY_BATCH = 100
// Calls at once: OpenRouter reserves each call's most it could cost, so many large calls
// at once can exceed a small balance (402).
const CONCURRENCY = Number(process.env.LEXICON_AI_CONCURRENCY || 8)
const TABLE_BATCH = 20
const SCRIPTS = { ru: /^[\p{Script=Cyrillic}'-]+$/u, uk: /^[\p{Script=Cyrillic}'ʼ-]+$/u, el: /^[\p{Script=Greek}'-]+$/u, ar: /^[\p{Script=Arabic}]+$/u, ary: /^[\p{Script=Arabic}]+$/u }
const LATIN = /^[\p{Script=Latin}'’-]+$/u

const CLASSIFY_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          word: { type: 'string' },
          kind: { type: 'string', enum: ['form', 'lemma', 'name', 'foreign', 'error'] },
          lemma: { type: 'string' },
          pos: { type: 'string', enum: ['noun', 'verb', 'adj', 'adv', 'pron', 'det', 'article', 'num', 'prep', 'conj', 'particle', 'intj', 'contraction', 'other'] },
          tags: { type: 'string' }
        },
        required: ['word', 'kind', 'lemma', 'pos', 'tags'],
        additionalProperties: false
      }
    }
  },
  required: ['items'],
  additionalProperties: false
}
const TABLE_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          lemma: { type: 'string' },
          pos: { type: 'string' },
          forms: { type: 'array', items: { type: 'object', properties: { form: { type: 'string' }, tags: { type: 'string' } }, required: ['form', 'tags'], additionalProperties: false } }
        },
        required: ['lemma', 'pos', 'forms'],
        additionalProperties: false
      }
    }
  },
  required: ['items'],
  additionalProperties: false
}

const languageName = (rules) => (rules.dialect ? `${rules.dialect} ${rules.kelma} (Darija)` : rules.kelma === 'Arabic' ? 'Modern Standard Arabic' : rules.kelma)
const classifySystem = (rules) => `You are a lexicographer of ${languageName(rules)}. The words come from ${languageName(rules)} film and TV subtitles, lower-cased. For each word say what it is:
- "form": an inflected form of a word (a plural, a case form, a conjugated verb, a comparative…, also a clitic or contracted form). Give its lemma: the dictionary headword, written as a dictionary writes it (with its capital letter for German nouns), its part of speech, and tags naming only its grammatical role, as Wiktionary does (e.g. "dative plural", "past first-person singular", "feminine plural").
- "lemma": a word in its dictionary form. Its lemma is itself; tags empty.
- "name": a proper name (a person, a place, a brand). "foreign": a word of another language (English in subtitles, often). "error": a misspelling, an OCR or encoding error, a fragment, a sound ("hmm"). For these, lemma is "" and pos "other".
A word of the language spelled without its accents or with old spellings is still a form or lemma (its lemma correctly spelled). Never invent words. Return one item per word, in order.${rules.darija ? `
Darija: the text is Moroccan Darija written in Arabic script. A Modern Standard Arabic word used in Darija is a word of Darija (a form or lemma), never foreign. A word with attached prepositions, conjunctions or pronouns (معاه، ليها، وهيا، داكشي) is a form of its base word. Lemmas are written in Arabic script as Moroccans write them, without short-vowel marks: verbs as the 3rd person masculine singular past (شرب، مشى، بغا), nouns in the singular, adjectives in the masculine singular. Tags name the role (e.g. "present first-person singular", "past third-person plural", "plural", "with pronoun suffix 3rd person masculine").` : ''}`
const tableSystem = (rules) => `You are a lexicographer of ${languageName(rules)}. For each lemma, give its complete inflection table: every distinct written form, each with tags naming only its grammatical role, as Wiktionary does (e.g. "genitive singular", "present third-person plural", "feminine plural"). Only inflections of this same word and part of speech: never derived words (a noun from a verb, an adverb from an adjective, a diminutive) or compounds. Single words only (no auxiliary + participle phrases). A word that doesn't inflect has no forms (an empty list). ${rules.darija ? 'Write Moroccan Darija in Arabic script as Moroccans write it, without short-vowel marks. Verbs: the past (8 persons: ana, nta, nti, huwa, hiya, hna, ntuma, huma), the present with ka- (كنشرب، كتشرب، كيشرب…), the bare non-past (نشرب، تشرب، يشرب…) and the imperative; nouns their plural; adjectives their feminine and plural.' : 'Use the standard written language.'}`

const scriptOk = (code, word) => (SCRIPTS[code] || LATIN).test(word)

async function classify(code, words) {
  const rules = language(code)
  const batches = []
  for (let i = 0; i < words.length; i += CLASSIFY_BATCH) batches.push(words.slice(i, i + CLASSIFY_BATCH))
  const answers = await pool(batches, CONCURRENCY, async (batch) => {
    try {
      const { answer } = await askJson({ model: modelFor(rules), task: `classify-${code}`, system: classifySystem(rules), schema: CLASSIFY_SCHEMA, user: batch.join('\n'), maxTokens: 9000 })
      const byWord = new Map(answer.items.map((item) => [item.word, item]))
      return batch.map((word) => byWord.get(word)).filter(Boolean)
    } catch (err) {
      console.error(`${code} classify: ${err.message}`)
      return []
    }
  })
  return answers.flat()
}

async function tables(code, lemmas) {
  const rules = language(code)
  const batches = []
  for (let i = 0; i < lemmas.length; i += TABLE_BATCH) batches.push(lemmas.slice(i, i + TABLE_BATCH))
  const answers = await pool(batches, CONCURRENCY, async (batch) => {
    try {
      const { answer } = await askJson({ model: modelFor(rules), task: `tables-${code}`, system: tableSystem(rules), schema: TABLE_SCHEMA, user: batch.map(([lemma, pos]) => `${lemma} (${pos})`).join('\n'), maxTokens: 14000 })
      return answer.items
    } catch (err) {
      console.error(`${code} tables: ${err.message}`)
      return []
    }
  })
  return answers.flat()
}

// The words Wiktionary answers: a spread of frequent words found in the net (form → lemma),
// and lemmas with a full table.
async function probe(code) {
  const rules = language(code)
  const net = readNet(`${root}nets/${code}.json.gz`)
  const keyOf = (word) => wordKey(word, rules)
  const frequency = readFrequency(code).slice(500, 20000).filter(([word]) => scriptOk(code, word))
  const known = frequency.filter(([word]) => { const hits = net.lookup(word); return hits.length === 1 && hits[0].via === '' }).filter((_, index) => index % 40 === 0).slice(0, 200)
  const classified = await classify(code, known.map(([word]) => word))
  let right = 0
  const wrong = []
  for (const item of classified) {
    const expected = net.lookup(item.word)[0]?.lemma
    if (keyOf(item.lemma) === keyOf(expected) || (item.kind === 'lemma' && keyOf(item.word) === keyOf(expected))) right++
    else if (wrong.length < 8) wrong.push(`${item.word}: ${item.kind} ${item.lemma || '—'} (Wiktionary ${expected})`)
  }
  console.log(`${code} lemmas: ${right}/${known.length} = ${(100 * right / known.length).toFixed(1)}%`)
  for (const line of wrong) console.log(`  ✗ ${line}`)
  // Tables: 20 frequent lemmas with 4+ forms.
  const netJson = JSON.parse((await import('node:zlib')).gunzipSync(readFileSync(`${root}nets/${code}.json.gz`)).toString())
  const sample = netJson.lemmas.filter((lemma) => lemma[3].length >= 4 && /noun|verb|adj/.test(lemma[1])).filter((_, index) => index % 50 === 7).slice(0, 20)
  const got = await tables(code, sample.map((lemma) => [lemma[0], lemma[1].split(' ')[0]]))
  let hit = 0
  let expectedTotal = 0
  let extra = 0
  let gotTotal = 0
  sample.forEach((lemma, index) => {
    const expected = new Set(lemma[3].filter((form) => !form[2]).map(([form]) => keyOf(form)))
    const answer = new Set((got[index]?.forms || []).map(({ form }) => keyOf(form)).filter((key) => key !== keyOf(lemma[0])))
    expectedTotal += expected.size
    gotTotal += answer.size
    for (const key of answer) if (expected.has(key)) hit++; else extra++
  })
  console.log(`${code} tables: recall ${(100 * hit / expectedTotal).toFixed(1)}% of Wiktionary's forms, precision ${(100 * hit / Math.max(1, gotTotal)).toFixed(1)}% (${extra} forms Wiktionary doesn't list)`)
}

// Every cached answer for a language's words and tables (data/ai-cache), the latest
// answer for a word winning.
export function cachedAnswers(code) {
  const dir = `${root}data/ai-cache`
  const byWord = new Map()
  const written = []
  if (!existsSync(dir)) return { classified: [], written }
  for (const sub of readdirSync(dir)) {
    for (const name of readdirSync(`${dir}/${sub}`)) {
      const entry = JSON.parse(readFileSync(`${dir}/${sub}/${name}`, 'utf8'))
      if (entry.task === `classify-${code}`) for (const item of entry.answer.items || []) byWord.set(item.word, item)
      else if (entry.task === `tables-${code}`) written.push(...(entry.answer.items || []))
    }
  }
  return { classified: [...byWord.values()], written }
}

async function fill(code) {
  const rules = language(code)
  const gaps = JSON.parse(readFileSync(`${root}data/gaps/${code}.json`, 'utf8'))
  let english = null
  if (code !== 'en' && existsSync(`${root}nets/en.json.gz`) && !SCRIPTS[code]) english = readNet(`${root}nets/en.json.gz`)
  const words = gaps.notFound
    .map(([word]) => word)
    .filter((word) => word.length > 1 && scriptOk(code, word) && !(english && english.lookup(word).some((hit) => hit.via === '' && hit.count > 2000)))
    .slice(0, LIMIT)
  // LEXICON_FORMS_ONLY=1: no word is asked about again (the cached answers stand); only the tables.
  const formsOnly = process.env.LEXICON_FORMS_ONLY === '1'
  if (!formsOnly) await classify(code, words)
  // The frequent words left out above as English (john, mike, okay…): classified too, apart, so the
  // names among them are known as names (and an English word as foreign).
  const englishLooking = english && !formsOnly ? gaps.notFound.map(([word]) => word)
    .filter((word) => word.length > 1 && scriptOk(code, word) && english.lookup(word).some((hit) => hit.via === '' && hit.count > 2000))
    .slice(0, 600) : []
  if (englishLooking.length) await classify(code, englishLooking)
  // Every answer this language ever got (all runs, from the cache): a later run asks
  // about other words, and must not lose the earlier ones.
  const { classified, written: cachedTables } = cachedAnswers(code)
  const net = readNet(`${root}nets/${code}.json.gz`)
  const keyOf = (word) => wordKey(word, rules)
  const kept = classified.filter((item) => (item.kind === 'form' || item.kind === 'lemma') && item.lemma && scriptOk(code, item.lemma.replace(/\s/g, '')) && !/\s/.test(item.lemma))
  // Lemmas the net doesn't know get a table.
  const newLemmas = new Map()
  // New: a lemma the net has from no other source than AI (Wiktionary's, the Darija Open
  // Dataset's are known).
  const netJson = JSON.parse((await import('node:zlib')).gunzipSync(readFileSync(`${root}nets/${code}.json.gz`)).toString())
  const known = new Set(netJson.lemmas.filter((row) => /[wd]/.test(row[4])).map((row) => keyOf(row[0])))
  for (const item of kept) {
    if (known.has(keyOf(item.lemma))) continue
    const key = `${keyOf(item.lemma)}|${item.pos}`
    if (!newLemmas.has(key)) newLemmas.set(key, [item.lemma, item.pos])
  }
  // Also (always, from the cache; asked with LEXICON_FORMLESS=1): a content word a source has without any form
  // (the Darija Open Dataset lists many) gets its table too.
  const formless = netJson.lemmas.filter((row) => /[wd]/.test(row[4]) && !row[3].length && /^(noun|verb|adj)/.test(row[1]))
    .map((row) => [row[0], row[1].split(' ')[0]])
  const formlessAsked = process.env.LEXICON_FORMLESS === '1' ? formless : formless.filter(([lemma, pos]) => cachedTables.some((item) => keyOf(item.lemma) === keyOf(lemma) && item.pos === pos))
  const inflecting = [...newLemmas.values(), ...(process.env.LEXICON_FORMLESS === '1' ? formless : [])]
    .filter(([, pos]) => /noun|verb|adj|pron|det|article/.test(pos))
    .filter(([lemma, pos]) => !cachedTables.some((item) => keyOf(item.lemma) === keyOf(lemma) && item.pos === pos))
  const written = [...cachedTables, ...await tables(code, inflecting)]
  const tableOf = new Map(written.map((item) => [`${keyOf(item.lemma)}|${item.pos}`, item]))
  const records = []
  for (const [key, [lemma, pos]] of newLemmas) {
    const table = tableOf.get(key) || written.find((item) => keyOf(item.lemma) === keyOf(lemma))
    const forms = (table?.forms || []).filter(({ form }) => form && !/\s/.test(form.trim()) && scriptOk(code, form.trim())).map(({ form, tags }) => [form.trim(), tags.trim()])
    records.push({ w: lemma, p: pos, l: true, f: forms, s: 'a' })
  }
  // A known lemma's table: its forms (the lemma itself comes from its source).
  for (const [lemma, pos] of formlessAsked) {
    const table = tableOf.get(`${keyOf(lemma)}|${pos}`)
    const forms = (table?.forms || []).filter(({ form }) => form && !/\s/.test(form.trim()) && scriptOk(code, form.trim())).map(({ form, tags }) => [form.trim(), tags.trim()])
    if (forms.length) records.push({ w: lemma, p: pos, l: true, f: forms, s: 'a' })
  }
  for (const item of kept) {
    if (item.kind !== 'form' || keyOf(item.word) === keyOf(item.lemma)) continue
    records.push({ w: item.word, p: item.pos, l: false, o: [[item.lemma, item.tags, 'form']], s: 'a' })
  }
  mkdirSync(`${root}sources/${code}`, { recursive: true })
  writeFileSync(`${root}sources/${code}/ai.jsonl`, records.map((record) => JSON.stringify(record)).join('\n') + '\n')
  // Names (people, places, brands) seen in subtitles: no vocabulary to learn.
  const names = [...new Set(classified.filter((item) => item.kind === 'name').map((item) => item.word))].sort()
  writeFileSync(`${root}sources/${code}/names.txt`, names.join('\n') + '\n')
  const kinds = {}
  for (const item of classified) kinds[item.kind] = (kinds[item.kind] || 0) + 1
  console.log(`${code}: ${words.length} words asked: ${JSON.stringify(kinds)}; ${newLemmas.size} new lemmas (${inflecting.length} tables); $${spentThisRun().toFixed(2)} this run, $${ledgerTotal().toFixed(2)} in all`)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2)
  if (args[0] === '--probe') {
    MODEL = args[1]
    for (const code of args.slice(2)) await probe(code)
    console.log(`spent $${spentThisRun().toFixed(3)}`)
  } else {
    for (const code of args.includes('all') ? LANGUAGES.map((entry) => entry.code) : args) await fill(code)
  }
}
