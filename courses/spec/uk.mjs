import { GENDERS, l, point, r, s, t, tense, verbless, w } from './kit.mjs'
const pronouns = { '1sg': 'я', '2sg': 'ти', '3sg': 'він / вона', '1pl': 'ми', '2pl': 'ви', '3pl': 'вони' }
const FINITE = ['participle', 'imperative', 'dated']
export default {
  tatoeba: 'ukr', verbless: true,
  verbs: [['читати', 'read'], ['говорити', 'speak'], ['працювати', 'work']],
  cues: { я: '1sg', ти: '2sg', він: '3sg m', вона: '3sg f', воно: '3sg n', ми: '1pl pl', ви: '2pl pl', вони: '3pl pl' },
  points: [
    point('gender', 'Gender', 'table, book, window: which gender?', 'стіл (masculine), книга (feminine), вікно (neuter)<br>A consonant is masculine, -а and -я feminine, -о and -е neuter. There is no “the” or “a”.', t('nominative singular', { pos: 'noun' }), r('‹(він|вона|воно)›')),
    point('no-be', 'No “is” in the present', 'I am a student, this is a house', 'Я студент, це дім<br>Am, is and are are left out, or є. This is: це.', verbless(w('це є'))),
    tense('present', 'Present', { t: ['present'], n: FINITE, en: 'present', pronouns, use: 'What happens now or usually.' }),
    point('ne', 'Not: не', 'I don’t know, not today', 'Я не знаю, не сьогодні<br>Не goes right before what it denies.', w('не')),
    point('questions', 'Question words', 'What is this? Where are you? Who is he?', 'Що це? Де ти? Хто він?<br>A yes or no question can start with чи.', w('що хто де куди коли як чому навіщо скільки який яка яке які чий звідки чи')),
    point('possessive', 'My, your, his: мій, твій, його', 'my house, my book, his friends', 'мій дім, моя книга, його друзі', w('мій моя моє мої мого моєї моєму моїх мою твій твоя твоє твої твого твоєї твоїх твою наш наша наше наші нашого нашої наших нашу ваш ваша ваше ваші вашого вашої ваших вашу його її їхній їх')),
    point('u-mene', 'To have: у мене є, маю', 'I have a dog, she has time', 'У мене є собака, вона має час<br>“By me there is”, or the verb мати.', r('‹[ув] (мене|тебе|нього|неї|нас|вас|них|кого)›'), l('мати')),
    tense('past', 'Past', { t: ['past'], n: ['participle', 'adverbial', 'dated', 'passive'], cells: GENDERS, en: 'past', use: 'The past shows gender, not person: -в, -ла, -ло, -ли.' }),
    point('plural', 'Plural: -и, -і, -а', 'tables, books, windows', 'столи, книги, вікна', t('plural', { pos: 'noun', every: true })),
    point('accusative', 'Accusative', 'I’m reading a book, I see my brother', 'Я читаю книгу, я бачу брата<br>The thing acted on: -а becomes -у, -я becomes -ю; living masculine nouns take -а.', t('accusative singular', { pos: 'noun', every: true })),
    point('locative', 'Locative: в, на', 'in Kyiv, at work', 'в Києві, на роботі<br>Where something is: -і, -у or -ові.', t('locative singular', { pos: 'noun' })),
    point('genitive', 'Genitive', 'my brother’s house, no time', 'дім брата, немає часу<br>Of, not any, and after many numbers: -а or -у, feminine -и or -і.', t('genitive singular', { pos: 'noun', every: true }), t('genitive plural', { pos: 'noun', every: true }), s(1, w('немає багато мало скільки'), t('genitive', { pos: 'noun' }))),
    point('dative', 'Dative', 'I’m calling mum, I’m cold', 'Я дзвоню мамі, мені холодно<br>To whom, and how someone feels: -у or -ові, feminine -і.', w('мені тобі йому їй нам вам їм'), t('dative singular', { pos: 'noun', every: true })),
    point('instrumental', 'Instrumental: з, -ом, -ою', 'with my brother, by bus', 'з братом, автобусом<br>With whom or by what: -ом or -ем, feminine -ою or -ею.', t('instrumental', { pos: 'noun', every: true })),
    point('vocative', 'Calling someone', 'Mum!, Oksana!, Mr Ivan!', 'Мамо!, Оксано!, Пане Іване!<br>Ukrainian names change when you call them: -о, -е, -у.', t('vocative singular', { pos: 'noun', every: true })),
    point('agreement', 'Adjectives agree', 'a new house, a new book, new houses', 'новий дім, нова книга, нові доми<br>-ий, -а, -е, -і, and the noun’s case.', t('nominative', { pos: 'adj' }), t('accusative', { pos: 'adj' }), t('genitive', { pos: 'adj' })),
    point('infinitive', 'Want, can, must', 'I want to eat, I can help, we have to go', 'Я хочу їсти, я можу допомогти, нам треба йти', s(2, l('хотіти', 'могти', 'любити'), t('infinitive')), s(2, w('треба потрібно можна повинен повинна повинні'), t('infinitive'))),
    point('future-buty', 'Future: буду + infinitive, -тиму', 'I will be working', 'Я буду працювати, я працюватиму<br>For something going on or repeated.', w('буду будеш буде будемо будете будуть'), r('ти(му|меш|ме|мемо|мете|муть)›')),
    tense('future', 'Future of finished actions', { t: ['future'], n: FINITE, en: 'future', pronouns, verbs: [['зробити', 'do'], ['прочитати', 'read'], ['купити', 'buy']], use: 'A perfective verb’s present endings mean the future: I’ll do it (and finish).' }),
    point('reflexive', '-ся', 'I’m learning, he’s smiling', 'Я вчуся, він усміхається', r('\\p{L}{3}(ся|сь)›')),
    tense('imperative', 'Commands', { t: ['imperative', 'second-person', 'singular'], cells: null, en: 'imperative', match: [t('imperative second-person', { every: true })], use: 'Add -те or -іть to a stranger or several people: читайте.' }),
    point('comparison', 'More than', 'she is older than me', 'Вона старша за мене, це краще, ніж раніше', t('comparative', { pos: 'adj' }), t('comparative', { pos: 'adv' }), w('ніж')),
    point('shcho', 'That, because, if: що, бо, якщо', 'I think that he’s home', 'Я думаю, що він удома<br>Always after a comma.', r(', (що|бо|тому що|якщо|коли|щоб|який|яка|яке|які)›')),
    point('by', 'Would: би, б', 'I would go, if I knew', 'Я б пішов, якби я знав<br>Би (б after a vowel) and the past tense.', w('би б якби'))
  ]
}
