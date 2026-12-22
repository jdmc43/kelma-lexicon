// A short English meaning for each lemma, from the net's own sources: Wiktionary's first definition, the Darija Open
// Dataset's, CC-CEDICT's, JMdict's; shortened to what fits a card.
import fs from 'node:fs'
import zlib from 'node:zlib'
import checked from '../../courses/checked-meanings.mjs'

const readLines = function* (file) {
  if (!fs.existsSync(file)) return
  const bytes = fs.readFileSync(file)
  for (const line of (file.endsWith('.gz') ? zlib.gunzipSync(bytes) : bytes).toString('utf8').split('\n')) if (line) yield JSON.parse(line)
}

const POINTS_ELSEWHERE = /^(synonym|alternative|obsolete|archaic|dated|misspelling|abbreviation|initialism|clipping|contraction|ellipsis|eye dialect|pronunciation spelling|nonstandard|rare|superseded|inflection|plural|feminine|masculine|female equivalent|singular|past participle|used other than|only used in|this term needs|a surname)\b/i

const OFFENSIVE = /mongoloid|slur|nigg|fagg|darkie|gook|chink|kike|retard|whore|slut|cunt|fuck|shit|penis|vagina|masturbat|pussy|\bcock\b|sodomi/i

/** "to speak (to utter words); to talk, chat" → "to speak, to talk" */
export function shortMeaning(gloss) {
  // "female equivalent of Freund: female friend" → "female friend"; notes in brackets out, one inside another too, and
  // one cut off by the source's length limit.
  let text = String(gloss || '').replace(/^(?:female|male) equivalent of [^:]*:\s*/i, '')
  while (/[([{][^()[\]{}]*[)\]}]/.test(text)) text = text.replace(/\s*[([{][^()[\]{}]*[)\]}]/g, '')
  text = text.replace(/\s*[([{].*$/, '').replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim().replace(/[.:;,]+$/, '')
  if (!text || POINTS_ELSEWHERE.test(text) || OFFENSIVE.test(text)) return ''
  const parts = text.split(/\s*[;,/]\s*/).filter(Boolean)
  text = ''
  for (const part of parts) {
    if (text && (text + part).length > 34) break
    text = text ? `${text}, ${part}` : part
  }
  return text.length <= 70 ? text : ''
}

const bare = (word) => String(word || '').normalize('NFC').replace(/[\u064b-\u0650\u0652]$/u, '')

/** Map: lemma id → meaning, for the net's most frequent lemmas. */
export function meaningsFor(code, net, ids) {
  const byKey = new Map()
  const put = (word, pos, gloss, spelling = '') => {
    const meaning = shortMeaning(gloss)
    const key = net.keyOf(word)
    if (!meaning || !key) return
    const list = byKey.get(key)
    const entry = { pos, meaning, spelling: bare(spelling) }
    if (list) list.push(entry)
    else byKey.set(key, [entry])
  }
  // (The Darija dataset's meanings are its speakers' own: first.)
  for (const file of [`sources/${code}/doda.jsonl`, `sources/${code}/cedict.jsonl.gz`, `sources/${code}/cccanto.jsonl.gz`, `data/raw/${code}.wikt.jsonl.gz`, `sources/${code}/jmdict.jsonl.gz`, `sources/${code}/ai.jsonl`]) {
    for (const entry of readLines(file)) {
      if (entry.l === false || !entry.g) continue
      put(entry.w, entry.p, entry.g, (entry.f || []).find((form) => String(form[1]).split(' ').includes('canonical'))?.[0] || entry.w)
    }
  }
  // Written by a model from a sentence of the course, for words the sources define at length or not at all.
  const written = new Map([...readLines(`sources/${code}/meanings.jsonl`)].map(({ id, meaning }) => [id, meaning]))
  for (const [word, meaning] of Object.entries(checked[code] || {})) written.set(`${code}:${word}`, meaning)
  const out = new Map()
  for (const id of ids) {
    if (written.has(id)) {
      // ('': a name, or another word than the one looked up: no card, and not the dictionary's meaning either.)
      if (written.get(id)) out.set(id, written.get(id))
      continue
    }
    const lemma = net.lemma(id)
    if (!lemma) continue
    const entries = byKey.get(net.keyOf(lemma.lemma)) || []
    const parts = lemma.pos.split(' ')
    const spelled = entries.filter((entry) => entry.spelling === bare(lemma.spelling))
    const best = [spelled.find((entry) => parts.includes(entry.pos)), entries.find((entry) => parts.includes(entry.pos)), spelled[0], entries[0]].find(Boolean)
    if (best) out.set(id, best.meaning)
  }
  return out
}
