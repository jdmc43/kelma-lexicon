// The sentences of a course: Tatoeba's (or, for Darija, the Darija Open Dataset's), with an English translation, chosen
// so that the common words and every grammar point are met in short sentences.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { likeliest, lineWords } from '@kelma/words'
import { LEFT_OUT } from './words.mjs'

export const MOST = 5000
const PER_LEMMA = 2
const PER_POINT = 25
const LEMMAS = 4000

const lines = (file) => (fs.existsSync(file) ? execFileSync('bunzip2', ['-c', file], { maxBuffer: 4e9 }).toString().split('\n') : [])
let englishById = null
const englishSentences = () => (englishById ||= new Map(lines('data/tatoeba/eng.sentences.tsv.bz2').map((line) => line.split('\t')).map(([id, , text]) => [id, text])))

/** [{ id, text, english, native }] */
export function readSentences(code, spec) {
  if (spec.sentences) return spec.sentences()
  const english = englishSentences()
  const natives = new Set(fs.existsSync(`data/tatoeba/${code}.native.txt`) ? fs.readFileSync(`data/tatoeba/${code}.native.txt`, 'utf8').split('\n') : [])
  const translated = new Map()
  for (const line of lines(`data/tatoeba/${code}.links.tsv.bz2`)) {
    const [from, to] = line.split('\t')
    const text = english.get(to)
    // Of several translations, the shortest is the plainest.
    if (text && (!translated.has(from) || text.length < translated.get(from).length)) translated.set(from, text)
  }
  return lines(`data/tatoeba/${code}.sentences.tsv.bz2`).flatMap((line) => {
    const [id, , text] = line.split('\t')
    return translated.has(id) ? [{ id: Number(id), text, english: translated.get(id), native: natives.has(id) }] : []
  })
}

// German as it was spelled before 1996 (daß, muß): not how it is learned now.
const OLD_GERMAN = /(^|[^\p{L}])(daß|muß|mußt|mußte\p{L}*|müßt\p{L}*|läßt|laß|laßt|wußt\p{L}*|gewußt|wüßt\p{L}*|bewußt\p{L}*|bißchen|iß|ißt|vergiß|vergißt|paßt\p{L}*|haßt\p{L}*|faßt\p{L}*|küßt\p{L}*|naß|kuß|fluß|schluß|haß|schloß|einfluß|prozeß|entschluß|gewiß)(?![\p{L}])/iu

