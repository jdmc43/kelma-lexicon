// Compares a net with Michal Měchura's lemmatization lists (ODbL; what Kelma's server
// uses today for six languages), on the language's 20,000 most frequent subtitle words:
// how many each knows, and whether they give a word the same lemma. Nothing of the lists
// goes into the nets (the licences don't mix); this only measures.
//   MECHURA_DIR=<folder with lemmatization-<code>.txt.gz> node scripts/compare-mechura.mjs de es fr it pt en
// (the lists: https://github.com/michmech/lemmatization-lists)
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { language } from '../src/languages.mjs'
import { wordKey } from '../src/keys.mjs'
import { readNet } from '../src/net.mjs'
import { readFrequency } from './build-net.mjs'

const root = new URL('..', import.meta.url).pathname
const DIR = process.env.MECHURA_DIR || new URL('../data/mechura', import.meta.url).pathname

function mechura(code) {
  const file = `${DIR}/lemmatization-${code}.txt.gz`
  if (!existsSync(file)) return null
  const forms = new Map()
  const lemmas = new Set()
  const keyOf = (word) => wordKey(word)
  for (const line of gunzipSync(readFileSync(file)).toString('utf8').split('\n')) {
    const [lemma, form] = line.replace(/^\uFEFF/, '').split('\t')
    if (!lemma || !form) continue
    const l = keyOf(lemma)
    const f = keyOf(form)
    lemmas.add(l)
    if (!forms.has(f)) forms.set(f, new Set())
    forms.get(f).add(l)
  }
  return { lemmasOf: (word) => { const key = keyOf(word); const out = new Set(forms.get(key) || []); if (lemmas.has(key)) out.add(key); return out } }
}

const results = {}
for (const code of process.argv.slice(2)) {
  const lists = mechura(code)
  if (!lists) { console.log(`${code}: no Měchura list`); continue }
  const rules = language(code)
  const net = readNet(`${root}nets/${code}.json.gz`)
  const words = readFrequency(code).slice(0, 20000).map(([word]) => word).filter((word) => /^\p{L}+$/u.test(word))
  let both = 0; let onlyNet = 0; let onlyMechura = 0; let neither = 0; let agreeAny = 0; let agreeTop = 0
  const disagree = []
  for (const word of words) {
    const hits = net.lookup(word)
    const theirs = lists.lemmasOf(word)
    if (hits.length && theirs.size) {
      both++
      const ours = hits.map((hit) => wordKey(hit.lemma, rules))
      if (ours.some((lemma) => theirs.has(lemma))) agreeAny++
      else if (disagree.length < 15) disagree.push(`${word}: ${hits.slice(0, 2).map((hit) => hit.lemma).join('/')} vs ${[...theirs].slice(0, 2).join('/')}`)
      if (theirs.has(ours[0])) agreeTop++
    } else if (hits.length) onlyNet++
    else if (theirs.size) onlyMechura++
    else neither++
  }
  const pct = (n, d) => +(100 * n / Math.max(1, d)).toFixed(1)
  results[code] = { words: words.length, netKnows: pct(both + onlyNet, words.length), mechuraKnows: pct(both + onlyMechura, words.length), onlyNet, onlyMechura, agreeAnyLemma: pct(agreeAny, both), agreeTopLemma: pct(agreeTop, both), disagree }
  console.log(`${code}: net knows ${results[code].netKnows}% of the top 20k, Měchura ${results[code].mechuraKnows}%; where both know a word, a shared lemma ${results[code].agreeAnyLemma}% (the net's first ${results[code].agreeTopLemma}%)`)
  for (const line of disagree.slice(0, 8)) console.log(`   ${line}`)
}
writeFileSync(`${root}reports/mechura-comparison.json`, JSON.stringify(results, null, 2) + '\n')
