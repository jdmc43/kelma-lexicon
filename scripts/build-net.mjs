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
import { romanize as romanizeRule } from '@kelma/words/romanize'
import { loadNet, readNet } from '../src/net.mjs'
import { annotated, compareSpellings, hasMarks, spelling } from '../src/arabic-spelling.mjs'

const root = new URL('..', import.meta.url).pathname
const SOURCE_INFO = {
  w: { name: 'Wiktionary (English edition), via Wiktextract / kaikki.org', url: 'https://kaikki.org/', license: 'CC BY-SA 4.0 and GFDL' },
  d: { name: 'Darija Open Dataset, MIT-licensed version (commit f6b952c, October 2023)', url: 'https://github.com/darija-open-dataset/dataset/tree/f6b952cb53a1c22198c8e7ec7bfa45a3a77e3175', license: 'MIT' },
  a: { name: 'Kelma (AI-written tables, checked against the other sources)', url: 'https://kelma.tech/', license: 'CC BY-SA 4.0' },
  i: { name: 'IPADIC (Nara Institute of Science and Technology): readings', url: 'https://github.com/taku910/mecab/tree/master/mecab-ipadic', license: 'IPADIC licence (free use and redistribution with its notice)' },
  j: { name: 'JMdict (Electronic Dictionary Research and Development Group): readings', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', license: 'CC BY-SA 4.0' },
  c: { name: 'CC-CEDICT (MDBG)', url: 'https://www.mdbg.net/chinese/dictionary?page=cc-cedict', license: 'CC BY-SA 4.0' },
  k: { name: 'CC-Canto and CC-CEDICT\'s Cantonese readings (Pleco)', url: 'https://cantonese.org/', license: 'CC BY-SA 3.0' },
  u: { name: 'Unicode Han Database (Unihan): customary readings', url: 'https://www.unicode.org/charts/unihan.html', license: 'Unicode License v3' }
}
// FrequencyWords's lists are 2018's, a language's 2016 list where it has none ("2016/ja").
const frequencyInfo = (rules) => ({ name: `FrequencyWords (OpenSubtitles ${rules.frequency.some((list) => list.startsWith('2016/')) ? 2016 : 2018})`, url: 'https://github.com/hermitdave/FrequencyWords', license: 'MIT' })
// Word counts from FineWeb-2's web text: Darija's documents (scripts/darija/corpus.mjs), Urdu's, Thai's, Cantonese's
// (scripts/corpus.mjs).
const corpusInfo = (rules) => ({ name: `FineWeb-2 (${rules.darija ? 'ary_Arab, Darija documents only' : rules.corpus}; word counts)`, url: 'https://huggingface.co/datasets/HuggingFaceFW/fineweb-2', license: 'ODC-By 1.0' })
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

// A form as a table cell wrote it: without its footnote marks (до́мы^*, договора́^†, глибо́ко*, sèppimo³^;
// a bare ^ is a superscript's, L^ for Lᵗᵉᵉ, and stays) or the braces of an optional form ([{ελέχθην}],
// {ηθελημένος). None: a fragment of a cell (avere], an auxiliary in brackets), a suffix (‑o), a pronunciation
// or romanization (paʁl, džentlʹmɛ́n), a header caught as a cell (*IPA⁽ᵏᵉʸ⁾:), a template's placeholder
// ({{{def}}}).
export function cleanForm(form) {
  let clean = String(form || '').trim()
  if (/\{\{|\}\}/.test(clean)) return '' // a template's placeholder ({{{def}}}, {{{1}}}i)
  while (/^\[.*\]$|^\{.*\}$/u.test(clean)) clean = clean.slice(1, -1).trim()
  clean = clean.replace(/^\{|\}$/g, '').replace(/\^[*†‡]+$|[†‡⁰¹²³⁴⁵⁶⁷⁸⁹]+\^?$/u, '').trim()
  // A last * is a footnote's unless the word is written with stars (Schl*mp*, a word censored).
  if (clean.endsWith('*') && !clean.slice(0, -1).includes('*')) clean = clean.slice(0, -1)
  // A pronunciation (French paʁl) or a romanization (Russian džentlʹmɛ́n) written as a form: none.
  if (/[ʁʃʒɛɔŋɲɑʊɪʏɐɕʑɣʎɾʀɥʂʐˈˌː]/u.test(clean)) return ''
  return /^[[\]{}\-‑–]|[[\]{}]$|IPA|[⁽⁾]|:$/u.test(clean) ? '' : clean
}

export async function buildNet(code, { log = console.log } = {}) {
  const rules = language(code)
  const keyOf = (word) => wordKey(word, rules)
  // Lemmas by key (Arabic script: several per key, one per vowelled headword and part of
  // speech: عَلِمَ "know", عَلَّمَ "teach", عِلْم "science" share the key علم).
  const lemmas = new Map()
  const byKey = new Map()
  const links = []
  // Chinese and Cantonese: their own dictionaries only (sources/, scripts/chinese.mjs).
  const inputs = rules.dictionary ? [] : [[`${root}data/raw/${code}.wikt.jsonl.gz`, 'w']]
  const extraDir = `${root}sources/${code}`
  if (existsSync(extraDir)) for (const name of readdirSync(extraDir).sort()) if (/\.jsonl(\.gz)?$/.test(name)) inputs.push([`${extraDir}/${name}`, ''])
  // Vowelled headwords for lemmas their sources write without (sources/<code>/vowels.json:
  // "key|pos" → headword), from scripts/vowel-lemmas.mjs.
  const vowelsFile = `${extraDir}/vowels.json`
  const vowels = rules.arabic && existsSync(vowelsFile) ? new Map(Object.entries(JSON.parse(readFileSync(vowelsFile, 'utf8')))) : new Map()
  const sourcesUsed = new Set()
  let entries = 0
  const arabic = Boolean(rules.arabic)
  const formId = (form) => (arabic ? spelling(form) : keyOf(form))

  const newLemma = (word, source, headword = '') => {
    const lemma = { word, key: keyOf(word), spelling: arabic ? spelling(headword || word) : word, pos: new Set(), forms: new Map(), sources: new Set(), gloss: '', selfTags: new Set() }
    lemmas.set(`${lemma.key}|${lemmas.size}`, lemma)
    const list = byKey.get(lemma.key)
    if (list) list.push(lemma)
    else byKey.set(lemma.key, [lemma])
    lemma.sources.add(source)
    return lemma
  }
  // An Arabic lemma's vowelled headword: Wiktionary's canonical form, else a verb's
  // vowelled past (3rd person masculine singular), else one from vowels.json.
  const headwordOf = (record) => {
    const tagged = (record.f || []).find(([form, tags]) => tags.split(' ').includes('canonical') && hasMarks(form) && keyOf(form) === keyOf(record.w))
    if (tagged) return spelling(tagged[0])
    if (record.p === 'verb') {
      const past = (record.f || []).find(([form, tags]) => {
        const set = new Set(tags.split(' '))
        return set.has('past') && set.has('third-person') && set.has('singular') && !set.has('feminine') && !set.has('passive') && hasMarks(form) && keyOf(form) === keyOf(record.w)
      })
      if (past) return spelling(past[0])
    }
    const given = vowels.get(`${keyOf(record.w)}|${record.p}`)
    return given && keyOf(given) === keyOf(record.w) ? spelling(given) : ''
  }
  const lemmaFor = (record, source) => {
    const key = keyOf(record.w)
    if (!arabic) {
      const lemma = byKey.get(key)?.[0] || newLemma(record.w, source)
      lemma.sources.add(source)
      return lemma
    }
    // Arabic script: the same word if the headwords agree (the same part of speech).
    const headword = headwordOf(record)
    const same = (byKey.get(key) || []).filter((lemma) => lemma.pos.has(record.p))
    let lemma = null
    if (headword) {
      const by = (kind) => same.find((candidate) => compareSpellings(headword, candidate.spelling) === kind)
      lemma = by('exact') || by('compatible') || same.find((candidate) => !annotated(candidate.spelling)) || null
      if (lemma && !annotated(lemma.spelling)) lemma.spelling = headword
    } else if (same.length === 1) lemma = same[0]
    lemma = lemma || newLemma(record.w, source, headword)
    lemma.sources.add(source)
    return lemma
  }
  // Tags without template names that Wiktextract leaves in (ar-infl-a, de-ndecl).
  const cleanTags = (tags) => String(tags || '').split(' ').filter((tag) => tag && !/^[a-z]{2,3}-(?:[a-z]*infl|[a-z]*decl|conj)|infl-/.test(tag)).join(' ')
  // Words of their own that Wiktionary lists in a word's table: a verbal noun (Arabic's masdar
  // عِلْم, Polish robienie), a diminutive or augmentative (Häuschen), a noun's other-gender
  // counterpart (Katze → Kater, Kätzin; but not Arabic's singulative, which is a form).
  const GENDER = new Set(['masculine', 'feminine', 'neuter'])
  const wordOfItsOwn = (tags, pos) => {
    const set = new Set(tags.split(' ').filter(Boolean))
    if (['noun-from-verb', 'diminutive', 'augmentative', 'pejorative', 'endearing', 'abbreviation', 'initialism', 'acronym'].some((tag) => set.has(tag))) return true
    // A noun's relational adjective (Russian дом → домашний) or a verb's derived noun: words of their own.
    if (set.has('relational') && set.has('adjective')) return true
    if (pos !== 'noun' || !set.size) return false
    return [...set].some((tag) => GENDER.has(tag)) && [...set].every((tag) => GENDER.has(tag) || tag === 'singular' || tag === 'alternative')
  }
  let ownWordsDropped = 0
  let formsCleaned = 0
  const addForm = (lemma, rawForm, rawTags, source, pos = '') => {
    const form = cleanForm(rawForm)
    if (form !== rawForm) formsCleaned++
    if (!form) return
    // A language read from its dictionary (Japanese): a cell in Latin letters is a romanization (yomi), not a form.
    if (rules.readings && /^[\p{Script=Latin}\p{M}'’ -]+$/u.test(form)) { formsCleaned++; return }
    const tags = cleanTags(rawTags)
    if (wordOfItsOwn(tags, pos || (lemma.pos.size === 1 ? [...lemma.pos][0] : ''))) {
      ownWordsDropped++
      return
    }
    const key = keyOf(form)
    if (!key) return
    const id = formId(form)
    if (id === formId(lemma.spelling) || (key === lemma.key && !(arabic && hasMarks(form)))) {
      if (tags) lemma.selfTags.add(tags)
      return
    }
    // Arabic: a plain spelling of a form the lemma has vowelled adds nothing.
    if (arabic && !annotated(form) && [...lemma.forms.values()].some((entry) => entry.key === key)) return
    let entry = lemma.forms.get(id)
    if (!entry) lemma.forms.set(id, (entry = { form: arabic ? spelling(form) : form, key, tags: new Set(), sources: new Set() }))
    if (tags) entry.tags.add(tags)
    entry.sources.add(source)
  }

  // Readings (romanizations) the sources give, for a language whose letters don't give the sound: [key, reading,
  // the lemma it's of, or the word a form's entry names]; the likeliest lemma's wins (after the counts).
  const readings = []
  // Words to split a line by that have no reading of their own (Japanese in kana alone: the rules read it).
  const segmentWords = new Set()
  // Of those, the endings written joined to the word before them in Latin letters (Japanese: ました).
  const joinWords = new Set()
  // Wiktionary's Persian gives a word's Classical and Iranian readings ("a'imma / a'emme"): Iranian.
  // (Without a zero-width joiner or non-joiner a reading copied from Persian script can carry.)
  const readingText = (text) => String(text || '').split(' / ').pop().split(',')[0].replace(/[\u200b-\u200d\u2060]/g, '').trim()
  for (const [file, defaultSource] of inputs) {
    if (!existsSync(file)) throw new Error(`${code}: missing ${file} (run fetch-wiktionary.mjs ${code})`)
    for await (const record of records(file)) {
      entries++
      const source = record.s || defaultSource || 'a'
      for (const char of source) sourcesUsed.add(char)
      let lemmaOfRecord = null
      if (record.l) {
        const lemma = lemmaFor(record, source)
        lemmaOfRecord = lemma
        lemma.pos.add(record.p)
        if (record.g && !lemma.gloss) lemma.gloss = record.g
        for (const [form, tags] of record.f || []) addForm(lemma, form, tags, source, record.p)
      }
      if (rules.readings && record.seg) segmentWords.add(keyOf(record.w))
      if (rules.readings && record.join) joinWords.add(keyOf(record.w))
      if (rules.readings) {
        const target = (record.o || [])[0]?.[0] || ''
        const reading = rules.iranian && record.rs ? record.rs[record.rs.length - 1] : record.r
        if (reading) readings.push([keyOf(record.w), readingText(reading), lemmaOfRecord, target, record.k || '', record.pri || 0])
        // A table's cells in Latin letters are its other cells' readings, by their tags (Japanese: 降って, ふって
        // and futte are each "conjunctive").
        const latinByTags = new Map()
        for (const [form, tags] of record.f || []) {
          if (/^[\p{Script=Latin}\p{M}'’ -]+$/u.test(form)) latinByTags.set(tags, latinByTags.has(tags) ? null : form)
        }
        for (const [form, tags, roman] of record.f || []) {
          const reading = roman || (/\p{Script=Latin}/u.test(form) ? null : latinByTags.get(tags))
          if (reading && cleanForm(form)) readings.push([keyOf(cleanForm(form)), readingText(reading), lemmaOfRecord, target, '', 0])
        }
      }
      // A form's own entry: its vowelled spelling (Arabic), the lemma it names.
      const formSpelling = arabic ? (record.f || []).find(([form, tags]) => tags.split(' ').includes('canonical') && hasMarks(form) && keyOf(form) === keyOf(record.w))?.[0] || record.w : record.w
      for (const [target, tags, kind] of record.o || []) links.push([formSpelling, target, kind === 'alt' && !tags ? 'alternative' : tags, source, record.p])
    }
  }

  // The lemmas a link names: by key; in Arabic script the ones its spelling agrees with
  // (an annotated target names one word: صَنِمَ), else each of its part of speech.
  const targetsOf = (target, pos) => {
    const list = byKey.get(keyOf(target)) || []
    if (!arabic || list.length < 2) return list
    if (annotated(target)) {
      const exact = list.filter((lemma) => compareSpellings(target, lemma.spelling) === 'exact')
      if (exact.length) return exact
      return list.filter((lemma) => compareSpellings(target, lemma.spelling) !== 'conflict')
    }
    const samePos = list.filter((lemma) => lemma.pos.has(pos))
    return samePos.length ? samePos : list
  }
  // A word of its own named as another's form ("diminutive of Haus": Häuslein): a lemma of its
  // own, so its forms (Häusleins) are its, not Haus's. (Before the links are resolved.)
  for (const [form, , tags, source, pos] of links) {
    if (!wordOfItsOwn(cleanTags(tags), pos) || (byKey.get(keyOf(form)) || []).length) continue
    const own = lemmaFor({ w: arabic ? keyOf(form) : form, p: pos || 'noun', f: [] }, source)
    own.pos.add(pos || 'noun')
  }
  // A form's entry names its lemma; a form of a form is resolved one step, with both links' tags
  // (nuevísimos, masculine plural of nuevísimo, the superlative of nuevo: superlative masculine plural;
  // hablados: past participle masculine plural of hablar).
  const formTargets = new Map()
  for (const [form, target, tags] of links) {
    const key = keyOf(form)
    if (!byKey.has(key)) formTargets.set(key, [target, tags])
  }
  const bothTags = (first, second) => [...new Set(`${first || ''} ${second || ''}`.split(' ').filter(Boolean))].join(' ')
  let unresolved = 0
  for (const [form, target, linkTags, source, pos] of links) {
    let tags = linkTags
    let found = targetsOf(target, pos)
    if (!found.length && formTargets.has(keyOf(target))) {
      const [further, furtherTags] = formTargets.get(keyOf(target))
      // Either step a word of its own (Helferin, feminine of Helfer, the agent noun of helfen): not a form.
      if (wordOfItsOwn(cleanTags(furtherTags), pos) || wordOfItsOwn(cleanTags(linkTags), pos)) {
        ownWordsDropped++
        continue
      }
      found = targetsOf(further, pos)
      tags = bothTags(furtherTags, linkTags)
    }
    if (!found.length) {
      unresolved++
      continue
    }
    for (const lemma of found) addForm(lemma, form, tags, source, pos)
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

  // Romanian: a clitic (or să, nu) joined to a verb by a hyphen (s-a, m-am, l-am, mi-a, să-l) is a form of the
  // verb, not a word of its own: Wiktionary lists many as contractions, and some under the preposition a.
  let cliticsMoved = 0
  if (rules.romanian) {
    const CLITICS = new Set(['s', 'se', 'm', 'mă', 'ma', 'mi', 't', 'te', 'ți', 'ti', 'l', 'îl', 'il', 'le', 'i', 'îi', 'ii', 'v', 'vă', 'va', 'vi', 'n', 'ne', 'ni', 'o', 'să', 'sa', 'nu', 'și', 'si', 'ce', 'că', 'ca'])
    // A verb lemma that is another verb's form and has no forms but its contractions (Wiktionary's am, which
    // is avea's): folded into that verb.
    const formOfVerb = new Map()
    for (const lemma of lemmas.values()) {
      if (lemma.pos.has('verb')) for (const entry of lemma.forms.values()) if (!formOfVerb.has(entry.key)) formOfVerb.set(entry.key, lemma)
    }
    for (const [id, lemma] of [...lemmas]) {
      const into = lemma.pos.has('verb') ? formOfVerb.get(lemma.key) : null
      if (!into || into === lemma || [...lemma.forms.values()].some((entry) => !entry.key.includes('-') && !keyOf(entry.form).endsWith(lemma.key))) continue
      if (process.env.LEXICON_DEBUG_FOLD) console.error(`fold ${lemma.word} (${lemma.forms.size} forms) → ${into.word}`)
      for (const entry of lemma.forms.values()) for (const tags of entry.tags.size ? entry.tags : ['']) addForm(into, entry.form, tags, [...entry.sources][0] || 'w')
      lemmas.delete(id)
      byKey.set(lemma.key, (byKey.get(lemma.key) || []).filter((other) => other !== lemma))
      cliticsMoved++
    }
    const verbOf = new Map()
    for (const lemma of lemmas.values()) {
      if (!lemma.pos.has('verb')) continue
      for (const key of [lemma.key, ...[...lemma.forms.values()].map((entry) => entry.key)]) if (!verbOf.has(key)) verbOf.set(key, lemma)
    }
    const verbFor = (word) => {
      const parts = keyOf(word).split('-').filter(Boolean)
      const rest = parts.filter((part) => !CLITICS.has(part))
      return parts.length > 1 && rest.length === 1 ? verbOf.get(rest[0]) || null : null
    }
    const move = (verb, form, entryTags, sources) => {
      const tags = [...(entryTags || [])]
      for (const tag of tags.length ? tags : ['']) addForm(verb, form, tag, [...sources][0] || 'w')
      cliticsMoved++
    }
    for (const lemma of lemmas.values()) {
      for (const [id, entry] of [...lemma.forms]) {
        const verb = entry.key.includes('-') ? verbFor(entry.form) : null
        if (!verb || verb === lemma) continue
        lemma.forms.delete(id)
        move(verb, entry.form, entry.tags, entry.sources)
      }
    }
    for (const [id, lemma] of [...lemmas]) {
      if (!lemma.key.includes('-') || ![...lemma.pos].every((pos) => pos === 'contraction' || pos === 'verb')) continue
      const verb = verbFor(lemma.word)
      if (!verb || verb === lemma) continue
      move(verb, lemma.word, [], lemma.sources)
      for (const entry of lemma.forms.values()) move(verb, entry.form, entry.tags, entry.sources)
      lemmas.delete(id)
      byKey.set(lemma.key, (byKey.get(lemma.key) || []).filter((other) => other !== lemma))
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
    for (const entry of lemma.forms.values()) index(entry.key, lemma)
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
  const names = existsSync(namesFile) ? [...new Set(readFileSync(namesFile, 'utf8').split('\n').map((word) => keyOf(word)).filter(Boolean))].filter((key) => !byKey.has(key)).sort() : []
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
    // The word as a lemma (in Arabic script maybe several: علم) counts for itself, shared.
    const selves = found.filter((lemma) => lemma.key === keyOf(word))
    const share = selves.length ? selves : found
    for (const lemma of share) counts.set(lemma, (counts.get(lemma) || 0) + count / share.length)
  }
  // A written word's reading: a dictionary's most common one where it marks how common (JMdict's priorities: 来る
  // kuru, not kitaru), else the likeliest lemma's (the most counted; a form's entry counts as the word it names).
  // Japanese written in kana alone is read by the rules (romanize.mjs): kept only where they'd read it otherwise
  // (こんにちは konnichiwa), past two letters (not the particles' homographs: は ha "tooth").
  const roman = {}
  let readingsByRule = 0
  if (rules.readings) {
    // Each key's candidates: [reading, priority (a dictionary's marks), weight (the lemma's count), the lemma].
    const candidates = new Map()
    for (const [key, reading, lemma, target, , pri] of readings) {
      if (!key || !reading || /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Thai}]/u.test(reading)) continue
      const of = lemma || (target ? targetsOf(target, '')[0] : null)
      const list = candidates.get(key) || []
      list.push({ reading, pri, weight: (of ? counts.get(of) || 0 : 0) + (lemma ? 0.5 : 0), of })
      candidates.set(key, list)
    }
    const better = (a, b) => a.pri - b.pri || a.weight - b.weight
    // Two words of one lemma written alike (its key's lemma merges homographs: 降る furu and kudaru): the reading
    // sharing the most of the lemma's own, after the dictionaries' marks and the lemma's count (行って: 行く itte,
    // not 行う okonatte).
    const own = new Map()
    for (const [key, list] of candidates) own.set(key, list.reduce((best, item) => (better(item, best) > 0 ? item : best)).reading)
    const shared = (a, b) => { let n = 0; while (n < a.length && n < b.length && a[n] === b[n]) n++; return n }
    const weights = new Map()
    for (const [key, list] of candidates) {
      const score = (item) => [item.pri, item.weight, item.of && own.get(item.of.key) ? shared(item.reading, own.get(item.of.key)) : 0]
      const best = list.reduce((top, item) => {
        const [a, b] = [score(item), score(top)]
        return (a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) > 0 ? item : top
      })
      weights.set(key, [best.reading])
    }
    const KANA = /^[\p{Script=Hiragana}\p{Script=Katakana}ー]+$/u
    for (const [key, [reading]] of [...weights].sort((a, b) => a[0].localeCompare(b[0]))) {
      if (code === 'ja' && KANA.test(key)) {
        const plain = (text) => String(text || '').normalize('NFD').replace(/[\p{M}'\s-]/gu, '').toLowerCase()
        if ([...key].length <= 2 || plain(romanizeRule(key, 'ja')) === plain(reading)) { readingsByRule++; continue }
      }
      roman[key] = reading
    }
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
    rules: Object.fromEntries(['arabic', 'stress', 'romanian', 'fold', 'darija', 'unspaced', 'marks', 'persian'].filter((rule) => rules[rule]).map((rule) => [rule, true])),
    built: new Date().toISOString().slice(0, 10),
    license: 'CC BY-SA 4.0',
    sources: [...sourcesUsed].sort().map((source) => SOURCE_INFO[source]).concat(frequency.length ? [rules.frequency.length ? frequencyInfo(rules) : corpusInfo(rules)] : []),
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
      // The headword's own cells (Haus: nominative, accusative singular) first, so a lemma's forms are its
      // whole table; a reader takes a form spelled as the lemma for the lemma itself.
      if (lemma.selfTags.size) forms.unshift([lemma.spelling, [...lemma.selfTags].map(tagId)])
      const row = [lemma.word, [...lemma.pos].sort().join(' '), Math.round(counts.get(lemma) || 0), forms, [...lemma.sources].sort().join('')]
      // Arabic script: the vowelled headword (كَتَّبَ), when there is one.
      if (arabic && annotated(lemma.spelling)) row.push(lemma.spelling)
      return row
    })
  }
  net.tags = [...tagIndex.keys()]
  // Readings: a written word's key → its romanization (languages.mjs readings). words: more words to split a line
  // of an unspaced language by (net.mjs segment), those neither a lemma, a form nor read.
  if (rules.readings) net.roman = roman
  // counts: how often those words (and the read words that are no lemma's: さん, a suffix) are said, from the
  // frequency list, so a line is split by them as by the lemmas (ピーターさん: さん, not さ ん).
  if (rules.unspaced) {
    const lemmaKeys = new Set()
    for (const lemma of chosen) { lemmaKeys.add(lemma.key); for (const entry of lemma.forms.values()) lemmaKeys.add(entry.key) }
    const known = new Set([...lemmaKeys, ...Object.keys(roman)])
    if (segmentWords.size) net.words = [...segmentWords].filter((key) => key && !known.has(key)).sort()
    const said = new Map()
    for (const [word, count] of frequency) said.set(keyOf(word), (said.get(keyOf(word)) || 0) + count)
    const wordCounts = {}
    for (const key of [...Object.keys(roman), ...(net.words || [])].sort()) if (!lemmaKeys.has(key) && said.get(key)) wordCounts[key] = said.get(key)
    // An ending is split by before its pieces (ました, not ま した): as often as the most said lemma.
    const most = chosen.reduce((max, lemma) => Math.max(max, counts.get(lemma) || 0), 0)
    for (const key of joinWords) wordCounts[key] = Math.max(wordCounts[key] || 0, Math.round(most)) // a lemma's too (ました)
    if (Object.keys(wordCounts).length) net.counts = wordCounts
    if (joinWords.size) net.joins = [...joinWords].sort()
  }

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
  for (const lemma of chosen) for (const entry of lemma.forms.values()) formKeys.add(entry.key)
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
    ownWordsDropped,
    formsCleaned,
    cliticsMoved,
    sizeKB: Math.round(gz.length / 1024),
    readings: rules.readings ? Object.keys(roman).length : undefined,
    readingsLeftToRules: rules.readings ? readingsByRule : undefined,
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
