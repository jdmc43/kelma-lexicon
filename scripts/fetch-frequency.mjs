// FrequencyWords (Hermit Dave, MIT; counts from the OpenSubtitles 2018 corpus): the
// 50,000 most frequent words of each language's subtitles, "word count" per line.
// Two lists for one language (Portuguese and Brazilian Portuguese) are added together.
//   node scripts/fetch-frequency.mjs de fr …   (or: all)
import { writeFileSync } from 'node:fs'
import { LANGUAGES, language } from '../src/languages.mjs'

const BASE = 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content'

async function fetchLanguage(code) {
  const { frequency } = language(code)
  if (!frequency.length) return console.log(`${code}: no subtitle list (built from other text)`)
  const counts = new Map()
  for (const entry of frequency) {
    // A list from another year: "2016/ja".
    const [year, list] = entry.includes('/') ? entry.split('/') : ['2018', entry]
    const response = await fetch(`${BASE}/${year}/${list}/${list}_50k.txt`)
    if (!response.ok) throw new Error(`${code}: ${list}_50k.txt answered ${response.status}`)
    for (const line of (await response.text()).split('\n')) {
      const at = line.lastIndexOf(' ')
      if (at < 1) continue
      const word = line.slice(0, at).trim()
      const count = Number(line.slice(at + 1))
      if (word && Number.isFinite(count)) counts.set(word, (counts.get(word) || 0) + count)
    }
  }
  const sorted = [...counts].sort((a, b) => b[1] - a[1])
  writeFileSync(new URL(`../data/raw/${code}.freq.txt`, import.meta.url), sorted.map(([word, count]) => `${word}\t${count}`).join('\n') + '\n')
  console.log(`${code}: ${sorted.length} words`)
}

const codes = process.argv.slice(2)
for (const code of codes.includes('all') ? LANGUAGES.map((entry) => entry.code) : codes) await fetchLanguage(code)
