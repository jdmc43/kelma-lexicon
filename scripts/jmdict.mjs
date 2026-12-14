// Japanese readings from JMdict (the Electronic Dictionary Research and Development Group, CC BY-SA 4.0): each
// spelling in kanji with its likeliest reading (the entry JMdict marks most common for it: ichi1, news1, spec1,
// gai1, nf01–nf48; 来る kuru, not kitaru), in Hepburn (kana rules, @kelma/words). Read, not lemmas: Wiktionary's
// Japanese gives the lemmas and their forms.
//   node scripts/jmdict.mjs   → sources/ja/jmdict.jsonl.gz
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { romanize } from '@kelma/words/romanize'

const root = new URL('..', import.meta.url).pathname
export const JMDICT_URL = 'http://ftp.edrdg.org/pub/Nihongo/JMdict_e.gz'

/** How common a spelling's reading is, by JMdict's priority marks (0: none). */
export function priority(marks) {
  let score = 0
  for (const mark of marks) {
    if (/^(news|ichi|spec|gai)1$/.test(mark)) score += 10
    else if (/^(news|ichi|spec|gai)2$/.test(mark)) score += 5
    const nf = /^nf(\d\d)$/.exec(mark)
    if (nf) score += (49 - Number(nf[1])) / 4
  }
  return score
}

const all = (text, tag) => [...text.matchAll(new RegExp(`<${tag}>([^<]*)</${tag}>`, 'g'))].map((match) => match[1])

/** JMdict's entries: [{ kanji: [{ text, marks }], readings: [{ text, marks, only, noKanji }] }]. */
export function parseJmdict(xml) {
  const entries = []
  for (const block of xml.split('<entry>').slice(1)) {
    const kanji = [...block.matchAll(/<k_ele>([\s\S]*?)<\/k_ele>/g)].map(([, body]) => ({ text: all(body, 'keb')[0], marks: all(body, 'ke_pri') }))
    const readings = [...block.matchAll(/<r_ele>([\s\S]*?)<\/r_ele>/g)].map(([, body]) => ({
      text: all(body, 'reb')[0], marks: all(body, 're_pri'), only: all(body, 're_restr'), noKanji: body.includes('<re_nokanji')
    }))
    // An entry for a suffix, a prefix or a counter alone (人 -jin, 本 -hon): a word's reading only after another's.
    const pos = all(block, 'pos')
    const affix = pos.length > 0 && pos.every((value) => /^&(suf|pref|ctr);$/.test(value))
    entries.push({ kanji, readings, affix })
  }
  return entries
}

/**
 * Each kanji spelling's likeliest reading: Map(spelling → { reading, score }). The entry whose spelling JMdict marks
 * most common (人 "person" over 人 the suffix -jin), its first reading that the spelling takes (JMdict lists an
 * entry's readings most natural first: 今日 kyō, 明日 ashita; its newspaper counts favor the readings in kanji
 * compounds: こんにち, みょうにち).
 */
export function spellingReadings(entries) {
  const out = new Map()
  for (const { kanji, readings, affix } of entries) {
    for (const spelling of kanji) {
      const reading = readings.find((candidate) => !candidate.noKanji && (!candidate.only.length || candidate.only.includes(spelling.text)))
      if (!reading) continue
      const score = priority(spelling.marks) - (affix ? 1 : 0)
      const had = out.get(spelling.text)
      if (!had || score > had.score) out.set(spelling.text, { reading: reading.text, score })
    }
  }
  for (const [spelling, value] of out) out.set(spelling, { ...value, score: Math.max(0, value.score) })
  return out
}

async function main() {
  const file = `${root}data/raw/JMdict_e.gz`
  if (!existsSync(file)) execFileSync('curl', ['-sSfL', '--retry', '3', '-o', file, JMDICT_URL])
  const entries = parseJmdict(gunzipSync(readFileSync(file)).toString('utf8'))
  const records = []
  let unread = 0
  for (const [spelling, { reading, score }] of spellingReadings(entries)) {
    const roman = romanize(reading, 'ja')
    if (!roman) { unread++; continue }
    const record = { w: spelling, p: '', l: false, s: 'j', r: roman, k: reading }
    if (score) record.pri = Math.round(score * 10) / 10
    records.push(record)
  }
  mkdirSync(`${root}sources/ja`, { recursive: true })
  writeFileSync(`${root}sources/ja/jmdict.jsonl.gz`, gzipSync(records.map((record) => JSON.stringify(record)).join('\n') + '\n'))
  console.log(`ja: ${entries.length} JMdict entries, ${records.length} spellings read (${records.filter((record) => record.pri).length} with priority), ${unread} unread`)
}

if (import.meta.url === `file://${process.argv[1]}`) await main()
