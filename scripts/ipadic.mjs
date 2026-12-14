// Japanese readings from IPADIC (NAIST; free to use and redistribute with its notice: data/raw/ipadic/COPYING),
// MeCab's dictionary: every spelling with kanji, its inflected forms too (食べ, 食べれ), with the reading of its
// cheapest entry (the one MeCab takes most readily: 本 hon over moto, 下 shita over moto), in Hepburn (kana rules,
// @kelma/words). For a word with one kanji its cost ranks its reading above JMdict's (scripts/jmdict.mjs), which
// orders a compound's better. Read, not lemmas.
//   node scripts/ipadic.mjs   → sources/ja/ipadic.jsonl.gz
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { romanize } from '@kelma/words/romanize'

const root = new URL('..', import.meta.url).pathname
const DIR = `${root}data/raw/ipadic`
const BASE = 'https://raw.githubusercontent.com/taku910/mecab/master/mecab-ipadic'
// The word lists, without the organizations', places' and other proper nouns' (people's names are read).
export const FILES = ['Adj', 'Adnominal', 'Adverb', 'Auxil', 'Conjunction', 'Filler', 'Interjection', 'Noun.adjv', 'Noun.adverbal', 'Noun', 'Noun.demonst', 'Noun.nai', 'Noun.number', 'Noun.others', 'Noun.verbal', 'Noun.name', 'Postp-col', 'Postp', 'Prefix', 'Suffix', 'Verb']
const KANJI = /\p{Script=Han}/u
// A verb's, an adjective's or an auxiliary's inflected stem (下さ, 行っ, くださ: MeCab's pieces of a word) is no word
// of its own: only their dictionary forms, imperatives (ください, 見ろ) and the stem before ます (読み) are kept
// (Wiktionary's forms give the other inflected words whole).
const INFLECTING = new Set(['動詞', '形容詞', '助動詞'])
const wordOfItsOwn = (cells) => !INFLECTING.has(cells[4]) || cells[9] === '基本形' || cells[9] === '連用形' || cells[9].startsWith('命令')
// い: an ending MeCab's counts split off (ください: くださ い).
export const JOINED = ['い', 'ます', 'ました', 'ません', 'ませんでした', 'ましょう', 'まして', 'ませ', 'でした', 'でしょう', 'たい', 'たかった',
  'たくない', 'ない', 'なかった', 'なくて', 'ている', 'ていた', 'ています', 'ていました', 'てる', 'てた', 'られる', 'られた', 'させる', 'させた']
const toHiragana = (text) => text.replace(/[\u30a1-\u30f6]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60))

/**
 * Each spelling with kanji: Map(spelling → { reading (hiragana), cost }), its cheapest entry's. A spelling in kanji
 * alone is a noun's (分 fun) before a verb's or an adjective's stem (分 of 分かる: waka).
 */
export function cheapestReadings(lines) {
  const out = new Map()
  for (const line of lines) {
    const cells = line.split(',')
    if (cells.length < 12) continue
    const [surface, , , cost, pos] = cells
    const reading = cells[11]
    if (!KANJI.test(surface) || !reading || reading === '*' || !wordOfItsOwn(cells)) continue
    const stem = /^\p{Script=Han}+$/u.test(surface) && (pos === '動詞' || pos === '形容詞')
    const rank = [stem ? 1 : 0, Number(cost)]
    const had = out.get(surface)
    if (!had || rank[0] < had.rank[0] || (rank[0] === had.rank[0] && rank[1] < had.rank[1])) out.set(surface, { reading: toHiragana(reading), cost: Number(cost), rank })
  }
  return out
}

async function main() {
  mkdirSync(DIR, { recursive: true })
  const decoder = new TextDecoder('euc-jp')
  const lines = []
  for (const name of [...FILES.map((file) => `${file}.csv`), 'COPYING']) {
    const file = `${DIR}/${name}`
    if (!existsSync(file)) execFileSync('curl', ['-sSfL', '--retry', '3', '-o', file, `${BASE}/${name}`])
    if (name.endsWith('.csv')) for (const line of decoder.decode(readFileSync(file)).split('\n')) lines.push(line)
  }
  const records = []
  for (const [spelling, { reading, cost }] of cheapestReadings(lines)) {
    const roman = romanize(reading, 'ja')
    if (!roman) continue
    // A word with one kanji (人, 食べる, 行った): its cheapest reading above JMdict's priorities (at most ~50). A
    // compound of kanji: JMdict's, where it marks one (日本人 nihonjin; MeCab's costs favor nipponjin).
    const kanji = [...spelling].filter((char) => KANJI.test(char)).length
    records.push({ w: spelling, p: '', l: false, s: 'i', r: roman, k: reading, pri: kanji > 1 ? 1 : Math.max(100, 1000 - Math.round(cost / 20)) })
  }
  // Words in kana alone (さん, ください): the rules read them; the net splits lines by them (seg).
  const kana = new Set()
  for (const line of lines) {
    const cells = line.split(',')
    if (cells.length >= 12 && /^[\p{Script=Hiragana}\p{Script=Katakana}ー]{2,}$/u.test(cells[0]) && wordOfItsOwn(cells)) kana.add(cells[0])
  }
  for (const word of kana) records.push({ w: word, p: '', l: false, s: 'i', seg: 1 })
  // The polite, past and negative endings a verb takes (読み|ました, 分かり|ません): split by, and written joined to the
  // verb in Latin letters (yomimashita), as Hepburn writes a verb with its auxiliaries.
  for (const word of JOINED) records.push({ w: word, p: '', l: false, s: 'i', seg: 1, join: 1 })
  mkdirSync(`${root}sources/ja`, { recursive: true })
  writeFileSync(`${root}sources/ja/ipadic.jsonl.gz`, gzipSync(records.map((record) => JSON.stringify(record)).join('\n') + '\n'))
  console.log(`ja: ${lines.length} IPADIC entries, ${records.length - kana.size} spellings with kanji read, ${kana.size} words in kana`)
}

if (import.meta.url === `file://${process.argv[1]}`) await main()
