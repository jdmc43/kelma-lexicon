// reports/summary.md: each net's size and coverage, from reports/<code>.json.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { LANGUAGES } from '../src/languages.mjs'

const root = new URL('..', import.meta.url).pathname
const rows = []
for (const { code } of LANGUAGES) {
  const file = `${root}reports/${code}.json`
  if (!existsSync(file)) continue
  const r = JSON.parse(readFileSync(file, 'utf8'))
  const fallback = existsSync(`${root}reports/${code}-fallback.json`) ? JSON.parse(readFileSync(`${root}reports/${code}-fallback.json`, 'utf8')) : null
  const c = r.coverage
  rows.push(`| ${r.kelma} | \`${code}\` | ${r.lemmasInNet.toLocaleString('en')} | ${r.formsInNet.toLocaleString('en')} | ${r.names || 0} | ${r.sizeKB} KB | ${c ? `${c.top10k.tokensCovered}%` : '—'} | ${c ? `${c.top10k.wordsCovered}%` : '—'} | ${r.sources} | ${fallback ? `${fallback.base} × ${fallback.confidence}` : ''} |`)
}
const text = `# Lemma nets

Coverage counts the language's 10,000 most frequent subtitle words, names left out: by the
words themselves, and by how often they're said (tokens). Sources: w Wiktionary, d the Darija
Open Dataset (MIT version), a AI (checked; see the README).

| Language | Code | Lemmas | Forms | Names | Size (gzip) | Tokens covered | Words covered | Sources | Falls back on |
|---|---|---|---|---|---|---|---|---|---|
${rows.join('\n')}
`
writeFileSync(`${root}reports/summary.md`, text)
console.log(text)
