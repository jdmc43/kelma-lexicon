// The sentences of a course: Tatoeba's (or, for Darija, the Darija Open Dataset's), with an English translation, chosen
// so that the common words and every grammar point are met in short sentences.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { lineWords } from '@kelma/words'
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
    if (repeats(text)) continue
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
      // Words a point teaches itself (der, die, das) aren't words the sentence needs besides.
      const taught = new Set(found.flatMap((point) => point.taught))
      const words = lineWords(sentence.text, net).filter((_, at) => !taught.has(at)).map((word) => word.text).join(net.unspaced ? '\n' : ' ')
      if (taught.size) sentence.lemmas = lemmasOf(words, net).lemmas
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
  for (const sentence of enough) {
    if (chosen.size >= room) break
    if (sentence.lemmas.some((id) => frequent.has(id) && (met.get(id) || 0) < PER_LEMMA) && sentence.lemmas.every((id) => frequent.has(id)) && grammarFor(sentence).length) take(sentence)
  }
  for (const sentence of enough.slice(0, 60000)) {
    const uses = grammarFor(sentence)
    for (const id of uses) seen.set(id, (seen.get(id) || 0) + 1)
    if (chosen.size < MOST && uses.some((id) => (points.get(id) || 0) < PER_POINT)) take(sentence)
  }
  return { chosen: [...chosen.values()].sort((a, b) => b.least - a.least || a.size - b.size || a.id - b.id), seen }
}
