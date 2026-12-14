// Chinese and Cantonese from their open dictionaries, in the compact format of fetch-wiktionary.mjs:
//   zh   CC-CEDICT (CC BY-SA 4.0): simplified headwords, the traditional spelling as a form, Hanyu Pinyin with
//        tone marks, joined by word (nǐhǎo, Xī'ān)
//   yue  CC-Canto and CC-CEDICT's Cantonese readings (Pleco, CC BY-SA 3.0): traditional headwords, the simplified
//        spelling as a form, Jyutping by syllable (nei5 hou2), glosses from CC-Canto, else CC-CEDICT
// A word with several readings keeps its likeliest: a character its customary reading (the Unicode Han Database's
// kMandarin, kCantonese: 行 xíng, 會 wui6), a longer word the reading most of the language's frequent words with it
// inside use, else its dictionary's first (CC-Canto's own entries before the readings list's). Names (CC-CEDICT's
// capitalized readings) and variant spellings are read (the roman table) but not lemmas.
//   node scripts/chinese.mjs   → sources/zh/cedict.jsonl.gz, sources/yue/cccanto.jsonl.gz
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { readFrequency } from './build-net.mjs'

const root = new URL('..', import.meta.url).pathname
const RAW = `${root}data/raw`
export const CEDICT_URL = 'https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz'
export const CANTO_URL = 'https://cantonese.org/cccanto-170202.zip'
export const CANTO_READINGS_URL = 'https://cantonese.org/cccedict-canto-readings-150923.zip'
export const UNIHAN_URL = 'https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip'

// ---------------------------------------------------------------- pinyin

const TONE_MARKS = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' }

/** A numbered syllable with its tone mark: hao3 hǎo, lü4 lǜ, xue2 xué, r5 r. */
export function markSyllable(syllable) {
  const match = /^([a-zü:]+?)([1-5])?$/i.exec(syllable.replace(/u:|v/g, 'ü').replace(/U:|V/g, 'Ü'))
  if (!match) return syllable
  const [, letters, tone] = match
  if (!tone || tone === '5') return letters
  const lower = letters.toLowerCase()
  // a or e takes the mark; in ou the o; else the last vowel.
  let at = lower.search(/[ae]/)
  if (at < 0) at = lower.indexOf('ou')
  if (at < 0) {
    const vowels = [...lower.matchAll(/[iouü]/g)]
    at = vowels.length ? vowels[vowels.length - 1].index : -1
  }
  if (at < 0) return letters
  const marked = TONE_MARKS[lower[at]][Number(tone) - 1]
  const out = letters.slice(0, at) + (letters[at] === letters[at].toUpperCase() ? marked.toUpperCase() : marked) + letters.slice(at + 1)
  return out
}

/** CC-CEDICT's numbered pinyin as a word's (ni3 hao3 nǐhǎo; Xi1 an1 Xī'ān: an apostrophe before a, e, o). */
export function pinyinWord(numbered) {
  const syllables = String(numbered || '').trim().split(/\s+/).filter(Boolean)
  let out = ''
  for (const syllable of syllables) {
    const marked = /^[a-zü:]+[1-5]?$/i.test(syllable) ? markSyllable(syllable) : syllable === ',' || syllable === '·' ? ' ' : syllable
    if (out && /^[aeoāáǎàēéěèōóǒò]/i.test(marked) && /\p{L}$/u.test(out)) out += "'"
    out += marked
  }
  return out.trim()
}

// ---------------------------------------------------------------- dictionaries

function download(url, file) {
  if (existsSync(file)) return
  execFileSync('curl', ['-sSfL', '--retry', '3', '-o', file, url])
}

function unzipped(zipFile, name) {
  return execFileSync('unzip', ['-p', zipFile, name], { maxBuffer: 1 << 30 }).toString('utf8')
}

/** CC-CEDICT style lines: { trad, simp, pinyin, jyutping, glosses }. */
export function parseLines(text) {
  const out = []
  for (const line of text.split('\n')) {
    if (!line || line.startsWith('#')) continue
    // CC-Canto's lines may end with a comment (# adapted from cc-cedict).
    const match = /^(\S+) (\S+) \[([^\]]*)\](?: \{([^}]*)\})?(?: \/(.*)\/)?\s*(?:#.*)?$/u.exec(line)
    if (!match) continue
    const [, trad, simp, pinyin, jyutping = '', glosses = ''] = match
    out.push({ trad, simp, pinyin: pinyin.trim(), jyutping: jyutping.trim(), glosses: glosses ? glosses.split('/').filter(Boolean) : [] })
  }
  return out
}

/** Unihan's customary readings: Map(char → { mandarin: [..], cantonese: [..] }). */
export function parseUnihan(text) {
  const out = new Map()
  for (const line of text.split('\n')) {
    const match = /^U\+([0-9A-F]+)\tk(Mandarin|Cantonese)\t(.+)$/.exec(line)
    if (!match) continue
    const char = String.fromCodePoint(parseInt(match[1], 16))
    const entry = out.get(char) || { mandarin: [], cantonese: [] }
    entry[match[2].toLowerCase()] = match[3].trim().split(/\s+/)
    out.set(char, entry)
  }
  return out
}

