// Builds a language's lemma net from its sources and reports how well it covers the
// language's frequent words.
//   node scripts/build-net.mjs de fr …   (or: all)
//
// Sources, all in the compact format of fetch-wiktionary.mjs ({ w, p, l, f, o, g }):
//   data/raw/<code>.wikt.jsonl.gz   Wiktionary (source "w")
//   sources/<code>/*.jsonl          everything else, each line with its source in "s"
//                                   (the Darija Open Dataset "d", AI "a")
// Frequency: data/raw/<code>.freq.txt ("word<TAB>count", most frequent first).
//
// Output: nets/<code>.json.gz (format: see README) and reports/<code>.json.
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createGunzip, gzipSync } from 'node:zlib'
import readline from 'node:readline'
import { LANGUAGES, language } from '../src/languages.mjs'
import { alternateKey, wordKey } from '../src/keys.mjs'
import { loadNet, readNet } from '../src/net.mjs'

const root = new URL('..', import.meta.url).pathname
const SOURCE_INFO = {
  w: { name: 'Wiktionary (English edition), via Wiktextract / kaikki.org', url: 'https://kaikki.org/', license: 'CC BY-SA 4.0 and GFDL' },
  d: { name: 'Darija Open Dataset, MIT-licensed version (commit f6b952c, October 2023)', url: 'https://github.com/darija-open-dataset/dataset/tree/f6b952cb53a1c22198c8e7ec7bfa45a3a77e3175', license: 'MIT' },
  a: { name: 'Kelma (AI-written tables, checked against the other sources)', url: 'https://kelma.tech/', license: 'CC BY-SA 4.0' }
}
const FREQUENCY_INFO = { name: 'FrequencyWords (OpenSubtitles 2018)', url: 'https://github.com/hermitdave/FrequencyWords', license: 'MIT' }
// Darija's word counts: its documents in FineWeb-2's web text (scripts/darija/corpus.mjs).
const CORPUS_INFO = { name: 'FineWeb-2 (ary_Arab, Darija documents only; word counts)', url: 'https://huggingface.co/datasets/HuggingFaceFW/fineweb-2', license: 'ODC-By 1.0' }
// Parts of speech whose words inflect in most of these languages: a frequent one without
// any form is a gap worth filling.
const INFLECTING = new Set(['noun', 'verb', 'adj'])

async function* records(file) {
  const input = file.endsWith('.gz') ? createReadStream(file).pipe(createGunzip()) : createReadStream(file)
  for await (const line of readline.createInterface({ input, crlfDelay: Infinity })) {
    if (line.trim()) yield JSON.parse(line)
  }
}

export function fallbackConfidence(code) {
  const file = `${root}reports/${code}-fallback.json`
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).confidence : 0.5
}

export function readFrequency(code) {
  const file = `${root}data/raw/${code}.freq.txt`
  if (!existsSync(file)) return []
  return readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => {
    const [word, count] = line.split('\t')
    return [word, Number(count) || 0]
  })
}

