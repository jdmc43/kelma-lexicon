// Builds a language's course from its grammar description (courses/spec/<code>.mjs), its net and Tatoeba's sentences:
//   node scripts/build-course.mjs es [de …] | all
// → courses/<code>.json.gz (format: kelma-course, read by @kelma/words' course.mjs) and reports/<code>-course.json.
// Tatoeba's exports are kept in data/tatoeba (scripts/fetch-tatoeba.mjs); Darija's sentences in data/darija.
import fs from 'node:fs'
import zlib from 'node:zlib'
import { pathToFileURL } from 'node:url'
import { grammarOf, lemmasOf, loadCourse, loadNet, romanizeText, withBase, wordMatches } from '@kelma/words'
import { chooseSentences, readSentences } from './course/sentences.mjs'
import { english } from './course/english.mjs'
import { meaningsFor } from './course/meanings.mjs'

const NOT_SHOWN = new Set(['alternative', 'alt-of', 'archaic', 'obsolete', 'dated', 'rare', 'nonstandard', 'misspelling', 'colloquial', 'dialectal', 'regional', 'poetic', 'literary', 'uncommon', 'proscribed', 'pronunciation-spelling', 'with-voseo', 'negative', 'latin', 'Hindi', 'Cyrillic', 'Tajik', 'short-form', 'mediopassive', 'reflexive', 'apocopic', 'contraction', 'suffix', 'prefix', 'Brazil', 'Flanders', 'formal'])

const readNet = (code) => loadNet(JSON.parse(zlib.gunzipSync(fs.readFileSync(`nets/${code}.json.gz`))))
const nets = new Map()
export function netOf(code) {
  if (!nets.has(code)) nets.set(code, makeNet(code))
  return nets.get(code)
}
// The language's own lemmas, most frequent first (a card can be made for any of them).
const LEMMAS_WITH_MEANINGS = 12000
const frequentLemmas = (code) => {
  const seen = new Map()
  const { lemmas, language } = JSON.parse(zlib.gunzipSync(fs.readFileSync(`nets/${code}.json.gz`)))
  for (const [word, , , , , headword] of lemmas) seen.set(headword || word, (seen.get(headword || word) || 0) + 1)
  return lemmas.slice(0, LEMMAS_WITH_MEANINGS).map(([word, pos, , , , headword]) => `${language}:${headword || word}${seen.get(headword || word) > 1 ? `:${pos.split(' ')[0]}` : ''}`)
}
function makeNet(code) {
  const net = readNet(code)
  return net.base ? withBase(net, readNet(net.base.language)) : net
}

/** The lexicon's form of a verb for some tags: the plainest one (fewest other tags, no variant's). */
function formFor(lemma, wanted, refused, shape) {
  let best = null
  for (const { form, tags } of lemma.forms) {
    if (shape && !new RegExp(shape, 'u').test(form)) continue
    for (const tagging of tags) {
      const own = tagging.split(' ')
      if (!wanted.every((tag) => own.includes(tag)) || refused.some((tag) => own.includes(tag))) continue
      const variants = own.filter((tag) => NOT_SHOWN.has(tag) && !wanted.includes(tag)).length
      const score = variants * 100 + own.length
      if (!best || score < best.score) best = { form, score, variants }
    }
  }
  return best && best.variants === 0 ? best.form : null
}

/** A card's answer, then its English note: a line each, so a note under Arabic or Hebrew still reads left to right. */
function answerAndNote(back) {
  const [answer, ...note] = back.split('<br>')
  return `<div dir="auto">${answer}</div>${note.length ? `<div dir="ltr">${note.join('<br>')}</div>` : ''}`
}

