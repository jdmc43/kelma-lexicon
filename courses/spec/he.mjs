import { l, point, r, s, SEMITIC, t, tense, verbless, w } from './kit.mjs'
const pronouns = { '1sg': 'אני', '2msg': 'אתה', '2fsg': 'את', '3msg': 'הוא', '3fsg': 'היא', '1pl': 'אנחנו', '2pl': 'אתם', '3pl': 'הם' }
const cells = { ...SEMITIC, '2pl': { t: ['second-person', 'plural', 'masculine'], en: 'you all' } }
const NOT = ['passive', 'imperative', 'possessed-form', 'archaic', 'suffix', 'prefix']
const present = { ms: { t: ['masculine', 'singular'], en: 'he' }, fs: { t: ['feminine', 'singular'], en: 'she' }, mp: { t: ['masculine', 'plural'], en: 'they' }, fp: { t: ['feminine', 'plural'], en: 'they (women)' } }
export default {
  tatoeba: 'heb', verbless: true,
  verbs: [['כתב', 'write'], ['למד', 'learn'], ['אהב', 'love']],
  cues: { אני: '1sg ms', אתה: '2msg ms', הוא: '3msg ms', היא: '3fsg fs', אנחנו: '1pl mp', אתם: '2pl mp', הם: '3pl mp', הן: '3pl fp' },
  points: [
    point('ha', 'The: ה', 'a book, the book', 'ספר, הספר<br>There is no word for “a”; “the” joins the front of the noun.', r('‹ה\\p{L}{2}'), t('definite', { pos: 'noun' })),
    point('no-be', 'No “is” in the present', 'I am a student, the house is big', 'אני סטודנט, הבית גדול<br>The two halves simply stand side by side.', verbless(r('^(אני|אתה|את|הוא|היא|אנחנו|אתם|הם|זה|זאת)›'))),
    point('gender', 'Gender: ה-, ת-', 'a boy, a girl, a city', 'ילד, ילדה, עיר<br>Most words ending in ה or ת are feminine.', t('feminine', { pos: 'noun' }), t('feminine', { pos: 'adj' })),
    point('this', 'This: זה, זאת', 'this is a book, this is a car', 'זה ספר, זאת מכונית', w('זה זאת זו אלה אלו')),
    tense('present', 'Present', { t: ['present'], n: NOT, cells: present, en: 'present', use: 'Four forms, by who is speaking or spoken of: a man, a woman, a group, a group of women.' }),
    point('lo', 'Not: לא', 'I don’t know, it’s not good', 'אני לא יודע, זה לא טוב', w('לא')),
    point('questions', 'Question words', 'What is this? Where are you? Who is he?', 'מה זה? איפה אתה? מי הוא?', w('מה מי איפה מתי איך למה מדוע כמה איזה איזו לאן מאיפה האם')),
    point('yesh', 'To have, there is: יש, אין', 'I have a dog, there is a problem, I have no time', 'יש לי כלב, יש בעיה, אין לי זמן<br>“There is to me”.', w('יש אין')),
    point('shel', 'Of, my: של, שלי', 'my house, the man’s book', 'הבית שלי, הספר של האיש', w('של שלי שלך שלו שלה שלנו שלכם שלהם')),
    point('et', 'Object: את', 'I see the man, I love her', 'אני רואה את האיש, אני אוהב אותה<br>את stands before a definite object; with a pronoun: אותי, אותך, אותו, אותה.', w('את אותי אותך אותו אותה אותנו אתכם אותם')),
    point('plural', 'Plural: ים-, ות-', 'books, girls', 'ספרים, ילדות', t('plural', { pos: 'noun', every: true }), r('\\p{L}{2}(ים|ות)›')),
    point('prepositions', 'In, to, from: ב, ל, מ', 'in the house, to school, from Israel', 'בבית, לבית הספר, מישראל<br>They join the word, and swallow the ה: ב + ה = בַ.', r('‹[בלמ]\\p{L}{3}')),
    point('infinitive', 'To do: ל-', 'I want to eat, I can help', 'אני רוצה לאכול, אני יכול לעזור', t('infinitive', { pos: 'verb' })),
    tense('past', 'Past', { t: ['past'], n: NOT, cells, en: 'past', pronouns, use: 'The ending says who: ‎-תי, ‎-ת, ‎-ה, ‎-נו, ‎-תם, ‎-ו.' }),
    point('haya', 'Was: היה', 'I was tired, it was good', 'הייתי עייף, זה היה טוב', w('היה הייתה היתה הייתי היית היינו הייתם היו')),
    tense('future', 'Future', { t: ['future'], n: NOT, cells, en: 'future', pronouns, use: 'The letter in front says who: א, ת, י, נ. Also polite commands.' }),
    tense('imperative', 'Commands', { t: ['imperative', 'singular', 'masculine'], cells: null, en: 'imperative', match: [t('imperative', { pos: 'verb', every: true })], use: 'Talk usually uses the future: תכתוב. Don’t: אל תכתוב.' }),
    point('she', 'That, who: ש-', 'I think that he’s coming, the man who lives here', 'אני חושב שהוא בא, האיש שגר כאן<br>It joins the next word.', r('‹ש(אני|אתה|את|הוא|היא|אנחנו|הם|זה|לא|יש|אין)›'), w('כי אם כאשר')),
    point('comparison', 'More than: יותר מ', 'bigger than me, the best', 'יותר גדול ממני, הכי טוב', w('יותר הכי פחות'))
  ]
}
