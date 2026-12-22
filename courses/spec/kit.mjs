// What a language's grammar description (courses/spec/<code>.mjs) is written with. The example forms on the cards are
// the lexicon's own: a description names the verbs and the cells, build-course.mjs looks the forms up.

/** Persons as cells: their tags in the lexicon, and the English subject of the example. */
export const PERSONS = {
  '1sg': { t: ['first-person', 'singular'], en: 'I' },
  '2sg': { t: ['second-person', 'singular'], en: 'you' },
  '3sg': { t: ['third-person', 'singular'], en: 'he/she' },
  '1pl': { t: ['first-person', 'plural'], en: 'we' },
  '2pl': { t: ['second-person', 'plural'], en: 'you all' },
  '3pl': { t: ['third-person', 'plural'], en: 'they' }
}
/** Persons whose second and third are said to a man or a woman, of him or of her (Arabic, Hebrew). */
export const SEMITIC = {
  '1sg': { t: ['first-person', 'singular'], en: 'I' },
  '2msg': { t: ['second-person', 'singular', 'masculine'], en: 'you (to a man)' },
  '2fsg': { t: ['second-person', 'singular', 'feminine'], en: 'you (to a woman)' },
  '3msg': { t: ['third-person', 'singular', 'masculine'], en: 'he' },
  '3fsg': { t: ['third-person', 'singular', 'feminine'], en: 'she' },
  '1pl': { t: ['first-person', 'plural'], en: 'we' },
  '2pl': { t: ['second-person', 'plural'], en: 'you all' },
  '3pl': { t: ['third-person', 'plural'], en: 'they' }
}
/** A past that shows gender and number instead of persons (Russian, Ukrainian; Czech's participle). */
export const GENDERS = {
  m: { t: ['masculine', 'singular'], en: 'he' },
  f: { t: ['feminine', 'singular'], en: 'she' },
  n: { t: ['neuter', 'singular'], en: 'it' },
  pl: { t: ['plural'], en: 'they' }
}
export const only = (cells, ...keys) => Object.fromEntries(keys.map((key) => [key, cells[key]]))

/**
 * A verb's tense: one card per cell, or one card (cells: null).
 * shape: what an example form looks like (a pattern), where the lexicon also has rarer ones; verbs: its own example verbs ([headword, English]), else the language's; use: what the tense is for; t, n: its tags; en: how English says it (build-course.mjs's english()).
 */
export const tense = (id, title, { t, n = [], cells = PERSONS, en, use, pronouns = {}, match = null, verbs = null, shape = null }) =>
  ({ kind: 'tense', id, title, t, n, cells, en, use, pronouns, match, verbs, shape })

/** A point with its card written out: front asks, back answers. match: any of these matchers. */
export const point = (id, title, front, back, ...match) => ({ kind: 'point', id, title, front, back, match })

/** One of these words as written. */
export const w = (...words) => ({ w: words.flatMap((word) => word.split(' ')) })
/**
 * A word with all these tags (one string, by spaces); not: tags it must not have; pos: its part of speech;
 * every: all it can be has them (a noun that is only ever a genitive here).
 */
export const t = (tags, { not = '', pos = '', every = false } = {}) => ({ ...(every ? { e: 1 } : {}),  t: tags.split(' ').filter(Boolean), ...(not ? { n: not.split(' ') } : {}), ...(pos ? { p: pos.split(' ') } : {}) })
/** A form of one of these words (headwords: the lexicon's lemma). */
export const l = (...lemmas) => ({ lemmas })
export const pos = (...parts) => ({ p: parts })
/** These, in order, with at most gap words between two. */
export const s = (gap, ...parts) => ({ s: parts, g: gap })
/** The text (lower case) against a pattern; ‹ and › are a word's start and end, in any script (\b knows Latin's only). */
export const r = (pattern) => ({ r: pattern.replaceAll('‹', '(?<![\\p{L}\\p{M}])').replaceAll('›', '(?![\\p{L}\\p{M}])') })
/** A matcher that counts only in a text without a verb. */
export const verbless = (matcher) => ({ ...matcher, v: 0 })