function expand(code, spec, net, problems) {
  const lemmaId = (word) => {
    const id = word.includes(':') ? word : `${code}:${word}`
    if (net.lemma(id)) return [id]
    const hits = net.lookup(word).filter((hit) => hit.self || hit.lemma === word).map((hit) => hit.id)
    if (!hits.length) problems.push(`no lemma ${word}`)
    return hits
  }
  const matcherOf = (matcher) => {
    if (matcher.lemmas) return { l: matcher.lemmas.flatMap(lemmaId) }
    if (matcher.s) return { ...matcher, s: matcher.s.map(matcherOf) }
    if (matcher.w) return { w: [...new Set(matcher.w.map((word) => net.keyOf(word)))] }
    // (An infinitive is a noun too: hagamos, "let's do", isn't a noun's plural.)
    if (matcher.t && matcher.p && !matcher.p.includes('verb')) return { ...matcher, n: [...new Set([...(matcher.n || []), 'first-person', 'second-person', 'third-person'])] }
    return matcher
  }
  const lemmasOfVerbs = (list) => list.map(([word, gloss]) => ({ word, gloss, lemma: net.lemma(word.includes(':') ? word : lemmaId(word)[0]) })).filter((verb) => verb.lemma)
  const usual = lemmasOfVerbs(spec.verbs || [])
  const grammar = []
  for (const entry of spec.points) {
    if (entry.kind === 'point') {
      grammar.push({ id: `${code}:g:${entry.id}`, title: entry.title, front: entry.front, back: entry.back, match: entry.match.map(matcherOf) })
      continue
    }
    const verbs = entry.verbs ? lemmasOfVerbs(entry.verbs) : usual
    for (const [cell, person] of Object.entries(entry.cells || { '': { t: [], en: 'I' } })) {
      const wanted = [...entry.t, ...person.t]
      const refused = [...entry.n, ...(person.n || [])]
      const shown = verbs.map((verb) => ({ ...verb, form: formFor(verb.lemma, wanted, refused, entry.shape) || (person.also ? formFor(verb.lemma, [...entry.t, ...person.also], refused, entry.shape) : null) })).filter((verb) => verb.form)
      if (!shown.length) {
        problems.push(`${entry.id} ${cell}: no example form`)
        continue
      }
      const pronoun = entry.pronouns[cell]
      grammar.push({
        id: `${code}:g:${entry.id}${cell ? `-${cell}` : ''}`,
        group: entry.id,
        // (A tense's one card competes with the persons' for a word that can be either.)
        cell: cell || entry.id,
        title: cell ? `${entry.title}: ${pronoun || person.en}` : entry.title,
        front: `${shown.map((verb) => english(entry.en, person.en, verb.gloss)).join(', ')}<br><small>${shown.map((verb) => verb.lemma.spelling || verb.word).join(', ')} · ${entry.title.toLowerCase()}</small>`,
        back: `${shown.map((verb) => verb.form).join(', ')}<br>${cell && pronoun ? `${entry.title}, ${pronoun}. ` : ''}${entry.use}`,
        // (also: another cell's tags, when the two are always written alike: Darija's you, to a man, and she.)
        match: entry.match && !cell ? entry.match.map(matcherOf) : [person.t, ...(person.also ? [person.also] : [])].map((tags) => ({ t: [...entry.t, ...tags], ...(refused.length ? { n: refused } : {}), p: entry.pos || ['verb'] }))
      })
    }
  }
  return grammar
}

