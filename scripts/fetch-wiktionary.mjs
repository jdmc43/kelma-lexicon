// Streams a language's Wiktextract extract (kaikki.org, from the English Wiktionary)
// and keeps what the lemma nets need, one compact line per entry:
//   { w: word, p: part of speech, l: whether it is a lemma (a sense of its own),
//     f: [[form, tags]] (its inflection table), o: [[word, tags, 'form'|'alt']] (it is a
//     form or another spelling of that word), g: its first gloss, r: its romanization }
// The dump itself is never stored (the English one is 3 GB).
//   node scripts/fetch-wiktionary.mjs de fr …   (or: all)
import { createWriteStream, renameSync, statSync } from 'node:fs'
import { createGzip } from 'node:zlib'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'
import { LANGUAGES, language } from '../src/languages.mjs'

// Not words a learner studies.
const SKIP_POS = new Set(['name', 'character', 'symbol', 'punct', 'prefix', 'suffix', 'infix', 'interfix', 'circumfix', 'affix', 'combining_form', 'root', 'romanization', 'phrase', 'proverb', 'prep_phrase', 'abbrev'])
// Table cells that aren't forms of the word: the table's own labels, its template, the
// auxiliary a verb takes (German "haben"), Wiktionary's parse errors, romanizations.
const SKIP_FORM_TAGS = new Set(['table-tags', 'inflection-template', 'class', 'auxiliary', 'romanization', 'transliteration', 'error-unrecognized-form', 'error-unknown-tag', 'multiword-construction'])
// Tags that say nothing about the form.
const NOISE_TAGS = new Set(['form-of', 'includes-article', 'without-article', 'with-article'])

const tagsOf = (tags) => (tags || []).filter((tag) => !NOISE_TAGS.has(tag))
const oneWord = (text) => typeof text === 'string' && text.trim() && !/\s/u.test(text.trim()) && !/^[-–—‑]+$/u.test(text.trim())
// IPA that Wiktextract keeps among a word's forms (tasˤ.na.miː.na).
const IPA = /[./ˈˌːˤ]/u

export function compact(entry) {
  const word = String(entry.word || '').trim()
  if (!oneWord(word) || SKIP_POS.has(entry.pos)) return null
  const forms = []
  let romanization = ''
  for (const form of entry.forms || []) {
    const tags = form.tags || []
    if (tags.includes('romanization') && !romanization) romanization = String(form.form || '').trim()
    if (!oneWord(form.form) || IPA.test(form.form) || tags.some((tag) => SKIP_FORM_TAGS.has(tag))) continue
    forms.push([form.form.trim(), tagsOf(tags).join(' ')])
  }
  const links = []
  let lemma = false
  let gloss = ''
  // A form's own entry made by a "… form" template (Arabic's ar-verb form): Wiktextract
  // leaves its sense without a gloss; the template's text names the lemma ("… of صَنِمَ (ṣanima)").
  const formTemplates = (entry.head_templates || []).filter((template) => / form$/.test(String(template.name || '')))
  for (const template of formTemplates) {
    for (const line of String(template.expansion || '').split('\n')) {
      const match = /^#+\s*(?:[^:#]*:\s*)?(.*?)\bof\s+([^\s():]+)\s*\(/u.exec(line)
      if (match && oneWord(match[2])) links.push([match[2], match[1].replace(/^inflection\s*$/u, '').trim(), 'form'])
    }
  }
  for (const sense of entry.senses || []) {
    const targets = [...(sense.form_of || []).map((target) => [target, 'form']), ...(sense.alt_of || []).map((target) => [target, 'alt'])]
    for (const [target, kind] of targets) if (oneWord(target?.word)) links.push([target.word.trim(), tagsOf(sense.tags).join(' '), kind])
    const tags = sense.tags || []
    // A sense of its own; one without a gloss counts too (Wiktionary has verbs with a
    // table and no definition yet), unless the entry is a form's.
    if (!targets.length && !tags.includes('form-of') && !formTemplates.length && ((sense.glosses || []).length || tags.includes('no-gloss'))) {
      lemma = true
      if (!gloss && (sense.glosses || []).length) gloss = String(sense.glosses[0]).slice(0, 120)
    }
  }
  if (!lemma && !links.length) return null
  const out = { w: word, p: entry.pos, l: lemma }
  if (forms.length) out.f = forms
  if (links.length) out.o = links
  if (gloss) out.g = gloss
  if (romanization) out.r = romanization
  return out
}

export function kaikkiUrl(name) {
  const file = name.replace(/\s+/g, '')
  return `https://kaikki.org/dictionary/${encodeURIComponent(name)}/kaikki.org-dictionary-${encodeURIComponent(file)}.jsonl`
}

async function* lines(stream) {
  let rest = ''
  for await (const chunk of stream) {
    rest += chunk
    let at
    while ((at = rest.indexOf('\n')) >= 0) {
      yield rest.slice(0, at)
      rest = rest.slice(at + 1)
    }
  }
  if (rest) yield rest
}

async function fetchLanguage(code) {
  const { kaikki } = language(code)
  const out = new URL(`../data/raw/${code}.wikt.jsonl.gz`, import.meta.url).pathname
  const response = await fetch(kaikkiUrl(kaikki))
  if (!response.ok) throw new Error(`${code}: kaikki.org answered ${response.status}`)
  const total = Number(response.headers.get('content-length')) || 0
  let bytes = 0
  let entries = 0
  let kept = 0
  const started = Date.now()
  const counted = response.body.pipeThrough(new TransformStream({ transform(chunk, controller) { bytes += chunk.byteLength; controller.enqueue(chunk) } }))
  const text = counted.pipeThrough(new TextDecoderStream())
  const timer = setInterval(() => {
    const pct = total ? ` ${((100 * bytes) / total).toFixed(0)}%` : ''
    process.stderr.write(`  ${code}:${pct} ${(bytes / 1048576).toFixed(0)} MB, ${entries} entries, ${kept} kept\n`)
  }, 15000)
  async function* records() {
    for await (const line of lines(text)) {
      if (!line.trim()) continue
      entries++
      const record = compact(JSON.parse(line))
      if (!record) continue
      kept++
      yield JSON.stringify(record) + '\n'
    }
  }
  try {
    await pipeline(Readable.from(records()), createGzip({ level: 6 }), createWriteStream(`${out}.part`))
  } finally {
    clearInterval(timer)
  }
  renameSync(`${out}.part`, out)
  const seconds = ((Date.now() - started) / 1000).toFixed(0)
  console.log(`${code}: ${entries} entries, ${kept} kept, ${(statSync(out).size / 1048576).toFixed(1)} MB in ${seconds} s`)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const codes = process.argv.slice(2)
  const list = codes.includes('all') ? LANGUAGES.map((entry) => entry.code) : codes
  for (const code of list) {
    for (let attempt = 1; ; attempt++) {
      try {
        await fetchLanguage(code)
        break
      } catch (err) {
        if (attempt >= 3) throw err
        console.error(`${code}: ${err.message}; retrying (${attempt})`)
      }
    }
  }
}
