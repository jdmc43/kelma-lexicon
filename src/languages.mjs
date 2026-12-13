// The languages with a lemma net. `kaikki` is the language's name in Wiktextract's
// extracts of the English Wiktionary (kaikki.org); `frequency` names the
// FrequencyWords lists (OpenSubtitles 2018) whose counts rank the lemmas.
// `kelma` and `dialect` are the names Kelma's apps use. Rules (keys.mjs, net.mjs):
// stress (no stress marks), arabic (Arabic keys and clitics), romanian (ș ț), fold (find
// words written without diacritics), darija (a plural's ending written و or وa).
// base: a dialect's base language, its net's fallback (net.mjs withBase).
// notInFrequency: a language whose words fill this one's subtitle list by mistake
// (Ukrainian's list is full of Russian): left out when they aren't words of this one.

export const LANGUAGES = [
  { code: 'en', kelma: 'English', kaikki: 'English', frequency: ['en'] },
  { code: 'es', kelma: 'Spanish', kaikki: 'Spanish', frequency: ['es'] },
  { code: 'fr', kelma: 'French', kaikki: 'French', frequency: ['fr'] },
  { code: 'pt', kelma: 'Portuguese', kaikki: 'Portuguese', frequency: ['pt', 'pt_br'] },
  { code: 'it', kelma: 'Italian', kaikki: 'Italian', frequency: ['it'] },
  { code: 'de', kelma: 'German', kaikki: 'German', frequency: ['de'] },
  { code: 'nl', kelma: 'Dutch', kaikki: 'Dutch', frequency: ['nl'] },
  { code: 'sv', kelma: 'Swedish', kaikki: 'Swedish', frequency: ['sv'] },
  { code: 'da', kelma: 'Danish', kaikki: 'Danish', frequency: ['da'] },
  { code: 'nb', kelma: 'Norwegian', kaikki: 'Norwegian Bokmål', frequency: ['no'] },
  { code: 'ro', kelma: 'Romanian', kaikki: 'Romanian', frequency: ['ro'], romanian: true, fold: true },
  { code: 'ru', kelma: 'Russian', kaikki: 'Russian', frequency: ['ru'], stress: true },
  { code: 'uk', kelma: 'Ukrainian', kaikki: 'Ukrainian', frequency: ['uk'], stress: true, notInFrequency: 'ru' },
  { code: 'pl', kelma: 'Polish', kaikki: 'Polish', frequency: ['pl'] },
  { code: 'cs', kelma: 'Czech', kaikki: 'Czech', frequency: ['cs'] },
  { code: 'el', kelma: 'Greek', kaikki: 'Greek', frequency: ['el'] },
  { code: 'ar', kelma: 'Arabic', kaikki: 'Arabic', frequency: ['ar'], arabic: true },
  { code: 'ary', kelma: 'Arabic', dialect: 'Moroccan', kaikki: 'Moroccan Arabic', frequency: [], arabic: true, darija: true, base: 'ar' }
]

export function language(code) {
  const found = LANGUAGES.find((entry) => entry.code === code)
  if (!found) throw new Error(`No lemma net for "${code}". Known: ${LANGUAGES.map((entry) => entry.code).join(' ')}`)
  return found
}
