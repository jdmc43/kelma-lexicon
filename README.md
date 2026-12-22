# Kelma lexicon

Free lemma nets for the languages Kelma teaches: every word (lemma) with its forms, each
form with its grammatical role. "Häusern" → **Haus** (dative plural); "كيشربو" → **شرب**
(present, third-person plural). Kelma Review, the Kelma Language Learning Extension and
Kelma Immersion use them to tell which words a learner already has, offline and without an
account, and to show a language written in another script in Latin letters. The nets are free
for anyone to use under CC BY-SA 4.0.

Sizes and coverage per language: [reports/summary.md](reports/summary.md).

## Using a net

A net is one gzipped JSON file, `nets/<code>.json.gz`. Each version is a GitHub release with
the nets as assets (for servers), and a commit of the orphan `nets` branch tagged
`nets-<version>`, which jsDelivr serves to browsers with CORS open:
`https://cdn.jsdelivr.net/gh/jdmc43/kelma-lexicon@nets-<version>/<code>.json.gz`.

Each net is also released as a SQLite file, `<code>.sqlite.gz` (`node scripts/build-db.mjs`): servers and Kelma
Review open it and look each word up in it (@kelma/words' `openNetFile`/`openNetDb`), instead of holding the
language's every form in memory (50–150 MB a language). Its answers are the JSON net's.
A release is made with `node scripts/release.mjs v<yyyy.m.d>` once the nets and their databases are built.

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
  "lemmas": [["Haus", "noun", 41250, [["Haus", [5, 9]], ["Häuser", [12]], ["Häusern", [3, 7]]], "w"], …],
  // languages whose letters don't give the sound (Chinese, Cantonese, Japanese, Hebrew, Persian,
  // Urdu, Thai): a written word's key → its romanization; and (unspaced) more words to split a line by,
  // and how often the words that are no lemma's are said
  "roman": { "我们": "wǒmen", … },
  "words": ["ください", …],
  "counts": { "さん": 61234, … }
}
```

Rules: `arabic`, `stress`, `romanian`, `fold`, `darija`; `marks` (Hebrew: keys without points), `persian`
(Persian and Urdu: Arabic's ي ى ك as ی ک, without the zero-width non-joiner), `unspaced` (written without spaces:
a line is split by the net's words, @kelma/words segment.mjs).

Sources: `w` Wiktionary, `d` the Darija Open Dataset, `a` AI, `c` CC-CEDICT, `k` CC-Canto, `u` Unihan,
`j` JMdict, `i` IPADIC.

### Readings (romanization)

[@kelma/words](https://github.com/jdmc43/kelma-words) romanizes a word by fixed rules where its letters give its
sound (Cyrillic, Greek, Korean, the Indic scripts, Japanese kana; Arabic from its vowel marks), and by the net's
`roman` table where they don't:

| Language | Readings | Words read (the 10,000 most frequent, by how often they're said; `scripts/measure-readings.mjs`) |
| --- | --- | --- |
| Chinese | CC-CEDICT's pinyin (a character's customary reading: Unihan) | 97.8% |
| Cantonese | CC-Canto's Jyutping, CC-CEDICT's Cantonese readings, Unihan | 99.9% |
| Japanese | IPADIC's and JMdict's readings (Hepburn), Wiktionary's forms; kana by rule | 97.3% |
| Thai | Wiktionary's (Paiboon-style); frequent words it hasn't, AI | 99.4% |
| Hebrew | Wiktionary's; frequent words it hasn't, AI; a prefixed word (ו ה ב כ ל מ ש) with its prefixes | 99.6% |
| Persian | Wiktionary's (Iranian); frequent words it hasn't, AI | 99.9% |
| Urdu | Wiktionary's; frequent words it hasn't, AI | 99.9% |

A word written alike for several words takes the likeliest's reading: a dictionary's most common (JMdict's and
IPADIC's marks: 今日 kyō, 本 hon); for the 30,000 most frequent words of Hebrew, Persian, Urdu and Thai that
Wiktionary reads several ways, the one a model chose as most often meant (אתה atá "you", not itáh "with her");
else the most frequent lemma's. A word nothing reads is shown as written.

The AI readings (`scripts/fill-readings.mjs`, Gemini 3.8 Flash, written once with the net, never by the apps) were
checked against Wiktionary's on 300 words each first: they agree letter for letter on 94% (Thai), 87% (Urdu),
83% (Persian) and 79% (Hebrew); most other answers differ in style only (Hebrew l'dabér for ledabér, Persian ġ
for q).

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
6. **Readings**: Chinese and Cantonese from their dictionaries (`scripts/chinese.mjs`: CC-CEDICT, CC-Canto,
   Unihan), Japanese's from JMdict and IPADIC (`scripts/jmdict.mjs`, `scripts/ipadic.mjs`), the word counts of
   Urdu, Thai and Cantonese from FineWeb-2 (`scripts/corpus.mjs`), and the frequent words of Thai, Hebrew,
   Persian and Urdu that Wiktionary doesn't read, by a model (`scripts/fill-readings.mjs`, checked against
   Wiktionary's readings first: `--probe`).
7. **Build** (`scripts/build-net.mjs`): merges the sources (Arabic script: one lemma per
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
node scripts/corpus.mjs ur th && node scripts/chinese.mjs && node scripts/corpus.mjs yue && node scripts/chinese.mjs
node scripts/jmdict.mjs && node scripts/ipadic.mjs
node scripts/build-net.mjs all
node scripts/fill-gaps.mjs all && node scripts/vowel-lemmas.mjs ar ary   # OPENROUTER_API_KEY
node scripts/fill-readings.mjs th he fa ur && node scripts/fill-readings.mjs --choose th he fa ur   # OPENROUTER_API_KEY
node scripts/build-net.mjs all
node scripts/measure-fallback.mjs ary && node scripts/build-net.mjs ary
node scripts/summary.mjs
npm test
```

