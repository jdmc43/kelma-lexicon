import { test } from 'node:test'
import assert from 'node:assert/strict'
import { markSyllable, pinyinWord, parseLines, chineseRecords, cantoneseRecords, parseUnihan } from '../scripts/chinese.mjs'
import { parseJmdict, spellingReadings, priority } from '../scripts/jmdict.mjs'
import { cheapestReadings } from '../scripts/ipadic.mjs'
import { compact } from '../scripts/fetch-wiktionary.mjs'
import { wordsOf } from '../scripts/corpus.mjs'

test('pinyin: tone marks on the right vowel, a word\'s syllables joined (an apostrophe before a, e, o)', () => {
  assert.equal(markSyllable('hao3'), 'hǎo')
  assert.equal(markSyllable('lu:4'), 'lǜ')
  assert.equal(markSyllable('xue2'), 'xué')
  assert.equal(markSyllable('gou3'), 'gǒu')
  assert.equal(markSyllable('liu2'), 'liú')
  assert.equal(markSyllable('de5'), 'de')
  assert.equal(pinyinWord('ni3 hao3'), 'nǐhǎo')
  assert.equal(pinyinWord('Xi1 an1'), "Xī'ān")
  assert.equal(pinyinWord('nu:3 er2'), "nǚ'ér")
})

const CEDICT = `# CC-CEDICT
行 行 [hang2] /row; line/
行 行 [xing2] /to walk; to go/OK/
東西 东西 [dong1 xi1] /east and west/
東西 东西 [dong1 xi5] /thing; stuff/person/
西安 西安 [Xi1 an1] /Xi'an, a city/
銀行 银行 [yin2 hang2] /bank/
我們 我们 [wo3 men5] /we; us/
`
const UNIHAN = 'U+884C\tkMandarin\txíng\nU+884C\tkCantonese\thang4\nU+55BA\tkCantonese\thai2\n'

test('Chinese from CC-CEDICT: simplified headwords, the traditional spelling a form, the likeliest reading', () => {
  const records = chineseRecords(parseLines(CEDICT), parseUnihan(UNIHAN), [['银行', 50]])
  const by = Object.fromEntries(records.map((record) => [record.w, record]))
  assert.equal(by['行'].r, 'xíng', 'a character: its customary reading')
  assert.equal(by['东西'].r, 'dōngxi', 'a word: the reading that says the most')
  assert.equal(by['东西'].g, 'thing; stuff')
  assert.deepEqual(by['我们'].f, [['我們', 'traditional', 'wǒmen']])
  assert.equal(by['西安'].l, false, 'a name: read, not a lemma')
  assert.equal(by['西安'].r, "Xī'ān")
})

test('Cantonese: CC-Canto first, then the readings list, then each character\'s customary reading', () => {
  const canto = parseLines('佢 佢 [qu2] {keoi5} /he; she/ # adapted from cc-cedict\n')
  const readings = parseLines('行 行 [xing2] {hang4}\n行 行 [xing2] {haang4}\n')
  const cedict = parseLines(CEDICT + '喺 喺 [xi3] /to be at (Cantonese)/\n')
  const records = cantoneseRecords(canto, readings, cedict, parseUnihan(UNIHAN), [])
  const by = Object.fromEntries(records.map((record) => [record.w, record]))
  assert.equal(by['佢'].r, 'keoi5', 'a line with a comment')
  assert.equal(by['行'].r, 'hang4', 'the customary reading among several')
  assert.equal(by['喺'].r, 'hai2', 'not listed: by its character')
  assert.equal(by['喺'].s, 'u')
})

const JMDICT = `<JMdict><entry><k_ele><keb>今日</keb><ke_pri>ichi1</ke_pri><ke_pri>news1</ke_pri><ke_pri>nf02</ke_pri></k_ele>
<r_ele><reb>きょう</reb><re_pri>ichi1</re_pri></r_ele><r_ele><reb>こんにち</reb><re_pri>ichi1</re_pri><re_pri>news1</re_pri><re_pri>nf02</re_pri></r_ele><sense><pos>&n;</pos></sense></entry>
<entry><k_ele><keb>人</keb><ke_pri>ichi1</ke_pri></k_ele><r_ele><reb>じん</reb></r_ele><sense><pos>&suf;</pos></sense></entry>
<entry><k_ele><keb>人</keb><ke_pri>ichi1</ke_pri></k_ele><r_ele><reb>ひと</reb></r_ele><sense><pos>&n;</pos></sense></entry>
<entry><k_ele><keb>来る</keb><ke_pri>ichi1</ke_pri></k_ele><r_ele><reb>くる</reb></r_ele><sense><pos>&vk;</pos></sense></entry>
<entry><k_ele><keb>来る</keb></k_ele><r_ele><reb>きたる</reb></r_ele><sense><pos>&v5r;</pos></sense></entry></JMdict>`

test('JMdict: the entry most marked common, its first reading (今日 kyō, 人 hito, 来る kuru)', () => {
  const readings = spellingReadings(parseJmdict(JMDICT))
  assert.equal(readings.get('今日').reading, 'きょう')
  assert.equal(readings.get('人').reading, 'ひと', 'not the suffix\'s')
  assert.equal(readings.get('来る').reading, 'くる')
  assert.ok(priority(['ichi1', 'nf02']) > priority(['ichi1']))
})

test('IPADIC: a spelling\'s cheapest reading; kanji alone a noun\'s before a verb\'s stem', () => {
  const readings = cheapestReadings([
    '本,1285,1285,10657,名詞,一般,*,*,*,*,本,モト,モト', '本,1285,1285,5947,名詞,一般,*,*,*,*,本,ホン,ホン',
    '分,600,600,3000,動詞,自立,*,*,五段・ラ行,未然形,分る,ワカ,ワカ', '分,1285,1285,8000,名詞,一般,*,*,*,*,分,ブン,ブン',
    'すし,1285,1285,5000,名詞,一般,*,*,*,*,すし,スシ,スシ',
    '下さ,600,600,2000,動詞,自立,*,*,五段・ラ行特殊,未然形,下さる,クダサ,クダサ'
  ])
  assert.equal(readings.get('本').reading, 'ほん')
  assert.equal(readings.get('分').reading, 'ぶん')
  assert.equal(readings.has('すし'), false, 'kana: the rules read it')
  assert.equal(readings.has('下さ'), false, 'an inflected stem: no word of its own')
})

test('Wiktextract: a reading kept for a name, every romanization when there are several, a form\'s', () => {
  assert.deepEqual(compact({ word: '日本', pos: 'name', forms: [{ form: 'Nihon', tags: ['romanization'] }], senses: [{ glosses: ['Japan'] }] }), { w: '日本', p: 'name', l: false, r: 'Nihon' })
  const persian = compact({ word: 'حلال', pos: 'adj', forms: [{ form: 'halāl', tags: ['romanization'] }, { form: 'halâl', tags: ['romanization'] }, { form: 'حلالتر', tags: ['comparative'], roman: 'halâltar' }], senses: [{ glosses: ['lawful'] }] })
  assert.deepEqual(persian.rs, ['halāl', 'halâl'])
  assert.deepEqual(persian.f, [['حلالتر', 'comparative', 'halâltar']])
})

test('a corpus\'s words: by spaces, or by the segmenter for a language written without them', () => {
  assert.deepEqual(wordsOf('میں ٹھیک ہوں۔', 'ur'), ['میں', 'ٹھیک', 'ہوں'])
  assert.deepEqual(wordsOf('ฉันไม่รู้', 'th').length > 1, true)
})