/** "Tom ist Tom.", "Ich bin, was ich bin.": up to five words, one of them twice, says little to someone learning. */
export function repeats(text) {
  const words = text.toLowerCase().match(/[\p{L}\p{M}'’]+/gu) || []
  return words.length <= 5 && new Set(words).size < words.length
}

/**
 * Short sentences (three words at least, using some grammar point) whose every word the lexicon knows; first those that teach the commonest words not met yet
 * (PER_LEMMA each), then enough for each grammar point; easiest first.
 */
export function chooseSentences(all, { net, course, grammarOf, lemmasOf }) {
  const longest = net.unspaced ? 22 : 10
  const texts = new Set()
  const fit = []
  const counts = new Map()
  const countOf = (id) => {
    if (!counts.has(id)) counts.set(id, net.lemma(id)?.count || 0)
    return counts.get(id)
  }
  // A whole sentence has a verb (Arabic's and Russian's "to be" is left out: any two words do).
  const isVerb = (id) => net.verbless || /\bverb\b/.test(net.lemma(id)?.pos || '')
  for (const sentence of all) {
    const text = sentence.text.trim()
    const size = net.unspaced ? [...text].length : text.split(/\s+/).length
    if (size < (net.unspaced ? 4 : 3) || size > longest || texts.has(text) || LEFT_OUT.test(sentence.english) || /[0-9０-９×＝=+%"“”«»()\[\]…]|\.\.\./.test(text)) continue
    if (repeats(text) || (course.language === 'de' && OLD_GERMAN.test(text))) continue
    texts.add(text)
    const { lemmas, unknown } = lemmasOf(text, net)
    if (unknown.length || !lemmas.length || !lemmas.some(isVerb)) continue
    // The rarest word decides how hard it is.
    fit.push({ ...sentence, text, lemmas, size, least: Math.min(...lemmas.map(countOf)) })
  }
  fit.sort((a, b) => Number(b.native) - Number(a.native) || b.least - a.least || a.size - b.size || a.id - b.id)
  const enough = fit.filter((sentence) => sentence.native).length >= 20000 ? fit.filter((sentence) => sentence.native) : fit
  enough.sort((a, b) => b.least - a.least || a.size - b.size || a.id - b.id)
  const met = new Map()
  const points = new Map()
  const seen = new Map()
  const chosen = new Map()
  const grammar = new Map()
  const grammarFor = (sentence) => {
    if (!grammar.has(sentence.id)) {
      const found = grammarOf(sentence.text, { net, course })
      grammar.set(sentence.id, found.map((point) => point.id))
      sentence.unexplained = unexplained(sentence.text, found, net, course)
      // Words a point teaches itself (der, die, das) aren't words the sentence needs besides.
      const taught = new Set(found.flatMap((point) => point.taught))
      const words = lineWords(sentence.text, net).filter((_, at) => !taught.has(at)).map((word) => word.text).join(net.unspaced ? '\n' : ' ')
      if (taught.size) {
        const needed = lemmasOf(words, net).lemmas
        // (Taught by grammar cards: no sentences are looked for to teach them, or every one with "the" would do.)
        for (const id of sentence.lemmas) if (!needed.includes(id)) met.set(id, PER_LEMMA)
        sentence.lemmas = needed
      }
    }
    return grammar.get(sentence.id)
  }
  const take = (sentence) => {
    if (chosen.has(sentence.id)) return
    chosen.set(sentence.id, { ...sentence, grammar: grammarFor(sentence) })
    for (const id of sentence.lemmas) met.set(id, (met.get(id) || 0) + 1)
    for (const id of grammarFor(sentence)) points.set(id, (points.get(id) || 0) + 1)
  }
  const frequent = new Set([...new Set(enough.flatMap((sentence) => sentence.lemmas))].sort((a, b) => countOf(b) - countOf(a)).slice(0, LEMMAS))
  const room = Math.floor(MOST * 0.8)
  const teaches = (sentence) => sentence.lemmas.some((id) => frequent.has(id) && (met.get(id) || 0) < PER_LEMMA)
  for (const sentence of enough) {
    if (chosen.size >= room) break
    if (teaches(sentence) && sentence.lemmas.every((id) => frequent.has(id)) && grammarFor(sentence).length && teaches(sentence)) take(sentence)
  }
  for (const sentence of enough.slice(0, 60000)) {
    const uses = grammarFor(sentence)
    for (const id of uses) seen.set(id, (seen.get(id) || 0) + 1)
    if (chosen.size < MOST && uses.some((id) => (points.get(id) || 0) < PER_POINT)) take(sentence)
  }
  return { chosen: inTeachingOrder([...chosen.values()], course, countOf), seen }
}

// The words met by the time every grammar point has been.
const WORDS_WITH_GRAMMAR = 1500

// A verb in a form no point explains (Hagámoslo) isn't for a first lesson, nor one that can be read as several (Viens ici).
const UNEXPLAINED = 0.8
const UNSURE = 0.5
function unexplained(text, found, net, course) {
  // A plural or a gender says nothing about a verb's form, and "to have: avoir" doesn't explain eu.
  const explains = (point, index) => point.words.includes(index) && !point.taught.includes(index) &&
    (course.point(point.id).cell || course.point(point.id).match.some((matcher) => !matcher.t && !matcher.n))
  let at = 0
  lineWords(text, net).forEach((word, index) => {
    const hit = likeliest(word.text, net)
    // (Qu'allez-vous is read as vous.)
    if (hit && /\p{L}-\p{L}/u.test(word.text) && net.keyOf(hit.lemma).length * 2 < net.keyOf(word.text).length) at = UNEXPLAINED
    if (!hit || !/\bverb\b/.test(hit.pos || '') || net.keyOf(word.text) === net.keyOf(hit.lemma)) return
    const points = found.filter((point) => explains(point, index))
    at = Math.max(at, !points.length ? UNEXPLAINED : points.some((point) => point.sure) ? 0 : UNSURE)
  })
  return at
}

/**
 * From the first lesson on: a sentence comes where its hardest grammar point (the course lists them in teaching order) or
 * its rarest word would, whichever is later, so grammar and words advance together.
 */
export function inTeachingOrder(sentences, course, countOf) {
  const ranks = new Map([...new Set(sentences.flatMap((sentence) => sentence.lemmas))].sort((a, b) => countOf(b) - countOf(a)).map((id, at) => [id, at]))
  const places = new Map(course.grammar.map((point, at) => [point.id, at / course.grammar.length]))
  const place = (sentence) => Math.max(sentence.unexplained || 0, ...sentence.grammar.map((id) => places.get(id) ?? 0), ...sentence.lemmas.map((id) => ranks.get(id) / WORDS_WITH_GRAMMAR))
  return sentences.map((sentence) => ({ sentence, at: place(sentence) })).sort((a, b) => a.at - b.at || a.sentence.size - b.sentence.size || a.sentence.id - b.sentence.id).map(({ sentence }) => sentence)
}
