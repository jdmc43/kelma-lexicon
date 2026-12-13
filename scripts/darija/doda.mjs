// The Darija Open Dataset's MIT-licensed version (commit f6b952c, October 2023;
// later versions are CC BY-NC) as lemma records, in its Latin script ("Arabizi"):
// verbs with their past, present (with ka-) and imperative, words with their
// feminine, plurals, definite form and other spellings.
//   node scripts/darija/doda.mjs   → data/darija/doda-latin.jsonl
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../..', import.meta.url).pathname
const dir = `${root}data/raw/doda`

export function parseCsv(text) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i++ } else if (char === '"') quoted = false
      else cell += char
    } else if (char === '"') quoted = true
    else if (char === ',') { row.push(cell); cell = '' } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += char
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  const [header, ...body] = rows.filter((r) => r.some((value) => value.trim()))
  return body.map((r) => Object.fromEntries(header.map((name, index) => [name.trim(), String(r[index] || '').trim()])))
}

const read = (name) => parseCsv(readFileSync(`${dir}/${name}.csv`, 'utf8'))
const clean = (word) => String(word || '').trim().toLowerCase()
const PERSONS = [['ana', 'first-person singular'], ['nta', 'masculine second-person singular'], ['nti', 'feminine second-person singular'], ['howa', 'masculine third-person singular'], ['hia', 'feminine third-person singular'], ['7na', 'first-person plural'], ['ntoma', 'second-person plural'], ['homa', 'third-person plural']]

export function dodaRecords() {
  const records = new Map()
  const record = (lemma, pos, gloss = '') => {
    const key = `${clean(lemma)}|${pos}`
    let entry = records.get(key)
    if (!entry) records.set(key, (entry = { w: clean(lemma), p: pos, l: true, f: [], g: gloss, s: 'd' }))
    if (gloss && !entry.g) entry.g = gloss
    return entry
  }
  const add = (entry, form, tags) => {
    const word = clean(form)
    if (word && word !== entry.w && !entry.f.some(([f, t]) => f === word && t === tags)) entry.f.push([word, tags])
  }
  const variantsOf = (row, names) => names.map((name) => clean(row[name])).filter(Boolean)

  // Verbs: their spellings, then the tables found by any of them.
  const past = new Map(read('conjug_past').map((row) => [clean(row.howa), row]))
  const present = new Map(read('conjug_present').map((row) => [clean(row.root), row]))
  const imperative = new Map(read('imperatives').map((row) => [clean(row.root_darija), row]))
  const stats = { verbs: 0, withPast: 0, withPresent: 0, withImperative: 0 }
  for (const row of read('verbs')) {
    const spellings = variantsOf(row, ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'])
    if (!spellings.length) continue
    stats.verbs++
    const entry = record(spellings[0], 'verb', row.eng)
    for (const spelling of spellings.slice(1)) add(entry, spelling, 'alternative')
    const p = spellings.map((s) => past.get(s)).find(Boolean)
    const n = spellings.map((s) => present.get(s)).find(Boolean)
    const i = spellings.map((s) => imperative.get(s)).find(Boolean)
    if (p) { stats.withPast++; for (const [person, tags] of PERSONS) add(entry, p[person], `past ${tags}`) }
    if (n) { stats.withPresent++; for (const [person, tags] of PERSONS) add(entry, n[person], `present ${tags}`) }
    if (i) {
      stats.withImperative++
      add(entry, i.nta, 'imperative masculine second-person singular')
      add(entry, i.nti, 'imperative feminine second-person singular')
      add(entry, i.ntoma, 'imperative second-person plural')
    }
  }
  // Tables whose verb isn't in the verb list: a verb of their own.
  for (const [lemma, row] of past) {
    if ([...records.keys()].some((key) => key === `${lemma}|verb`) || !lemma) continue
    const entry = record(lemma, 'verb')
    for (const [person, tags] of PERSONS) add(entry, row[person], `past ${tags}`)
    const n = present.get(lemma)
    if (n) for (const [person, tags] of PERSONS) add(entry, n[person], `present ${tags}`)
  }

  for (const row of read('nouns')) {
    const spellings = variantsOf(row, ['n1', 'n2', 'n3'])
    if (!spellings.length) continue
    const entry = record(spellings[0], 'noun', row.eng)
    for (const spelling of spellings.slice(1)) add(entry, spelling, 'alternative')
  }
  for (const row of read('adjectives')) {
    const spellings = variantsOf(row, ['n1', 'n2', 'n3', 'n4'])
    if (!spellings.length) continue
    const entry = record(spellings[0], 'adj', row.eng)
    for (const spelling of spellings.slice(1)) add(entry, spelling, 'alternative')
  }
  // Gender and plural: a noun's or an adjective's (the list doesn't say which).
  const nounOrAdj = (lemma) => records.get(`${clean(lemma)}|noun`) || records.get(`${clean(lemma)}|adj`) || record(lemma, 'noun')
  for (const row of read('masculine_feminine_plural')) {
    const lemma = row.masculine || row.feminine
    if (!lemma) continue
    const entry = nounOrAdj(lemma)
    if (row.masculine) add(entry, row.feminine, 'feminine')
    add(entry, row.masc_plural, row.masculine ? 'plural' : 'masculine plural')
    add(entry, row.fem_plural, 'feminine plural')
  }
  for (const row of read('(in)definite')) if (row.indef && row.def) add(nounOrAdj(row.indef), row.def, 'definite')
  for (const [file, pos] of [['adverbs', 'adv'], ['pronouns', 'pron'], ['prepositions', 'prep']]) {
    for (const row of read(file)) {
      const spellings = variantsOf(row, ['n1', 'n2', 'n3', 'n4'])
      if (!spellings.length) continue
      const entry = record(spellings[0], pos, row.eng)
      for (const spelling of spellings.slice(1)) add(entry, spelling, 'alternative')
    }
  }
  return { records: [...records.values()], stats }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { records, stats } = dodaRecords()
  mkdirSync(`${root}data/darija`, { recursive: true })
  writeFileSync(`${root}data/darija/doda-latin.jsonl`, records.map((entry) => JSON.stringify(entry)).join('\n') + '\n')
  const byPos = {}
  for (const entry of records) byPos[entry.p] = (byPos[entry.p] || 0) + 1
  console.log(stats, byPos, `${records.reduce((sum, entry) => sum + entry.f.length, 0)} forms`)
}