export async function buildCourse(code) {
  const spec = (await import(pathToFileURL(`courses/spec/${code}.mjs`))).default
  const net = netOf(code)
  if (spec.verbless) net.verbless = true
  const problems = []
  const grammar = expand(code, spec, net, problems).map((entry) => ({ ...entry, back: answerAndNote(entry.back) }))
  const pronouns = Object.fromEntries(Object.entries(spec.cues || {}).map(([word, cell]) => [net.keyOf(word), cell]))
  const base = { format: 'kelma-course', version: 1, language: code, pronouns, grammar, lemmas: [], sentences: [] }
  const course = loadCourse(base)
  const all = readSentences(code, spec)
  const { chosen, seen } = chooseSentences(all, { net, course, grammarOf, lemmasOf })
  const lemmas = [...new Set(chosen.flatMap((sentence) => sentence.lemmas))]
  const lemmaAt = new Map(lemmas.map((id, at) => [id, at]))
  const grammarAt = new Map(grammar.map((entry, at) => [entry.id, at]))
  const frequent = frequentLemmas(code)
  const meanings = meaningsFor(code, net, [...new Set([...frequent, ...lemmas])])
  if (process.env.COURSE_WANTED) wantMeanings(code, chosen, meanings, net)
  const out = {
    ...base,
    license: 'CC BY-SA 4.0 (forms: Wiktionary); sentences CC BY 2.0 FR (Tatoeba)',
    credits: spec.credits || ['Sentences: Tatoeba’s contributors, CC BY 2.0 FR (tatoeba.org)', 'Forms: Wiktionary’s contributors, CC BY-SA 4.0'],
    source: spec.credits ? '' : 'https://tatoeba.org/sentences/show/',
    built: new Date().toISOString().slice(0, 10),
    lemmas,
    // [lemma id, meaning], most frequent first (a dialect's has its base language's lemmas too).
    meanings: [...meanings],
    sentences: chosen.map((sentence) => [sentence.id, sentence.text, sentence.english, sentence.lemmas.map((id) => lemmaAt.get(id)), sentence.grammar.map((id) => grammarAt.get(id)), sentence.roman || romanFor(sentence.text, code, net)])
  }
  fs.mkdirSync('courses', { recursive: true })
  const bytes = zlib.gzipSync(JSON.stringify(out), { level: 9 })
  fs.writeFileSync(`courses/${code}.json.gz`, bytes)
  const uses = new Map(grammar.map((entry) => [entry.id, 0]))
  for (const sentence of chosen) for (const id of sentence.grammar) uses.set(id, uses.get(id) + 1)
  const report = {
    language: code, grammar: grammar.length, sentences: chosen.length, considered: all.length, lemmas: lemmas.length, meanings: meanings.size, meaningless: lemmas.filter((id) => !meanings.has(id)).length, bytes: bytes.length,
    unseen: grammar.filter((entry) => !seen.get(entry.id)).map((entry) => entry.id), rare: [...uses].filter(([id, count]) => count < 3 && seen.get(id)).map(([id, count]) => `${id} ${count}`), problems
  }
  fs.writeFileSync(`reports/${code}-course.json`, `${JSON.stringify(report, null, 2)}\n`)
  return { out, report }
}

// The commonest words' dictionary definitions are the least like a card's (sein: "forms the perfect of certain verbs").
const COMMON = 800
/**
 * The course's words without a meaning, and its commonest ones (COURSE_WANTED=all: also those written before), each with
 * a sentence it is in: for fill-meanings.mjs.
 */
function wantMeanings(code, chosen, meanings, net) {
  const wanted = new Map()
  const written = new Set(process.env.COURSE_WANTED !== 'all' && fs.existsSync(`sources/${code}/meanings.jsonl`) ? fs.readFileSync(`sources/${code}/meanings.jsonl`, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line).id) : [])
  const common = new Set([...new Set(chosen.flatMap((sentence) => sentence.lemmas))].sort((a, b) => (net.lemma(b)?.count || 0) - (net.lemma(a)?.count || 0)).slice(0, COMMON))
  for (const { text, english: said, lemmas } of chosen) for (const id of lemmas) if ((!meanings.has(id) || (common.has(id) && !written.has(id))) && !wanted.has(id)) wanted.set(id, { id, word: net.lemma(id).spelling || net.lemma(id).lemma, pos: net.lemma(id).pos, text, english: said })
  fs.mkdirSync('data/course', { recursive: true })
  fs.writeFileSync(`data/course/${code}.wanted.json`, JSON.stringify([...wanted.values()]))
}

/** A line in Latin letters, for a language in another script ('' when it can't be read whole). */
function romanFor(text, code, net) {
  if (/^[^\p{L}]*\p{Script=Latin}/u.test(text)) return ''
  const { parts, line } = romanizeText(text, code, net)
  return parts.every((part) => !part.word || part.roman) ? line : ''
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const asked = process.argv.slice(2)
  const codes = asked[0] === 'all' ? fs.readdirSync('courses/spec').filter((name) => name !== 'kit.mjs').map((name) => name.replace('.mjs', '')) : asked
  for (const code of codes) {
    const { report } = await buildCourse(code)
    console.log(`${code}: ${report.grammar} points, ${report.sentences} sentences of ${report.considered}, ${report.lemmas} lemmas (${report.meaningless} without a meaning), ${report.meanings} meanings, ${(report.bytes / 1024).toFixed(0)} KB; unseen ${report.unseen.length}; rare ${report.rare.length}; ${report.problems.length} problems`)
    if (report.unseen.length) console.log(`   unseen: ${report.unseen.join(' ')}`)
    for (const problem of report.problems) console.log(`   ! ${problem}`)
  }
}