AI answers are cached in `data/ai-cache` (nothing is paid for twice) and every call's cost is
logged in `data/ai-ledger.jsonl`; `LEXICON_AI_BUDGET_USD` caps a run (default $5).

## Courses

`courses/<code>.json.gz` (`kelma-course` v1, read by @kelma/words' `course.mjs` and `path.mjs`): what a learner of a
language studies besides their own words. 24 languages.

- **Grammar points** (`courses/spec/<code>.mjs`, written by hand; 20 to 55 a language): a card, and how to see the point in a
  text (the net's tags, words, or a pattern). The example forms of a tense are the net's.
- **Sentences** with an English translation, each with the lemmas and grammar points it needs: Tatoeba's, by native speakers
  where there are enough, 3 to 10 words long, using some grammar point, every word in the net, chosen to meet the common words twice and each grammar
  point 25 times; Darija's from the Darija Open Dataset's MIT version, written in Arabic script by a model.
- **Meanings** of the 12,000 most frequent lemmas, from the net's own sources; about 1,600 by a model, from a sentence.

```sh
# data/tatoeba: eng.sentences.tsv.bz2, <code>.sentences.tsv.bz2, <code>.links.tsv.bz2 (downloads.tatoeba.org, per language)
node scripts/darija/sentences.mjs                     # OPENROUTER_API_KEY
COURSE_WANTED=1 node scripts/build-course.mjs all && node scripts/course/fill-meanings.mjs && node scripts/build-course.mjs all
node scripts/course/show.mjs de                       # cards and sentences to read
```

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
- Since v2026.12.14-3: a lemma's forms are its whole table, the headword's own cells first (Haus itself, as
  nominative, dative and accusative singular, then its 5 other forms); a form of a form keeps both
  links' tags (Spanish nuevísimos: superlative masculine plural); table cells are cleaned (footnote marks and
  optional-form braces off; suffixes, cell fragments, pronunciations, romanizations, headers and template
  placeholders dropped).
- Darija's word list comes from web text (FineWeb-2), not subtitles; so do Urdu's, Thai's and Cantonese's.
- Since v2026.12.14-4: Chinese, Cantonese, Japanese, Hebrew, Persian, Urdu and Thai, with their readings. Hebrew,
  Persian and Urdu have Wiktionary's words only (5,000–7,000 lemmas, few verb forms); since v2026.12.14-6 their
  frequent words are read (AI readings for those Wiktionary lacks, and a choice among the ones it gives several).

## Licences

- **Nets** (`nets/`, `sources/`, `reports/`): [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
  They are built from:
  - Wiktionary, via [Wiktextract](https://github.com/tatuylonen/wiktextract) /
    [kaikki.org](https://kaikki.org/): CC BY-SA 4.0 and GFDL. © Wiktionary's contributors.
  - [Darija Open Dataset](https://github.com/darija-open-dataset/dataset), its MIT-licensed
    version (commit `f6b952c`, October 2023; later versions are CC BY-NC and aren't used).
    © 2020 Aissam Outchakoucht and the dataset's contributors.
  - [Tatoeba](https://tatoeba.org) (CC BY 2.0 FR, © its contributors): the courses' sentences and translations; each keeps
    its Tatoeba number.
  - [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (MIT, © Hermit Dave), from
    the OpenSubtitles 2018 corpus: word counts only.
  - [FineWeb-2](https://huggingface.co/datasets/HuggingFaceFW/fineweb-2) (ODC-By 1.0): Darija,
    Urdu, Thai and Cantonese word counts only; no text is kept.
  - [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) (CC BY-SA 4.0, © MDBG and its
    contributors): Chinese words, pinyin and glosses.
  - [CC-Canto](https://cantonese.org/) and CC-CEDICT's Cantonese readings (CC BY-SA 3.0, © Pleco Inc.): Cantonese
    words, Jyutping and glosses.
  - [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html) (CC BY-SA 4.0, © the Electronic Dictionary Research and
    Development Group): Japanese readings.
  - [IPADIC](https://github.com/taku910/mecab/tree/master/mecab-ipadic) (© 2000–2003 Nara Institute of Science and
    Technology; free to use and redistribute with its notice, `data/raw/ipadic/COPYING`; parts from ICOT Free
    Software): Japanese readings.
  - The [Unicode Han Database](https://www.unicode.org/charts/unihan.html) (Unicode License v3): characters'
    customary readings.
  - AI-written tables, classifications and readings (Claude Haiku 5.5, Gemini 3.8 Flash), checked as
    above.
- **Code** (`src/`, `scripts/`, `tests/`): [Apache 2.0](LICENSE). Word keys, Arabic spellings
  and the loader come from [@kelma/words](https://github.com/jdmc43/kelma-words), the package
  Kelma's apps use.
