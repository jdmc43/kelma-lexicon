// Reading a lemma net: which lemmas a written word can be, and a lemma's forms.
//   const net = loadNet(JSON.parse(gunzip(bytes)))
//   net.lookup('Häusern') → [{ lemma: 'Haus', pos: 'noun', tags: ['dative plural'], self: false, … }]
// A word is found as written (its key), else by the language's fallbacks: ё as е
// (Russian), without diacritics (Romanian), without Arabic clitics (Kelma's rules,
// known-word-keys.js), or by the parts of a hyphenated word (Romanian s-a, mi-a).
//
// Every answer says how sure it is (confidence, 0–1): how reliable the source of the
// link is (Wiktionary, the Darija Open Dataset, AI), how the word was found (as written,
// or by a fallback), and, when the word can be several lemmas, how often each is meant
// (their frequency). A dialect's net falls back on its base language's
// (withBase: Darija on Modern Standard Arabic), whose answers count less (the base's
// factor, measured per dialect: see the README).
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { alternateKey, foldKey, wordKey } from './keys.mjs'
import { arabicBases } from './known-word-keys.js'

// How often a link from each source is right: Wiktionary; the Darija Open Dataset;
// AI (tables written or transliterated by a model, checked against Wiktionary: 92–93%
// of cells agree). A link with several sources counts as its most reliable one.
export const SOURCE_RELIABILITY = { w: 0.97, d: 0.95, a: 0.9 }
// How a word was found: as written, ё as е, without diacritics, without clitics, by a part.
export const PATH_FACTOR = { '': 1, alternate: 0.97, folded: 0.85, clitics: 0.85, part: 0.75 }
const reliability = (sources) => Math.max(0, ...[...String(sources || 'w')].map((source) => SOURCE_RELIABILITY[source] || 0.8))
const round = (value) => Math.round(value * 100) / 100

export function loadNet(net) {
  const rules = net.rules || {}
  const keyOf = (word) => wordKey(word, rules)
  const lemmas = net.lemmas.map(([word, pos, count, forms, sources], index) => ({ index, word, key: keyOf(word), pos, count, forms, sources }))
  // A form's link: its row's sources (third cell) or Wiktionary's.
  const exact = new Map()
  const folded = rules.fold ? new Map() : null
  const put = (map, key, lemma, tags, sources) => {
    if (!key) return
    let list = map.get(key)
    if (!list) map.set(key, (list = []))
    const had = list.find((hit) => hit.lemma === lemma)
    if (!had) list.push({ lemma, tags, reliability: reliability(sources) })
    else {
      if (tags && had.tags) had.tags = [...new Set([...had.tags, ...tags])]
      had.reliability = Math.max(had.reliability, reliability(sources))
    }
  }
  for (const lemma of lemmas) {
    put(exact, lemma.key, lemma, null, lemma.sources)
    if (folded) put(folded, foldKey(lemma.key), lemma, null, lemma.sources)
    for (const [form, tagIds, sources] of lemma.forms) {
      const key = keyOf(form)
      put(exact, key, lemma, tagIds, sources || 'w')
      if (folded) put(folded, foldKey(key), lemma, tagIds, sources || 'w')
    }
  }
  const direct = (key) => exact.get(key) || null
  const viaAlternate = (key) => {
    const alternate = alternateKey(key, rules)
    return (alternate && exact.get(alternate)) || null
  }
  // The word itself as a lemma first, then the lemmas it is a form of, most frequent first.
  // Confidence: the link's reliability × how it was found × the lemma's share of the
  // word's candidates (by frequency, smoothed).
  const shape = (hits, key, via) => {
    const total = hits.reduce((sum, hit) => sum + hit.lemma.count + 1, 0)
    return hits
      .map(({ lemma, tags, reliability: sure }) => ({
        lemma: lemma.word,
        pos: lemma.pos,
        count: lemma.count,
        self: lemma.key === key,
        tags: (tags || []).map((id) => net.tags[id]).filter(Boolean),
        via,
        from: net.language,
        confidence: round(sure * PATH_FACTOR[via] * (hits.length > 1 ? (lemma.count + 1) / total : 1))
      }))
      .sort((a, b) => Number(b.self) - Number(a.self) || b.confidence - a.confidence || b.count - a.count)
  }

  function lookup(word) {
    const key = keyOf(word)
    if (!key) return []
    let hits = direct(key)
    if (hits) return shape(hits, key, '')
    if ((hits = viaAlternate(key))) return shape(hits, key, 'alternate')
    if (folded && (hits = folded.get(foldKey(key)))) return shape(hits, key, 'folded')
    if (rules.arabic) {
      for (const base of arabicBases(word).slice(1)) if ((hits = direct(base))) return shape(hits, base, 'clitics')
    }
    if (key.includes('-')) {
      const parts = key.split('-').filter((part) => part.length > 1).sort((a, b) => b.length - a.length)
      for (const part of parts) if ((hits = direct(part) || (folded && folded.get(foldKey(part))))) return shape(hits, part, 'part')
    }
    return []
  }

  function formsOf(word) {
    const key = keyOf(word)
    return lemmas.filter((lemma) => lemma.key === key).flatMap((lemma) => lemma.forms.map(([form, tagIds]) => ({ form, tags: tagIds.map((id) => net.tags[id]).filter(Boolean) })))
  }

  const names = new Set(net.names || [])
  return {
    language: net.language,
    base: net.base || null,
    lemmaCount: lemmas.length,
    /** A frequent name (a person, a place, a brand): no word to learn. */
    isName: (word) => names.has(keyOf(word)),
    lookup,
    formsOf,
    /** The word's most likely lemma ('' when the net doesn't know it). */
    lemmaOf: (word) => lookup(word)[0]?.lemma || ''
  }
}

export function readNet(file) {
  return loadNet(JSON.parse(gunzipSync(readFileSync(file)).toString('utf8')))
}

/**
 * A dialect's net with its base language's behind it: a word the dialect's net knows
 * as written is answered from it alone; otherwise the base's answers follow the
 * dialect's own (found by a fallback, if any), their confidence times the base's
 * factor (net.base.confidence: how often a base-language lemma is right for a word of
 * the dialect).
 * @param {ReturnType<typeof loadNet>} dialect
 * @param {ReturnType<typeof loadNet>} base
 */
export function withBase(dialect, base) {
  const factor = dialect.base?.confidence ?? 0.5
  const lookup = (word) => {
    const own = dialect.lookup(word)
    if (own.some((hit) => hit.via === '')) return own
    const seen = new Set(own.map((hit) => hit.lemma))
    const fallback = base.lookup(word)
      .filter((hit) => !seen.has(hit.lemma))
      .map((hit) => ({ ...hit, confidence: round(hit.confidence * factor) }))
    return [...own, ...fallback].sort((a, b) => b.confidence - a.confidence)
  }
  return {
    ...dialect,
    lookup,
    formsOf: (word) => {
      const own = dialect.formsOf(word)
      return own.length ? own : base.formsOf(word)
    },
    lemmaOf: (word) => lookup(word)[0]?.lemma || ''
  }
}
