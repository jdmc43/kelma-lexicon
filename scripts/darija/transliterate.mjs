// The Darija Open Dataset's words in Arabic script, as Moroccans write Darija in
// subtitles and social media (AI, row by row, keeping each word's form). The Latin
// spellings stay as forms of the word ("latin"), so text in either script finds it;
// the present without ka- (يشرب) comes from the present with it (كيشرب).
//   node scripts/darija/transliterate.mjs   → sources/ary/doda.jsonl
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { askJson, ledgerTotal, pool, spentThisRun } from '../../src/ai.mjs'

const root = new URL('../..', import.meta.url).pathname
const MODEL = process.env.LEXICON_DARIJA_MODEL || 'google/gemini-3.8-flash'
const BATCH = 30

const SYSTEM = `You transliterate Moroccan Arabic (Darija) words from Latin script ("Arabizi") into Arabic script, as Moroccans write Darija in subtitles, comments and messages: no short-vowel marks, no shadda.
Arabizi digits: 3 = ع, 7 = ح, 9 = ق, 2 = ء, 5 or kh = خ, 8 or gh = غ; ch = ش; S, T, D are the emphatic ص ط ض.
Each item is one word (lemma) with its forms (its conjugation, plural, feminine, other spellings), and its English meaning for context. Transliterate every word in the order given, keeping exactly its form: do not correct or standardize it, do not drop or merge words. Verbs' present forms keep their ka-/ta- prefix (kanakl → كناكل, kaychrb → كيشرب). A definite form keeps its article (rrajl → الراجل).
Also give the item's part of speech: noun, adj, verb, adv, pron, prep or other.`

const SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: { id: { type: 'integer' }, pos: { type: 'string', enum: ['noun', 'adj', 'verb', 'adv', 'pron', 'prep', 'other'] }, arabic: { type: 'array', items: { type: 'string' } } },
        required: ['id', 'pos', 'arabic'],
        additionalProperties: false
      }
    }
  },
  required: ['items'],
  additionalProperties: false
}

const ARABIC = /^[\u0600-\u06FF]+$/u
// The present without ka-/ta-: ك or كا, ت or تا, before the person's prefix ن ت ي.
export function barePresent(word) {
  const match = /^(?:كا|ك|تا)([نتي].{2,})$/u.exec(word)
  return match ? match[1] : ''
}

async function main() {
  const latin = readFileSync(`${root}data/darija/doda-latin.jsonl`, 'utf8').split('\n').filter(Boolean).map(JSON.parse)
  const items = latin.map((entry, id) => ({ id, entry, words: [entry.w, ...new Set(entry.f.map(([form]) => form))] }))
  const batches = []
  for (let i = 0; i < items.length; i += BATCH) batches.push(items.slice(i, i + BATCH))
  let failed = 0
  const answers = await pool(batches, 16, async (batch, index) => {
    const user = batch.map((item) => `${item.id}. [${item.entry.p}] ${item.entry.g ? `"${item.entry.g}" ` : ''}${item.words.join(' | ')}`).join('\n')
    try {
      const { answer } = await askJson({ model: MODEL, task: 'darija-transliterate', system: SYSTEM, schema: SCHEMA, user })
      if (index % 10 === 0) process.stderr.write(`  batch ${index + 1}/${batches.length}, $${spentThisRun().toFixed(3)}\n`)
      return answer.items
    } catch (err) {
      failed++
      console.error(`batch ${index}: ${err.message}`)
      return []
    }
  })
  const byId = new Map(answers.flat().map((item) => [item.id, item]))
  const out = []
  let misaligned = 0
  let notArabic = 0
  for (const item of items) {
    const answer = byId.get(item.id)
    if (!answer || answer.arabic.length !== item.words.length) {
      misaligned++
      continue
    }
    const arabicOf = new Map(item.words.map((word, index) => [word, String(answer.arabic[index] || '').trim()]))
    const lemma = arabicOf.get(item.entry.w)
    if (!ARABIC.test(lemma)) {
      notArabic++
      continue
    }
    const pos = item.entry.p === 'noun' && answer.pos === 'adj' ? 'adj' : item.entry.p
    const forms = [[item.entry.w, 'latin']]
    for (const [form, tags] of item.entry.f) {
      forms.push([form, `${tags} latin`.trim()])
      const arabic = arabicOf.get(form)
      if (!ARABIC.test(arabic || '')) continue
      forms.push([arabic, tags])
      if (tags.startsWith('present ')) {
        const bare = barePresent(arabic)
        if (bare) forms.push([bare, tags.replace(/^present /, 'non-past ')])
      }
    }
    out.push({ w: lemma, p: pos, l: true, f: forms, ...(item.entry.g ? { g: item.entry.g } : {}), s: 'ad' })
  }
  mkdirSync(`${root}sources/ary`, { recursive: true })
  writeFileSync(`${root}sources/ary/doda.jsonl`, out.map((entry) => JSON.stringify(entry)).join('\n') + '\n')
  console.log(`${out.length}/${items.length} words in Arabic script (${misaligned} misaligned, ${notArabic} not Arabic, ${failed} batches failed); spent $${spentThisRun().toFixed(3)} (all runs $${ledgerTotal().toFixed(3)})`)
}

if (import.meta.url === `file://${process.argv[1]}`) await main()