export async function buildNet(code, { log = console.log } = {}) {
  const rules = language(code)
  const keyOf = (word) => wordKey(word, rules)
  const lemmas = new Map()
  const links = []
  const inputs = [[`${root}data/raw/${code}.wikt.jsonl.gz`, 'w']]
  const extraDir = `${root}sources/${code}`
  if (existsSync(extraDir)) for (const name of readdirSync(extraDir).sort()) if (/\.jsonl(\.gz)?$/.test(name)) inputs.push([`${extraDir}/${name}`, ''])
  const sourcesUsed = new Set()
  let entries = 0

  const lemmaFor = (word, source) => {
    const key = keyOf(word)
    let lemma = lemmas.get(key)
    if (!lemma) lemmas.set(key, (lemma = { word, key, pos: new Set(), forms: new Map(), sources: new Set(), gloss: '', selfTags: new Set() }))
    lemma.sources.add(source)
    return lemma
  }
  const addForm = (lemma, form, tags, source) => {
    const key = keyOf(form)
    if (key === lemma.key && tags) lemma.selfTags.add(tags)
    if (!key || key === lemma.key) return
    let entry = lemma.forms.get(key)
    if (!entry) lemma.forms.set(key, (entry = { form, tags: new Set(), sources: new Set() }))
    if (tags) entry.tags.add(tags)
    entry.sources.add(source)
  }

  for (const [file, defaultSource] of inputs) {
    if (!existsSync(file)) throw new Error(`${code}: missing ${file} (run fetch-wiktionary.mjs ${code})`)
    for await (const record of records(file)) {
      entries++
      const source = record.s || defaultSource || 'a'
      for (const char of source) sourcesUsed.add(char)
      if (record.l) {
        const lemma = lemmaFor(record.w, source)
        lemma.pos.add(record.p)
        if (record.g && !lemma.gloss) lemma.gloss = record.g
        for (const [form, tags] of record.f || []) addForm(lemma, form, tags, source)
      }
      for (const [target, tags, kind] of record.o || []) links.push([record.w, target, kind === 'alt' && !tags ? 'alternative' : tags, source])
    }
  }

  // A form's entry names its lemma; a form of a form (rare) is resolved one step.
  const formTargets = new Map()
  for (const [form, target] of links) {
    const key = keyOf(form)
    if (!lemmas.has(key)) formTargets.set(key, target)
  }
  let unresolved = 0
  for (const [form, target, tags, source] of links) {
    let lemma = lemmas.get(keyOf(target))
    if (!lemma && formTargets.has(keyOf(target))) lemma = lemmas.get(keyOf(formTargets.get(keyOf(target))))
    if (!lemma) {
      unresolved++
      continue
    }
    addForm(lemma, form, tags, source)
  }

  // Pronouns whose table is every person's (German ich, du, er… share one): only the
  // forms of the pronoun's own person, number and gender, as its own row says.
  const PERSON = /^(first-person|second-person|third-person|singular|plural|masculine|feminine|neuter)$/
  let pronounFormsDropped = 0
  for (const lemma of lemmas.values()) {
    if (!lemma.pos.has('pron')) continue
    const persons = new Set()
    for (const entry of lemma.forms.values()) for (const tags of entry.tags) for (const tag of tags.split(' ')) if (/-person$/.test(tag)) persons.add(tag)
    if (persons.size < 2) continue
    const own = [...lemma.selfTags].map((tags) => tags.split(' ').filter((tag) => PERSON.test(tag))).filter((tags) => tags.some((tag) => /-person$/.test(tag)))
    // Without a row of its own (Wiktionary's du): the person its table leaves out.
    const missing = ['first-person', 'second-person', 'third-person'].filter((person) => !persons.has(person))
    const mine = own.sort((a, b) => b.length - a.length)[0] || (missing.length === 1 ? missing : null)
    if (!mine) continue
    for (const [key, entry] of lemma.forms) {
      const fits = [...entry.tags].some((tags) => {
        const set = new Set(tags.split(' '))
        return mine.every((tag) => set.has(tag)) || ![...set].some((tag) => /-person$/.test(tag))
      })
      if (!fits && entry.sources.has('w') && entry.sources.size === 1) {
        lemma.forms.delete(key)
        pronounFormsDropped++
      }
    }
  }

  // Darija writes a plural verb's ending و or وا (شربو, شربوا): both, on those forms only
  // (folding every وا would make هوا "air" هو "he").
  if (rules.darija) {
    for (const lemma of lemmas.values()) {
      if (!lemma.pos.has('verb')) continue
      for (const entry of [...lemma.forms.values()]) {
        if (![...entry.tags].some((tags) => /\bplural\b/.test(tags)) || !/[\u0600-\u06FF]$/u.test(entry.form)) continue
        const other = entry.form.endsWith('وا') ? entry.form.slice(0, -1) : entry.form.endsWith('و') ? `${entry.form}ا` : ''
        for (const tags of entry.tags) if (other) addForm(lemma, other, tags, [...entry.sources][0])
      }
    }
  }

  // Which lemmas a written word can be: itself (when it is a lemma) first.
  const byForm = new Map()
  const index = (key, lemma) => {
    const list = byForm.get(key)
    if (!list) byForm.set(key, [lemma])
    else if (!list.includes(lemma)) list.push(lemma)
  }
  for (const lemma of lemmas.values()) {
    index(lemma.key, lemma)
    for (const key of lemma.forms.keys()) index(key, lemma)
  }
  const candidates = (word) => {
    const key = keyOf(word)
    const alternate = alternateKey(key, rules)
    return [...(byForm.get(key) || []), ...(alternate ? byForm.get(alternate) || [] : [])]
  }

  // A lemma's frequency: its words' counts in subtitles. A word that is a lemma itself
  // counts for itself; a form of several lemmas counts for each in part.
  // Names the AI step found among the frequent words (sources/<code>/names.txt).
  const namesFile = `${root}sources/${code}/names.txt`
  const names = existsSync(namesFile) ? [...new Set(readFileSync(namesFile, 'utf8').split('\n').map((word) => keyOf(word)).filter(Boolean))].filter((key) => !lemmas.has(key)).sort() : []
  const nameSet = new Set(names)
  let frequency = readFrequency(code)
  // Words of another language in this one's subtitle list (Russian in Ukrainian's).
  let leftOut = 0
  if (rules.notInFrequency) {
    const otherFile = `${root}nets/${rules.notInFrequency}.json.gz`
    if (!existsSync(otherFile)) throw new Error(`${code}: build ${rules.notInFrequency} first (its words are left out of ${code}'s list)`)
    const other = readNet(otherFile)
    const before = frequency.length
    frequency = frequency.filter(([word]) => candidates(word).length || !other.lookup(word).length)
    leftOut = before - frequency.length
  }
  const counts = new Map()
  for (const [word, count] of frequency) {
    const found = candidates(word)
    if (!found.length) continue
    const self = found.find((lemma) => lemma.key === keyOf(word))
    if (self) counts.set(self, (counts.get(self) || 0) + count)
    else for (const lemma of found) counts.set(lemma, (counts.get(lemma) || 0) + count / found.length)
  }
  // The net: lemmas seen in subtitles (all of them where there is no frequency list).
  const chosen = [...lemmas.values()].filter((lemma) => !frequency.length || counts.has(lemma))
  chosen.sort((a, b) => (counts.get(b) || 0) - (counts.get(a) || 0) || a.key.localeCompare(b.key))

  const tagIndex = new Map([['', 0]])
  const tagId = (tags) => {
    if (!tagIndex.has(tags)) tagIndex.set(tags, tagIndex.size)
    return tagIndex.get(tags)
  }
  const net = {
    format: 'kelma-lemma-net',
    version: 1,
    language: code,
    kelma: rules.kelma,
    dialect: rules.dialect || null,
    // A dialect's base language, and how often its lemma is right for a word of the
    // dialect (measured by scripts/measure-fallback.mjs; 0.5 until measured).
    base: rules.base ? { language: rules.base, confidence: fallbackConfidence(code) } : null,
    rules: Object.fromEntries(['arabic', 'stress', 'romanian', 'fold', 'darija'].filter((rule) => rules[rule]).map((rule) => [rule, true])),
    built: new Date().toISOString().slice(0, 10),
    license: 'CC BY-SA 4.0',
    sources: [...sourcesUsed].sort().map((source) => SOURCE_INFO[source]).concat(frequency.length ? [rules.frequency.length ? FREQUENCY_INFO : CORPUS_INFO] : []),
    tags: null,
    // Frequent words that are names (people, places, brands), not vocabulary.
    names,
    lemmas: chosen.map((lemma) => {
      const forms = [...lemma.forms.values()].map((form) => {
        const row = [form.form, [...form.tags].map(tagId)]
        const sources = [...form.sources].sort().join('')
        if (sources !== 'w') row.push(sources)
        return row
      })
      return [lemma.word, [...lemma.pos].sort().join(' '), Math.round(counts.get(lemma) || 0), forms, [...lemma.sources].sort().join('')]
    })
  }
  net.tags = [...tagIndex.keys()]

  // Coverage of the frequent words (by the words, and by how often they're said).
  const chosenSet = new Set(chosen)
  const loaded = loadNet(net)
  const covered = (word) => loaded.lookup(word).length > 0
  const coverage = (limit) => {
    const list = frequency.slice(0, limit).filter(([word]) => !nameSet.has(keyOf(word)))
    const tokens = list.reduce((sum, [, count]) => sum + count, 0)
    const hit = list.filter(([word]) => covered(word))
    return {
      words: list.length,
      wordsCovered: +(100 * hit.length / Math.max(1, list.length)).toFixed(1),
      tokensCovered: +(100 * hit.reduce((sum, [, count]) => sum + count, 0) / Math.max(1, tokens)).toFixed(1)
    }
  }
  const isWord = (word) => /\p{L}/u.test(word) && !/\d/u.test(word)
  const unmatched = frequency.slice(0, 30000).filter(([word]) => isWord(word) && !covered(word) && !nameSet.has(keyOf(word)))
  const formless = chosen.filter((lemma) => !lemma.forms.size && [...lemma.pos].some((pos) => INFLECTING.has(pos)))
  const ambiguous = [...byForm].filter(([key, list]) => list.filter((lemma) => chosenSet.has(lemma)).length > 1 && frequency.length)
  const formKeys = new Set()
  for (const lemma of chosen) for (const key of lemma.forms.keys()) formKeys.add(key)
  const json = JSON.stringify(net)
  const gz = gzipSync(json, { level: 9 })
  mkdirSync(`${root}nets`, { recursive: true })
  writeFileSync(`${root}nets/${code}.json.gz`, gz)

  const report = {
    language: code,
    kelma: rules.kelma + (rules.dialect ? ` (${rules.dialect})` : ''),
    built: net.built,
    sources: [...sourcesUsed].sort().join(''),
    entriesRead: entries,
    lemmasInSources: lemmas.size,
    lemmasInNet: chosen.length,
    formsInNet: formKeys.size,
    formsPerLemma: +(chosen.reduce((sum, lemma) => sum + lemma.forms.size, 0) / Math.max(1, chosen.length)).toFixed(1),
    unresolvedLinks: unresolved,
    frequencyWordsLeftOut: leftOut,
    names: names.length,
    pronounFormsDropped,
    sizeKB: Math.round(gz.length / 1024),
    coverage: frequency.length ? { top1k: coverage(1000), top10k: coverage(10000), top50k: coverage(50000) } : null,
    gaps: {
      frequentWordsNotFound: unmatched.length,
      inflectingLemmasWithoutForms: formless.length,
      ambiguousWords: ambiguous.length
    },
    examples: {
      notFound: unmatched.slice(0, 60).map(([word]) => word),
      withoutForms: formless.slice(0, 30).map((lemma) => `${lemma.word} (${[...lemma.pos].join('/')})`)
    }
  }
  mkdirSync(`${root}reports`, { recursive: true })
  writeFileSync(`${root}reports/${code}.json`, JSON.stringify(report, null, 2) + '\n')
  mkdirSync(`${root}data/gaps`, { recursive: true })
  writeFileSync(`${root}data/gaps/${code}.json`, JSON.stringify({
    notFound: unmatched.map(([word, count]) => [word, count]),
    withoutForms: formless.map((lemma) => [lemma.word, [...lemma.pos].join(' '), Math.round(counts.get(lemma) || 0)])
  }))
  const c = report.coverage
  log(`${code}: ${report.lemmasInNet} lemmas (${report.lemmasInSources} in sources), ${report.formsInNet} forms, ${report.sizeKB} KB` +
    (c ? `; top 10k words ${c.top10k.wordsCovered}% (tokens ${c.top10k.tokensCovered}%), top 50k ${c.top50k.wordsCovered}%` : '') +
    `; gaps: ${unmatched.length} frequent words not found, ${formless.length} lemmas without forms`)
  return { net, report }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const codes = process.argv.slice(2)
  for (const code of codes.includes('all') ? LANGUAGES.map((entry) => entry.code) : codes) await buildNet(code)
}
