// How often a base language's lemma is right for a word of the dialect that only the
// base's net knows (Darija words found only in Modern Standard Arabic's net). A model
// judges a spread of 200 such frequent words; the share judged right, divided by the
// confidence those answers had on their own, is the dialect's fallback factor
// (reports/<code>-fallback.json, read by build-net.mjs into net.base.confidence).
//   node scripts/measure-fallback.mjs ary
import { writeFileSync } from 'node:fs'
import { language } from '../src/languages.mjs'
import { readNet } from '../src/net.mjs'
import { askJson, pool, spentThisRun } from '../src/ai.mjs'
import { readFrequency } from './build-net.mjs'

const root = new URL('..', import.meta.url).pathname
const JUDGE = process.env.LEXICON_JUDGE_MODEL || 'google/gemini-3.8-flash'
const SCHEMA = {
  type: 'object',
  properties: { items: { type: 'array', items: { type: 'object', properties: { id: { type: 'integer' }, right: { type: 'boolean' }, note: { type: 'string' } }, required: ['id', 'right', 'note'], additionalProperties: false } } },
  required: ['items'],
  additionalProperties: false
}

async function measure(code) {
  const rules = language(code)
  if (!rules.base) throw new Error(`${code} has no base language`)
  const dialect = readNet(`${root}nets/${code}.json.gz`)
  const base = readNet(`${root}nets/${rules.base}.json.gz`)
  const onlyBase = readFrequency(code).slice(0, 20000)
    .map(([word]) => word)
    .filter((word) => !dialect.lookup(word).length)
    .map((word) => [word, base.lookup(word)[0]])
    .filter(([, hit]) => hit)
  const sample = onlyBase.filter((_, index) => index % Math.max(1, Math.floor(onlyBase.length / 200)) === 0).slice(0, 200)
  const name = `${rules.dialect} ${rules.kelma}`
  const system = `You are an expert in ${name} (Darija) and Modern Standard Arabic. Each line is a word as written in ${name} text, and the lemma (dictionary word) a Modern Standard Arabic dictionary gives it, with that lemma's grammatical role. Say whether that lemma is right for the word as ${name} speakers use it: right when the word is that lemma or a form of it with the same meaning in ${name}; wrong when in ${name} the word is a different word (a false friend, another verb's form, a word of Darija's own that only looks like it). Give a short note.`
  const batches = []
  for (let i = 0; i < sample.length; i += 50) batches.push(sample.slice(i, i + 50).map(([word, hit], j) => ({ id: i + j, word, hit })))
  const answers = (await pool(batches, 4, async (batch) => (await askJson({
    model: JUDGE, task: `fallback-${code}`, system, schema: SCHEMA,
    user: batch.map(({ id, word, hit }) => `${id}. ${word} → ${hit.lemma} (${hit.pos}${hit.tags.length ? `; ${hit.tags[0]}` : ''})`).join('\n')
  })).answer.items)).flat()
  const judged = new Map(answers.map((item) => [item.id, item]))
  let right = 0
  let sure = 0
  const wrong = []
  sample.forEach(([word, hit], id) => {
    sure += hit.confidence
    if (judged.get(id)?.right) right++
    else if (wrong.length < 12) wrong.push(`${word} → ${hit.lemma}: ${judged.get(id)?.note || 'no answer'}`)
  })
  const rate = right / sample.length
  const confidence = Math.min(1, +(rate / (sure / sample.length)).toFixed(2))
  const report = { language: code, base: rules.base, judge: JUDGE, frequentWordsOnlyInBase: onlyBase.length, sample: sample.length, judgedRight: +(100 * rate).toFixed(1), confidence, wrong }
  writeFileSync(`${root}reports/${code}-fallback.json`, JSON.stringify(report, null, 2) + '\n')
  console.log(`${code} → ${rules.base}: ${onlyBase.length} frequent words only the base knows; ${report.judgedRight}% of ${sample.length} judged right → fallback factor ${confidence} ($${spentThisRun().toFixed(3)})`)
  for (const line of wrong) console.log(`  ✗ ${line}`)
}

for (const code of process.argv.slice(2)) await measure(code)
