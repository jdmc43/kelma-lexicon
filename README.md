# Kelma lexicon

Free lemma nets for the languages Kelma teaches: every word (lemma) with its forms, each
form with its grammatical role. "Häusern" → **Haus** (dative plural); "كيشربو" → **شرب**
(present, third-person plural). Kelma Review, the Kelma Language Learning Extension and
Kelma Immersion use them to tell which words a learner already has, offline and without an
account. The nets are free for anyone to use under CC BY-SA 4.0.

Sizes and coverage per language: [reports/summary.md](reports/summary.md).

## Using a net

A net is one gzipped JSON file, `nets/<code>.json.gz`. Each version is a GitHub release with
the nets as assets (for servers), and a commit of the orphan `nets` branch tagged
`nets-<version>`, which jsDelivr serves to browsers with CORS open:
`https://cdn.jsdelivr.net/gh/jdmc43/kelma-lexicon@nets-<version>/<code>.json.gz`.
A release is made with `node scripts/release.mjs v<yyyy.m.d>` once the nets are built.

```js
import { withBase } from '@kelma/words'          // npm: github:jdmc43/kelma-words
import { readNet } from '@kelma/words/node'

const german = readNet('nets/de.json.gz')
german.lookup('Häusern')
// [{ lemma: 'Haus', pos: 'noun', tags: ['dative plural', …], self: false, via: '', from: 'de', confidence: 0.97 }]
german.formsOf('Haus')   // [{ form: 'Häuser', tags: ['plural', …] }, …]
german.lemmaOf('ging')   // 'gehen'
german.isName('John')    // true: a name, no word to learn

// A dialect falls back on its base language, with less confidence:
const darija = withBase(readNet('nets/ary.json.gz'), readNet('nets/ar.json.gz'))
```

