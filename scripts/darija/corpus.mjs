// A Darija word list from FineWeb-2's "ary_Arab" web text (ODC-By 1.0). Most of that
// text is Moroccan news in Modern Standard Arabic, so a document counts only when it
// is written in Darija: three or more different Darija words (ديال, كاين, هاد, باش…)
// and more of them than MSA's (الذي, هذا, سوف, لقد…). Each word counts once per
// document, and one website at most MAX_PER_SITE documents.
//   node scripts/darija/corpus.mjs   → data/raw/ary.freq.txt, data/darija/corpus-stats.json
import { writeFileSync, mkdirSync } from 'node:fs'
import { asyncBufferFromUrl, parquetMetadataAsync, parquetReadObjects } from 'hyparquet'
import { compressors } from 'hyparquet-compressors'
import { arabicKey } from '../../src/keys.mjs'
import { pool } from '../../src/ai.mjs'

const root = new URL('../..', import.meta.url).pathname
const URL_ = 'https://huggingface.co/datasets/HuggingFaceFW/fineweb-2/resolve/main/data/ary_Arab/train/000_00000.parquet'
const MAX_PER_SITE = 3000
const k = (words) => new Set(words.split(' ').map(arabicKey))
export const DARIJA = k('ديال ديالي ديالك ديالو ديالها ديالنا ديالهم ديالكم كاين كاينة كاينين كاينا هاد هادي هادا هادو هادشي باش واش دابا بزاف غادي غادية غاديين ماشي شنو شنا شحال علاش فين كيفاش بغيت بغا بغينا راه راني راك راها راهم مزيان مزيانة خويا واخا صافي عافاك زعما والو ديما دغيا شوية ملي فاش كاع بحال تما هنايا بلاصة كيقول كتقول كنقول كيدير كتدير كندير نتا نتي نتوما حنا هوما ليا معايا معاك بغيتي كنت شي')
export const MSA = k('الذي التي الذين اللذين هذا هذه ذلك تلك هؤلاء لم لن سوف قد ليس ليست أيضا حيث كما لقد إلى هناك يجب ماذا لماذا كيف الآن التى عندما بين')
// Darija's letters beyond Arabic's: ڭ گ ڤ پ چ.
const WORD = /[\u0621-\u064A\u0671-\u06D3\u06AD\u06AF\u06A4\u067E\u0686\u064B-\u065F\u0670]+/gu

export function darijaScore(words) {
  let darija = 0
  let msa = 0
  const distinct = new Set()
  for (const word of words) {
    if (DARIJA.has(word)) { darija++; distinct.add(word) } else if (MSA.has(word)) msa++
  }
  return { darija, msa, distinct: distinct.size, isDarija: distinct.size >= 3 && darija > msa }
}

async function main() {
  const file = await asyncBufferFromUrl({ url: URL_ })
  const metadata = await parquetMetadataAsync(file)
  // LEXICON_CORPUS_GROUPS: only the first row groups (1,000 documents each).
  const groups = metadata.row_groups.map((group, index) => index).slice(0, Number(process.env.LEXICON_CORPUS_GROUPS || Infinity))
  const counts = new Map()
  const sites = new Map()
  let docs = 0
  let kept = 0
  let tokens = 0
  const samples = { kept: [], rejected: [] }
  let rowStart = 0
  const starts = metadata.row_groups.map((group) => { const start = rowStart; rowStart += Number(group.num_rows); return start })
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
      const words = (String(row.text || '').match(WORD) || []).map(arabicKey).filter((word) => word.length > 1)
      const score = darijaScore(words)
      const site = String(row.url || '').replace(/^https?:\/\/(www\.)?/, '').split('/')[0]
      if (!score.isDarija) {
        if (samples.rejected.length < 8 && score.distinct >= 2) samples.rejected.push(`[${site}] ${String(row.text).replace(/\s+/g, ' ').slice(0, 140)}`)
        continue
      }
      const seen = sites.get(site) || 0
      if (seen >= MAX_PER_SITE) continue
      sites.set(site, seen + 1)
      kept++
      tokens += words.length
      if (samples.kept.length < 12 && kept % 500 === 0) samples.kept.push(`[${site}] ${String(row.text).replace(/\s+/g, ' ').slice(0, 140)}`)
      for (const word of new Set(words)) counts.set(word, (counts.get(word) || 0) + 1)
    }
    if (index % 50 === 0) process.stderr.write(`  ${index}/${groups.length} groups, ${docs} docs, ${kept} Darija\n`)
  })
  const save = () => {
    const sorted = [...counts].filter(([, count]) => count >= 3).sort((a, b) => b[1] - a[1])
    writeFileSync(`${root}data/raw/ary.freq.txt`, sorted.map(([word, count]) => `${word}\t${count}`).join('\n') + '\n')
    return sorted
  }
  const sorted = save()
  mkdirSync(`${root}data/darija`, { recursive: true })
  const topSites = [...sites].sort((a, b) => b[1] - a[1]).slice(0, 25)
  writeFileSync(`${root}data/darija/corpus-stats.json`, JSON.stringify({ docs, kept, tokens, words: sorted.length, topSites, samples }, null, 2))
  console.log(`${docs} documents, ${kept} in Darija (${tokens} words), ${sorted.length} words seen in 3+ documents`)
}

if (import.meta.url === `file://${process.argv[1]}`) await main()
