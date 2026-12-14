// Vowelled headwords for Arabic-script lemmas their sources write without marks (the
// Darija Open Dataset, AI-added lemmas, Wiktionary's Darija entries without one), so a
// net can tell شرب "drink" (شْرَب) from شرّب "make drink" and link annotated text to the
// right word. A model adds the marks only: an answer with other letters is dropped.
//   node scripts/vowel-lemmas.mjs ary ar   → sources/<code>/vowels.json ("key|pos" → headword)
import { createReadStream, existsSync, readdirSync, writeFileSync } from 'node:fs'
import { createGunzip } from 'node:zlib'
import readline from 'node:readline'
import { language } from '../src/languages.mjs'
import { wordKey } from '../src/keys.mjs'
import { hasMarks, spelling } from '../src/arabic-spelling.mjs'
import { askJson, ledgerTotal, pool, spentThisRun } from '../src/ai.mjs'

const root = new URL('..', import.meta.url).pathname
const MODEL = process.env.LEXICON_VOWEL_MODEL || 'google/gemini-3.8-flash'
const BATCH = 80
const SCHEMA = {
  type: 'object',
  properties: { items: { type: 'array', items: { type: 'object', properties: { id: { type: 'integer' }, vowelled: { type: 'string' } }, required: ['id', 'vowelled'], additionalProperties: false } } },
  required: ['items'],
  additionalProperties: false
}

async function* records(file) {
  const input = file.endsWith('.gz') ? createReadStream(file).pipe(createGunzip()) : createReadStream(file)
  for await (const line of readline.createInterface({ input })) if (line.trim()) yield JSON.parse(line)
}

async function vowel(code) {
  const rules = language(code)
  const keyOf = (word) => wordKey(word, rules)
  const files = [`${root}data/raw/${code}.wikt.jsonl.gz`]
  const dir = `${root}sources/${code}`
  if (existsSync(dir)) for (const name of readdirSync(dir)) if (/\.jsonl$/.test(name)) files.push(`${dir}/${name}`)
  const wanted = new Map()
  for (const file of files) {
    for await (const record of records(file)) {
      if (!record.l) continue
      const marked = hasMarks(record.w) || (record.f || []).some(([form, tags]) => tags.split(' ').includes('canonical') && hasMarks(form) && keyOf(form) === keyOf(record.w))
      if (marked) continue
      const id = `${keyOf(record.w)}|${record.p}`
      if (!wanted.has(id)) wanted.set(id, { word: record.w, pos: record.p, gloss: record.g || '', forms: (record.f || []).filter(([form]) => /[\u0600-\u06FF]/u.test(form)).slice(0, 3).map(([form]) => form) })
    }
  }
  const items = [...wanted.entries()].map(([id, item], index) => ({ index, id, ...item }))
  const name = rules.dialect ? `${rules.dialect} Arabic (Darija), as Moroccans pronounce it` : 'Modern Standard Arabic'
  const system = `Add the short vowels, shadda and sukun to each Arabic word: its full vocalization in ${name}. The word is a dictionary headword (a verb's 3rd person masculine singular past, a noun's singular, an adjective's masculine singular), given with its part of speech, English meaning and a few of its forms to tell which word it is. Keep exactly the same letters, in the same order: do not add, remove or change any letter (not even a hamza's seat); only add marks. Return one item per word, with its id.`
  const batches = []
  for (let i = 0; i < items.length; i += BATCH) batches.push(items.slice(i, i + BATCH))
  const answers = await pool(batches, Number(process.env.LEXICON_AI_CONCURRENCY || 4), async (batch) => {
    try {
      const { answer } = await askJson({
        model: MODEL, task: `vowels-${code}`, system, schema: SCHEMA, maxTokens: 9000,
        user: batch.map((item) => `${item.index}. ${item.word} [${item.pos}]${item.gloss ? ` "${item.gloss}"` : ''}${item.forms.length ? ` (${item.forms.join('، ')})` : ''}`).join('\n')
      })
      return answer.items
    } catch (err) {
      console.error(`${code} vowels: ${err.message}`)
      return []
    }
  })
  const out = {}
  let changed = 0
  for (const answer of answers.flat()) {
    const item = items[answer.id]
    if (!item) continue
    const vowelled = spelling(answer.vowelled)
    if (keyOf(vowelled) !== keyOf(item.word) || !hasMarks(vowelled)) { changed++; continue }
    out[item.id] = vowelled
  }
  writeFileSync(`${dir}/vowels.json`, JSON.stringify(out, null, 0) + '\n')
  console.log(`${code}: ${Object.keys(out).length}/${items.length} headwords vowelled (${changed} answers with other letters dropped); $${spentThisRun().toFixed(2)} this run, $${ledgerTotal().toFixed(2)} in all`)
}

for (const code of process.argv.slice(2)) await vowel(code)
