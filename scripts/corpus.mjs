// A word list from FineWeb-2's web text (ODC-By 1.0), for a language whose subtitles have no usable list (Urdu,
// Thai, Cantonese). Words are split as the language writes them: by spaces; or (unspaced scripts) by its own
// dictionary where the net is built from one (Cantonese: CC-Canto's 我哋, 邊度, which ICU's Chinese dictionary splits),
// else by ICU's segmenter. Each word counts once per document, and one website at most MAX_PER_SITE documents.
//   node scripts/corpus.mjs ur th yue   → data/raw/<code>.freq.txt, data/corpus/<code>.json
//   LEXICON_CORPUS_GROUPS=40: the first 40 row groups (1,000 documents each; default 60)
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createSegmenter } from '@kelma/words'
import { asyncBufferFromUrl, parquetMetadataAsync, parquetReadObjects } from 'hyparquet'
import { compressors } from 'hyparquet-compressors'
import { language } from '../src/languages.mjs'
import { wordKey } from '../src/keys.mjs'
import { pool } from '../src/ai.mjs'

const root = new URL('..', import.meta.url).pathname
const MAX_PER_SITE = 300
// ICU's segmenter locale for an unspaced language.
const SEGMENTER_LOCALE = { th: 'th', yue: 'zh-Hant', zh: 'zh', ja: 'ja' }

export const corpusUrl = (subset) => `https://huggingface.co/datasets/HuggingFaceFW/fineweb-2/resolve/main/data/${subset}/train/000_00000.parquet`

// A dictionary-built language's words, each as likely as the others (the split with the fewest words).
const dictionaries = new Map()
function dictionarySegmenter(code) {
  if (dictionaries.has(code)) return dictionaries.get(code)
  const rules = language(code)
  const dir = `${root}sources/${code}`
  const words = []
  for (const name of existsSync(dir) ? readdirSync(dir) : []) {
    if (!/\.jsonl\.gz$/.test(name)) continue
    for (const line of gunzipSync(readFileSync(`${dir}/${name}`)).toString('utf8').split('\n')) {
      if (!line) continue
      const record = JSON.parse(line)
      words.push([wordKey(record.w, rules), 1])
      for (const [form] of record.f || []) words.push([wordKey(form, rules), 1])
    }
  }
  const segment = words.length ? createSegmenter(words, (word) => wordKey(word, rules)) : null
  dictionaries.set(code, segment)
  return segment
}

/** A document's words (keys), as the language splits them. */
export function wordsOf(text, code) {
  const rules = language(code)
  const out = []
  const own = rules.dictionary && rules.unspaced ? dictionarySegmenter(code) : null
  if (own) {
    for (const part of own(String(text || ''))) if (part.word) out.push(part.text)
  } else if (rules.unspaced) {
    const segmenter = new Intl.Segmenter(SEGMENTER_LOCALE[code] || code, { granularity: 'word' })
    for (const part of segmenter.segment(String(text || ''))) if (part.isWordLike) out.push(part.segment)
  } else {
    out.push(...(String(text || '').match(/[\p{L}\p{M}\u200c]+/gu) || []))
  }
  return out.map((word) => wordKey(word, rules)).filter((word) => /\p{L}/u.test(word) && !/[A-Za-z]/.test(word))
}

async function count(code) {
  const { corpus } = language(code)
  if (!corpus) throw new Error(`${code}: no FineWeb-2 subset (languages.mjs corpus)`)
  const file = await asyncBufferFromUrl({ url: corpusUrl(corpus) })
  const metadata = await parquetMetadataAsync(file)
  const groups = metadata.row_groups.map((group, index) => index).slice(0, Number(process.env.LEXICON_CORPUS_GROUPS || 60))
  let rowStart = 0
  const starts = metadata.row_groups.map((group) => { const start = rowStart; rowStart += Number(group.num_rows); return start })
  const counts = new Map()
  const sites = new Map()
  let docs = 0
  let kept = 0
  let tokens = 0
  await pool(groups, 6, async (index) => {
    let rows
    for (let attempt = 1; ; attempt++) {
      try {
        rows = await parquetReadObjects({ file, metadata, columns: ['text', 'url'], rowStart: starts[index], rowEnd: starts[index] + Number(metadata.row_groups[index].num_rows), compressors })
        break
      } catch (err) {
        if (attempt >= 6) throw err
        await new Promise((resolve) => setTimeout(resolve, 2000 * attempt))
      }
    }
    for (const row of rows) {
      docs++
      const site = String(row.url || '').replace(/^https?:\/\/(www\.)?/, '').split('/')[0]
      const seen = sites.get(site) || 0
      if (seen >= MAX_PER_SITE) continue
      sites.set(site, seen + 1)
      kept++
      const words = wordsOf(row.text, code)
      tokens += words.length
      for (const word of new Set(words)) counts.set(word, (counts.get(word) || 0) + 1)
    }
    if (index % 20 === 0) process.stderr.write(`  ${code}: ${index}/${groups.length} groups, ${docs} docs\n`)
  })
  const sorted = [...counts].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1])
  writeFileSync(`${root}data/raw/${code}.freq.txt`, sorted.map(([word, n]) => `${word}\t${n}`).join('\n') + '\n')
  mkdirSync(`${root}data/corpus`, { recursive: true })
  writeFileSync(`${root}data/corpus/${code}.json`, JSON.stringify({ subset: corpus, docs, kept, tokens, words: sorted.length }, null, 2) + '\n')
  console.log(`${code}: ${docs} documents (${kept} kept), ${tokens} words, ${sorted.length} seen in 3+ documents`)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const code of process.argv.slice(2)) await count(code)
}