const HAN = /^[\p{Script=Han}〇]+$/u
// A name or a variant spelling: read, not a lemma.
const isName = (pinyin) => /^[A-Z]/.test(pinyin)
const isVariant = (glosses) => glosses.length > 0 && glosses.every((gloss) => /^(old |archaic |Japanese |erroneous |non-standard |ancient |unofficial |Taiwan )?variant of |^used in |^see [^\s]+\[|^surname /i.test(gloss))
const firstGloss = (glosses) => (glosses.find((gloss) => !/^(CL:|\(bound form\)$)/.test(gloss)) || glosses[0] || '').replace(/\s+/g, ' ').slice(0, 120)

/**
 * A word's likeliest reading among its entries': a character's customary one (Unihan); else the one the frequent
 * words with this word inside read it with (weighted by their counts, at least twice the next's); else the first.
 */
function chooseReading(word, entries, { readingOf, frequentWithin, customary }) {
  if (entries.length === 1) return entries[0]
  const plain = entries.filter((entry) => !entry.name && !isName(entry.pinyin) && !isVariant(entry.glosses))
  const pool = plain.length ? plain : entries
  if (pool.length === 1) return pool[0]
  const usual = customary(word)
  const byCustom = usual && pool.find((entry) => readingOf(entry) === usual)
  if (byCustom) return byCustom
  const score = new Map(pool.map((entry) => [entry, 0]))
  for (const [, count, reading] of frequentWithin(word)) {
    for (const entry of pool) if (reading === readingOf(entry)) score.set(entry, score.get(entry) + count)
  }
  const best = [...score].sort((a, b) => b[1] - a[1])
  if (best[0][1] > 0 && best[0][1] >= 2 * (best[1]?.[1] || 0)) return best[0][0]
  // The reading of the entry that says the most (东西 dōngxi "thing; stuff; person" over dōngxī "east and west").
  return [...pool].sort((a, b) => b.glosses.length - a.glosses.length)[0]
}

/** The chosen reading's entry with the most to say (會 wui6 "to assemble; to meet…" over "to compute"). */
function fullest(entries, reading, readingOf) {
  return entries.filter((entry) => readingOf(entry) === reading).sort((a, b) => b.glosses.length - a.glosses.length)[0]
}

/** Each character's reading inside the frequent words (syllable by syllable), for chooseReading. */
function withinIndex(words, counts, spellingOf, syllablesOf) {
  const index = new Map()
  for (const entry of words) {
    const spelling = spellingOf(entry)
    const count = counts.get(spelling) || 0
    const chars = [...spelling]
    const syllables = syllablesOf(entry)
    if (!count || chars.length < 2 || chars.length !== syllables.length) continue
    chars.forEach((char, at) => {
      const list = index.get(char) || []
      list.push([spelling, count, syllables[at]])
      index.set(char, list)
    })
  }
  return (char) => index.get(char) || []
}

function writeRecords(code, name, records) {
  mkdirSync(`${root}sources/${code}`, { recursive: true })
  writeFileSync(`${root}sources/${code}/${name}.jsonl.gz`, gzipSync(records.map((record) => JSON.stringify(record)).join('\n') + '\n'))
}

export function chineseRecords(cedict, unihan, frequency) {
  const counts = new Map(frequency)
  const bySimp = new Map()
  for (const entry of cedict) {
    if (!HAN.test(entry.simp)) continue
    const list = bySimp.get(entry.simp) || []
    list.push(entry)
    bySimp.set(entry.simp, list)
  }
  const syllables = (entry) => entry.pinyin.toLowerCase().split(/\s+/).map((syllable) => markSyllable(syllable))
  const frequentWithin = withinIndex(cedict.filter((entry) => !isName(entry.pinyin)), counts, (entry) => entry.simp, syllables)
  const readingOf = (entry) => pinyinWord(entry.pinyin.toLowerCase())
  const customary = (word) => ([...word].length === 1 ? unihan.get(word)?.mandarin?.[0] || '' : '')
  const records = []
  for (const [simp, entries] of bySimp) {
    const picked = chooseReading(simp, entries, { readingOf, frequentWithin, customary })
    const chosen = isName(picked.pinyin) ? picked : fullest(entries.filter((entry) => !isName(entry.pinyin)), readingOf(picked), readingOf) || picked
    const lemma = !isName(chosen.pinyin) && !isVariant(chosen.glosses)
    const r = pinyinWord(chosen.pinyin)
    const trads = [...new Set(entries.filter((entry) => entry.pinyin === chosen.pinyin).map((entry) => entry.trad))].filter((trad) => trad !== simp && HAN.test(trad))
    const record = { w: simp, p: '', l: lemma, s: 'c', r }
    if (trads.length) record.f = trads.map((trad) => [trad, 'traditional', r])
    if (lemma) record.g = firstGloss(chosen.glosses)
    records.push(record)
  }
  return records
}

export function cantoneseRecords(canto, readings, cedict, unihan, frequency) {
  const counts = new Map(frequency)
  const glossOf = new Map()
  for (const entry of cedict) {
    const key = `${entry.trad}|${entry.pinyin.toLowerCase()}`
    if (!glossOf.has(key)) glossOf.set(key, entry.glosses)
  }
  const names = new Set(cedict.filter((entry) => isName(entry.pinyin)).map((entry) => `${entry.trad}|${entry.pinyin.toLowerCase()}`))
  const byTrad = new Map()
  const add = (entry, glosses, source) => {
    if (!HAN.test(entry.trad) || !entry.jyutping) return
    const list = byTrad.get(entry.trad) || []
    list.push({ ...entry, glosses, source, name: names.has(`${entry.trad}|${entry.pinyin.toLowerCase()}`) || isName(entry.pinyin) })
    byTrad.set(entry.trad, list)
  }
  for (const entry of canto) add(entry, entry.glosses, 'k')
  for (const entry of readings) add(entry, glossOf.get(`${entry.trad}|${entry.pinyin.toLowerCase()}`) || [], 'k')
  // CC-CEDICT's words neither lists (喺 "to be at", newer than the readings list): read character by character
  // (Unihan's customary readings), when every character has one.
  for (const entry of cedict) {
    if (byTrad.has(entry.trad) || !HAN.test(entry.trad)) continue
    const syllables = [...entry.trad].map((char) => unihan.get(char)?.cantonese?.[0])
    if (syllables.every(Boolean)) add({ ...entry, jyutping: syllables.join(' ') }, entry.glosses, 'u')
  }
  const all = [...byTrad.values()].flat()
  const jyut = (entry) => entry.jyutping.toLowerCase().split(/\s+/)
  const frequentWithin = withinIndex(all.filter((entry) => !entry.name), counts, (entry) => entry.trad, jyut)
  const readingOf = (entry) => entry.jyutping.toLowerCase()
  const customary = (word) => ([...word].length === 1 ? unihan.get(word)?.cantonese?.[0] || '' : '')
  const records = []
  for (const [trad, entries] of byTrad) {
    // A name keeps its Jyutping; CC-Canto's own entries come before the readings list's.
    const named = entries.map((entry) => (entry.name ? { ...entry, pinyin: entry.pinyin[0].toUpperCase() + entry.pinyin.slice(1) } : entry))
    const picked = chooseReading(trad, named, { readingOf, frequentWithin, customary })
    const chosen = picked.name ? picked : fullest(named.filter((entry) => !entry.name), readingOf(picked), readingOf) || picked
    const lemma = !chosen.name && !isVariant(chosen.glosses) && chosen.glosses.length > 0
    const r = chosen.jyutping.toLowerCase().replace(/\s+/g, ' ')
    const simps = [...new Set(entries.filter((entry) => entry.jyutping.toLowerCase() === chosen.jyutping.toLowerCase()).map((entry) => entry.simp))].filter((simp) => simp !== trad && HAN.test(simp))
    const record = { w: trad, p: '', l: lemma, s: chosen.source, r }
    if (simps.length) record.f = simps.map((simp) => [simp, 'simplified', r])
    if (lemma) record.g = firstGloss(chosen.glosses)
    records.push(record)
  }
  return records
}

async function main() {
  mkdirSync(RAW, { recursive: true })
  download(CEDICT_URL, `${RAW}/cedict.txt.gz`)
  download(CANTO_URL, `${RAW}/cccanto.zip`)
  download(CANTO_READINGS_URL, `${RAW}/cccanto-readings.zip`)
  download(UNIHAN_URL, `${RAW}/Unihan.zip`)
  const cedict = parseLines(gunzipSync(readFileSync(`${RAW}/cedict.txt.gz`)).toString('utf8'))
  const unihan = parseUnihan(unzipped(`${RAW}/Unihan.zip`, 'Unihan_Readings.txt'))
  const zh = chineseRecords(cedict, unihan, readFrequency('zh'))
  writeRecords('zh', 'cedict', zh)
  const canto = parseLines(unzipped(`${RAW}/cccanto.zip`, 'cccanto-webdist.txt'))
  const readings = parseLines(unzipped(`${RAW}/cccanto-readings.zip`, 'cccedict-canto-readings-150923.txt'))
  const yue = cantoneseRecords(canto, readings, cedict, unihan, readFrequency('yue'))
  writeRecords('yue', 'cccanto', yue)
  console.log(`zh: ${zh.length} words (${zh.filter((record) => record.l).length} lemmas); yue: ${yue.length} words (${yue.filter((record) => record.l).length} lemmas)`)
}

if (import.meta.url === `file://${process.argv[1]}`) await main()
