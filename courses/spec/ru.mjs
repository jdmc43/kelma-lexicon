import { GENDERS, l, point, r, s, t, tense, verbless, w } from './kit.mjs'
const pronouns = { '1sg': 'я', '2sg': 'ты', '3sg': 'он / она', '1pl': 'мы', '2pl': 'вы', '3pl': 'они' }
const FINITE = ['participle', 'imperative', 'dated']
export default {
  tatoeba: 'rus', verbless: true,
  verbs: [['читать', 'read'], ['говорить', 'speak'], ['работать', 'work']],
  cues: { я: '1sg', ты: '2sg', он: '3sg m', она: '3sg f', оно: '3sg n', мы: '1pl pl', вы: '2pl pl', они: '3pl pl' },
  points: [
    point('gender', 'Gender', 'table, book, window: which gender?', 'стол (masculine), книга (feminine), окно (neuter)<br>A consonant is masculine, -а and -я feminine, -о and -е neuter. There is no “the” or “a”.', t('nominative singular', { pos: 'noun' }), r('‹(он|она|оно)›')),
    point('no-be', 'No “is” in the present', 'I am a student, this is a house', 'Я студент, это дом<br>Russian leaves out am, is and are. This is: это.', verbless(w('это'))),
    tense('present', 'Present', { t: ['present'], n: FINITE, en: 'present', pronouns, use: 'What happens now or usually. Two patterns: -ешь, -ет, -ют and -ишь, -ит, -ят.' }),
    point('ne', 'Not: не', 'I don’t know, not today', 'Я не знаю, не сегодня<br>Не goes right before what it denies.', w('не')),
    point('questions', 'Question words', 'What is this? Where are you? Who is he?', 'Что это? Где ты? Кто он?', w('что кто где куда когда как почему зачем сколько какой какая какое какие чей откуда')),
    point('possessive', 'My, your, his: мой, твой, его', 'my house, my book, his friends', 'мой дом, моя книга, его друзья<br>Мой, твой, наш, ваш agree with the noun; его, её and их never change.', w('мой моя моё мои моего моей моему моём моим моих моими мою твой твоя твоё твои твоего твоей твоему твоих твою наш наша наше наши нашего нашей наших нашу ваш ваша ваше ваши вашего вашей ваших вашу его её их')),
    point('u-menya', 'To have: у меня есть', 'I have a dog, she has time', 'У меня есть собака, у неё есть время<br>“By me there is”. The thing owned is the subject.', r('‹у (меня|тебя|него|неё|нее|нас|вас|них|кого)›')),
    tense('past', 'Past', { t: ['past'], n: ['participle', 'adverbial', 'dated', 'passive'], cells: GENDERS, en: 'past', use: 'The past shows gender, not person: -л, -ла, -ло, -ли.' }),
    point('plural', 'Plural: -ы, -и, -а', 'tables, books, windows', 'столы, книги, окна', t('plural', { pos: 'noun', every: true })),
    point('accusative', 'Accusative', 'I’m reading a book, I see my brother', 'Я читаю книгу, я вижу брата<br>The thing acted on: -а becomes -у, -я becomes -ю; living masculine nouns take -а. Also where to: в школу.', t('accusative singular', { pos: 'noun', every: true })),
    point('prepositional', 'Prepositional: в, на, о', 'in Moscow, at work, about the book', 'в Москве, на работе, о книге<br>Where something is, and what it’s about: -е, or -и.', t('prepositional singular', { pos: 'noun' })),
    point('genitive', 'Genitive', 'my brother’s house, no time, two books', 'дом брата, нет времени, две книги<br>Of, not any, and after 2, 3, 4: -а or -я, feminine -ы or -и.', t('genitive singular', { pos: 'noun', every: true }), t('genitive plural', { pos: 'noun', every: true }), s(1, w('нет много мало сколько'), t('genitive', { pos: 'noun' }))),
    point('dative', 'Dative', 'I’m calling mum, I’m cold', 'Я звоню маме, мне холодно<br>To whom, and how someone feels: -у or -ю, feminine -е.', w('мне тебе ему ей нам вам им'), t('dative singular', { pos: 'noun', every: true })),
    point('instrumental', 'Instrumental: с, -ом, -ой', 'with my brother, by bus, tea with milk', 'с братом, автобусом, чай с молоком<br>With whom or by what: -ом or -ем, feminine -ой or -ей.', t('instrumental', { pos: 'noun', every: true })),
    point('agreement', 'Adjectives agree', 'a new house, a new book, new houses', 'новый дом, новая книга, новые дома<br>-ый, -ая, -ое, -ые, and the noun’s case.', t('nominative', { pos: 'adj' }), t('accusative', { pos: 'adj' }), t('genitive', { pos: 'adj' })),
    point('infinitive', 'Want, can, must', 'I want to eat, I can help, we have to go', 'Я хочу есть, я могу помочь, нам надо идти', s(2, l('хотеть', 'мочь', 'смочь', 'любить', 'начать', 'начинать'), t('infinitive')), s(2, w('надо нужно можно нельзя должен должна должны'), t('infinitive'))),
    point('future-byt', 'Future: буду + infinitive', 'I will be working, it will rain', 'Я буду работать, будет дождь<br>For something going on or repeated.', w('буду будешь будет будем будете будут')),
    tense('future', 'Future of finished actions', { t: ['future'], n: FINITE, en: 'future', pronouns, verbs: [['сделать', 'do'], ['прочитать', 'read'], ['купить', 'buy']], use: 'A perfective verb’s present endings mean the future: I’ll do it (and finish).' }),
    point('aspect', 'Two verbs for one: делать, сделать', 'I was reading the book; I read (finished) the book', 'Я читал книгу; я прочитал книгу<br>Imperfective: going on, repeated. Perfective: done, once.', t('perfective past', { pos: 'verb' })),
    point('reflexive', '-ся', 'I’m learning, he’s smiling, it’s opening', 'Я учусь, он улыбается, дверь открывается<br>After a vowel -сь.', r('[а-яё]{3}(ся|сь)›')),
    tense('imperative', 'Commands', { t: ['imperative', 'second-person', 'singular'], cells: null, en: 'imperative', match: [t('imperative second-person', { every: true })], use: 'Add -те to a stranger or several people: читайте.' }),
    point('comparison', 'More than', 'she is older than me', 'Она старше меня, это лучше, чем раньше<br>-ее or -е, then the genitive, or чем.', t('comparative', { pos: 'adj' }), t('comparative', { pos: 'adv' }), w('чем')),
    point('chto', 'That, because, if: что, потому что, если', 'I think that he’s home', 'Я думаю, что он дома<br>Always after a comma.', r(', (что|потому что|если|когда|чтобы|который|которая|которое|которые)›')),
    point('by', 'Would: бы', 'I would go, if I knew', 'Я бы пошёл, если бы я знал<br>Бы and the past tense.', w('бы'))
  ]
}
