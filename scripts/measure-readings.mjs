// How much of a language's frequent words the romanization reads (@kelma/words reading.mjs: the net's readings and
// the rules): by the words, and by how often they're said (their counts), on the frequency list's top 1k, 10k, 50k.
//   node scripts/measure-readings.mjs zh yue ja he fa ur th   → reports/readings.json
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { romanizeWord } from '@kelma/words'
import { readNet } from '../src/net.mjs'
import { readFrequency } from './build-net.mjs'

const root = new URL('..', import.meta.url).pathname
const isWord = (word) => /\p{L}/u.test(word) && !/[\p{Script=Latin}\d]/u.test(word)

export function measure(code, net, frequency) {
  const out = {}
  for (const limit of [1000, 10000, 50000]) {
    let words = 0, read = 0, tokens = 0, readTokens = 0
    for (const [word, count] of frequency.slice(0, limit)) {
      if (!isWord(word)) continue
      words++
      tokens += count
      if (romanizeWord(word, code, net)) { read++; readTokens += count }
    }
    out[`top${limit / 1000}k`] = { words: +(100 * read / Math.max(1, words)).toFixed(1), tokens: +(100 * readTokens / Math.max(1, tokens)).toFixed(1) }
  }
  return out
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = `${root}reports/readings.json`
  const report = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
  for (const code of process.argv.slice(2)) {
    report[code] = measure(code, readNet(`${root}nets/${code}.json.gz`), readFrequency(code))
    console.log(code, JSON.stringify(report[code]))
  }
  writeFileSync(file, JSON.stringify(report, null, 2) + '\n')
}