**Looking a word up.** A word is found by its key, the way Kelma's apps key words: lower
case, NFC, without Arabic's optional marks, and for Arabic and its dialects with one word's
spellings folded (أ إ آ → ا, ى → ي, ة → ه). Russian and Ukrainian keys have no stress marks;
Romanian's cedilla ş ţ are ș ț. When the word isn't found as written, the language's
fallbacks follow: ё as е (Russian), without diacritics (Romanian), without clitics (Arabic
and Darija, by Kelma's own rules in `src/known-word-keys.js`), or by the parts of a
hyphenated word.

**Several lemmas.** A word can be several lemmas ("blicke": Blick or blicken). The word
itself as a lemma comes first, then the others by how often they're said.

**Confidence** (0–1) is how sure an answer is: how reliable its source is (Wiktionary
0.97, the Darija Open Dataset 0.95, AI 0.90; see Quality below), times how it was found
(as written 1, ё as е 0.97, without diacritics or clitics 0.85, by a part 0.75), times the
lemma's share of the word's candidates by frequency.

**Arabic script: annotated and plain spellings.** One plain spelling stands for every
word its letters can be: علم is عَلِمَ "know", عَلَّمَ "teach", عِلْم "science", عَلَم "flag".
In the Arabic and Darija nets each of those is a lemma of its own, with its vowelled
headword (`lemmaSpelling`) and its vowelled forms, all found under the one plain key.
- A **plain** word gets every candidate, its confidence shared among them by frequency
  (`marks: 'plain'`).
- An **annotated** word (short vowels, shadda, sukun, or a hamza's seat: أ إ آ) keeps only
  the candidates whose spelling agrees (`marks: 'exact'` or `'compatible'`): a letter with
  marks on both sides must have the same vowel, a shadda on one side only is another word
  if the other side marked that letter, two hamza seats must be the same. The last letter's
  vowels don't count (case endings: كِتَابٌ is كِتَاب); its shadda does (أَنْ, أَنَّ). If
  every candidate disagrees, they're kept with little confidence (`'conflict'`).
- `sameWord(a, b)` says whether two spellings are one word: `true` (the same marks, or a
  plain spelling that is almost always the annotated word), `false` (marks or hamza that
  disagree: عَلِمَ, عَلَّمَ), or `'maybe'` with the share of the plain spelling's candidates
  the annotated one keeps, and those candidates:
  ```js
  arabic.sameWord('كِتَابٌ', 'كِتَاب')   // { same: true, … }
  arabic.sameWord('عَلِمَ', 'عَلَّمَ')    // { same: false, why: 'their marks or hamza disagree: two words' }
  arabic.sameWord('كتاب', 'كِتَاب')    // { same: 'maybe', confidence: 0.47, candidates: ['كِتَاب', 'كُتَّاب', 'كَاتِب'] }
  ```
Headwords come from Wiktionary (its canonical form, or a verb's vowelled past); lemmas
their sources write without marks (the Darija Open Dataset, AI-added ones, many Darija
entries) get theirs from a model that may only add marks (`scripts/vowel-lemmas.mjs`). A
plain-written lemma joins an annotated one only when the headwords agree, or when it is the
only word of its part of speech with that spelling.

**Dialects** have a net of their own and a base language (`net.base`: Darija's is Modern
Standard Arabic). `withBase` answers a word the dialect's net knows as written from it alone;
otherwise the base's answers follow, their confidence times the base's factor. The factor is
measured for each dialect: a model judges whether the base's lemma is right for 200 frequent
dialect words only the base knows (`scripts/measure-fallback.mjs`,
`reports/<code>-fallback.json`).

### Format

```jsonc
{
  "format": "kelma-lemma-net", "version": 1,
  "language": "de", "kelma": "German", "dialect": null,
  "base": null,                       // a dialect's: { "language": "ar", "confidence": 0.6 }
  "rules": { "stress": true },        // the key rules and fallbacks the language needs
  "license": "CC BY-SA 4.0", "sources": [ … ], "built": "2026-12-13",
  "tags": ["", "dative plural", …],   // grammatical tags, by index
  "names": ["john", …],               // frequent names (keys)
  // lemmas, most frequent first: [word, part(s) of speech, frequency, forms, sources]
  // a form: [form, [tag indexes], sources if not Wiktionary alone]; the first, spelled as the
  // headword, gives the headword's own cells (Haus: nominative, dative, accusative singular), so the
  // forms are the lemma's whole table; a reader takes it for the lemma itself, not a form
  "lemmas": [["Haus", "noun", 41250, [["Haus", [5, 9]], ["Häuser", [12]], ["Häusern", [3, 7]]], "w"], …]
}
```

Sources: `w` Wiktionary, `d` the Darija Open Dataset, `a` AI.

## How a net is built

1. **Wiktionary** (`scripts/fetch-wiktionary.mjs`): Wiktextract's extract of the English
   Wiktionary (kaikki.org), streamed; each entry's inflection table and the "form of" links.
2. **Frequency** (`scripts/fetch-frequency.mjs`): FrequencyWords' 50,000 most frequent
   subtitle words (OpenSubtitles 2018). The net holds the lemmas seen in them, with all their
   forms. Darija has no subtitle list: its words are counted in the Darija documents of
   FineWeb-2's web text (`scripts/darija/corpus.mjs`).
3. **Darija** (`scripts/darija/`): the Darija Open Dataset's MIT-licensed version (verbs with
   their past, present and imperative; gender, plural and definite forms), transliterated
   from Latin script into Arabic script by a model. The Latin spellings stay as forms, so text
   in either script finds the word.
4. **Gaps** (`scripts/fill-gaps.mjs`): the frequent words still unknown, classified by a
   model (a form, a lemma, a name, a foreign word, an error) and lemmatized; new lemmas get
   their tables. Names are kept as names; foreign words and errors are dropped.
5. **Vowels** (`scripts/vowel-lemmas.mjs`): vowelled headwords for Arabic-script lemmas
   written without marks.
6. **Build** (`scripts/build-net.mjs`): merges the sources (Arabic script: one lemma per
   vowelled headword), links forms to lemmas (a form of a form with both links' tags:
   nuevísimos, superlative masculine plural of nuevo), cleans table cells (footnote marks,
   optional-form braces; suffixes, fragments and template placeholders dropped), leaves out verbal
   nouns (words of their own),
   fixes Wiktionary's shared pronoun tables, adds Darija's two plural spellings (و, وا) to plural
   verb forms, ranks the lemmas, writes the net and its report.

```sh
npm install
node scripts/fetch-wiktionary.mjs all && node scripts/fetch-frequency.mjs all
node scripts/darija/doda.mjs && node scripts/darija/transliterate.mjs && node scripts/darija/corpus.mjs
node scripts/build-net.mjs all
node scripts/fill-gaps.mjs all && node scripts/vowel-lemmas.mjs ar ary   # OPENROUTER_API_KEY
node scripts/build-net.mjs all
node scripts/measure-fallback.mjs ary && node scripts/build-net.mjs ary
node scripts/summary.mjs
npm test
```

AI answers are cached in `data/ai-cache` (nothing is paid for twice) and every call's cost is
logged in `data/ai-ledger.jsonl`; `LEXICON_AI_BUDGET_USD` caps a run (default $5).

## Quality

- **Against the lists Kelma's server used** (Měchura's, six languages; `scripts/compare-mechura.mjs`,
  `reports/mechura-comparison.json`): on the 20,000 most frequent subtitle words the nets know
  82–89% of the words against 68–79%, and where both know a word they share a lemma 97.8–99.2%
  of the time. Most differences are the lists' (every German personal pronoun as "ich").
- **Models** were chosen by measurement against Wiktionary's own answers:
  - European languages: Claude Haiku 5.5 lemmatizes 92.5–97.5% of frequent words as
    Wiktionary does (German, Polish, Russian), like Gemini 3.8 Flash at a fifth of the price;
    its tables are 99% precise (they list 36–49% of Wiktionary's forms: the frequent ones).
  - Darija and Arabic: Gemini 3.8 Flash writes 93% of Darija verb cells as Wiktionary does
    (Haiku 77%), counting Darija's two plural spellings as one.
  - The Darija Open Dataset transliterated: 91.7% of its verb cells agree with Wiktionary's
    on the 118 verbs both have; most differences are two verbs sharing one key (شرب "drink",
    شرّب "make drink") or regional forms (يقرا, يقري).

## Known gaps

- The AI gap step hasn't run yet for Russian, and covered about half of the frequent unknown
  words for Arabic; its net is Wiktionary's until it does.
- Since v2026.12.14: diminutives, augmentatives, pejoratives, abbreviations, verbal nouns,
  relational adjectives and a noun's other-gender counterpart are words of their own, not
  forms (German Haus has 5 forms, not 28); frequent names written in Latin script (John, Mike)
  are known as names in the European languages.
- AI tables list a lemma's frequent forms, not always all of them.
- Since v2026.12.14-2: Romanian clitics joined to a verb by a hyphen (s-a, m-am, mi-a) are the verb's forms,
  not contractions of their own, and verb forms Wiktionary or AI gave as lemmas of their own (am, făcu) are the
  verb's; Darija's content words have their forms (those without any are words that don't inflect).
- Since v2026.12.14-3: a lemma's forms are its whole table, the headword's own cells first (German Haus:
  nominative, dative, accusative singular; German has 6 forms for Haus with its own); a form of a form keeps both
  links' tags (Spanish nuevísimos: superlative masculine plural); table cells are cleaned (footnote marks and
  optional-form braces off; suffixes, cell fragments, pronunciations, romanizations, headers and template
  placeholders dropped).
- Darija's word list comes from web text (FineWeb-2), not subtitles.

## Licences

- **Nets** (`nets/`, `sources/`, `reports/`): [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
  They are built from:
  - Wiktionary, via [Wiktextract](https://github.com/tatuylonen/wiktextract) /
    [kaikki.org](https://kaikki.org/): CC BY-SA 4.0 and GFDL. © Wiktionary's contributors.
  - [Darija Open Dataset](https://github.com/darija-open-dataset/dataset), its MIT-licensed
    version (commit `f6b952c`, October 2023; later versions are CC BY-NC and aren't used).
    © 2020 Aissam Outchakoucht and the dataset's contributors.
  - [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (MIT, © Hermit Dave), from
    the OpenSubtitles 2018 corpus: word counts only.
  - [FineWeb-2](https://huggingface.co/datasets/HuggingFaceFW/fineweb-2) (ODC-By 1.0): Darija
    word counts only; no text is kept.
  - AI-written tables and classifications (Claude Haiku 5.5, Gemini 3.8 Flash), checked as
    above.
- **Code** (`src/`, `scripts/`, `tests/`): [Apache 2.0](LICENSE). Word keys, Arabic spellings
  and the loader come from [@kelma/words](https://github.com/jdmc43/kelma-words), the package
  Kelma's apps use.
