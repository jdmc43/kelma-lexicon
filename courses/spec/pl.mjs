import { l, point, r, s, t, tense, w } from './kit.mjs'
const pronouns = { '1sg': 'ja', '2sg': 'ty', '3sg': 'on / ona', '1pl': 'my', '2pl': 'wy', '3pl': 'oni / one' }
const FINITE = ['participle', 'imperative', 'dated', 'adjectival', 'adverbial']
const past = {
  '1msg': { t: ['first-person', 'singular', 'masculine'], en: 'I (a man)' }, '1fsg': { t: ['first-person', 'singular', 'feminine'], en: 'I (a woman)' },
  '2msg': { t: ['second-person', 'singular', 'masculine'], en: 'you (to a man)' }, '2fsg': { t: ['second-person', 'singular', 'feminine'], en: 'you (to a woman)' },
  '3msg': { t: ['third-person', 'singular', 'masculine'], en: 'he' }, '3fsg': { t: ['third-person', 'singular', 'feminine'], en: 'she' },
  '3nsg': { t: ['third-person', 'singular', 'neuter'], en: 'it' }, '1pl': { t: ['first-person', 'plural', 'virile'], en: 'we' },
  '2pl': { t: ['second-person', 'plural', 'virile'], en: 'you all' }, '3pl': { t: ['third-person', 'plural', 'virile'], en: 'they (with a man)' }, '3plf': { t: ['third-person', 'plural', 'nonvirile'], en: 'they (no men)' }
}
export default {
  tatoeba: 'pol',
  verbs: [['robić', 'do'], ['czytać', 'read'], ['mówić', 'speak']],
  cues: { ja: '1sg 1msg', ty: '2sg 2msg', on: '3sg 3msg', ona: '3sg 3fsg', ono: '3sg 3nsg', my: '1pl', wy: '2pl', oni: '3pl', one: '3pl 3plf' },
  points: [
    point('gender', 'Gender', 'table, book, window: which gender?', 'stół (masculine), książka (feminine), okno (neuter)<br>A consonant is masculine, -a feminine, -o and -e neuter. There is no “the” or “a”.', t('nominative singular', { pos: 'noun' })),
    point('byc', 'To be: być', 'I am tired, this is a house', 'jestem zmęczony, to jest dom<br>Jestem, jesteś, jest, jesteśmy, jesteście, są.', l('być')),
    tense('present', 'Present', { t: ['present'], n: FINITE, en: 'present', pronouns, use: 'What happens now or usually. The ending says who, so ja and ty are usually left out.' }),
    point('nie', 'Not: nie', 'I don’t know, not today', 'Nie wiem, nie dzisiaj<br>Nie goes right before the verb, whose object turns genitive: nie mam czasu.', w('nie')),
    point('questions', 'Question words', 'What is this? Where are you? Who is he?', 'Co to jest? Gdzie jesteś? Kto to jest?<br>A yes or no question starts with czy.', w('co kto gdzie dokąd kiedy jak dlaczego czemu ile jaki jaka jakie który która które czyj czy skąd')),
    point('possessive', 'My, your, his: mój, twój, jego', 'my house, my book, his friends', 'mój dom, moja książka, jego przyjaciele', w('mój moja moje moi mojego mojej mojemu moim moich moją twój twoja twoje twoi twojego twojej twoich twoją nasz nasza nasze naszego naszej naszych naszą wasz wasza wasze jego jej ich swój swoja swoje swojego swojej swoją')),
    point('miec', 'To have: mieć', 'I have a dog, she has time', 'mam psa, ona ma czas<br>Mam, masz, ma, mamy, macie, mają.', l('mieć')),
    point('accusative', 'Accusative: -ę', 'I’m reading a book, I see my brother', 'czytam książkę, widzę brata<br>The thing acted on: -a becomes -ę; living masculine nouns take -a.', t('accusative singular', { pos: 'noun', every: true })),
    point('plural', 'Plural: -y, -i, -a', 'tables, books, windows', 'stoły, książki, okna<br>Groups with a man in them have their own form: studenci.', t('plural', { pos: 'noun', every: true })),
    tense('past', 'Past', { t: ['past'], n: ['participle', 'dated', 'impersonal'], cells: past, en: 'past', use: 'The past shows who and which gender: robiłem says a man, robiłam a woman.' }),
    point('locative', 'Locative: w, na, o', 'in Warsaw, at work, about the book', 'w Warszawie, na stole, o książce<br>Where something is, and what it’s about.', t('locative singular', { pos: 'noun', every: true }), s(1, w('w we na o po przy'), t('locative singular', { pos: 'noun' }))),
    point('genitive', 'Genitive', 'my brother’s house, no time', 'dom brata, nie mam czasu<br>Of, from, without, and what isn’t there: masculine -a or -u, feminine -y or -i.', t('genitive singular', { pos: 'noun', every: true }), t('genitive plural', { pos: 'noun', every: true }), s(2, w('nie do od z bez dla'), t('genitive', { pos: 'noun' }))),
    point('instrumental', 'Instrumental: z, -em, -ą', 'with my brother, by bus, I am a teacher', 'z bratem, autobusem, jestem nauczycielem<br>With whom, by what, and what someone is.', t('instrumental singular', { pos: 'noun' }), t('instrumental plural', { pos: 'noun' })),
    point('dative', 'Dative: mi, ci, mu, jej', 'give me the book, I’m cold', 'daj mi książkę, zimno mi', w('mi ci mu jej nam wam im mnie tobie')),
    point('agreement', 'Adjectives agree', 'a new house, a new book, new houses', 'nowy dom, nowa książka, nowe domy<br>-y, -a, -e, and the noun’s case.', t('nominative', { pos: 'adj' }), t('accusative', { pos: 'adj' }), t('genitive', { pos: 'adj' })),
    point('sie', 'Się', 'I’m learning, he’s called Jan', 'uczę się, on nazywa się Jan<br>One word for myself, yourself, himself. It moves around the sentence.', w('się')),
    point('infinitive', 'Want, can, must', 'I want to eat, I can help, we have to go', 'chcę jeść, mogę pomóc, musimy iść', s(2, l('chcieć', 'móc', 'musieć', 'lubić', 'umieć'), t('infinitive')), s(2, w('trzeba można wolno warto'), t('infinitive'))),
    point('future-byc', 'Future: będę', 'I will be working, it will be cold', 'będę pracować, będzie zimno<br>For something going on or repeated: będę + infinitive, or będę pracował.', w('będę będziesz będzie będziemy będziecie będą')),
    tense('future', 'Future of finished actions', { t: ['future'], n: FINITE, en: 'future', pronouns, verbs: [['zrobić', 'do'], ['przeczytać', 'read'], ['kupić', 'buy']], use: 'A perfective verb’s present endings mean the future: I’ll do it (and finish).' }),
    tense('imperative', 'Commands', { t: ['imperative', 'second-person', 'singular'], cells: null, en: 'imperative', match: [t('imperative second-person', { every: true })], use: 'To a stranger: niech pan czyta, or proszę czytać.' }),
    point('comparison', 'More than: niż', 'she is older than me', 'ona jest starsza niż ja<br>-szy or -ejszy; better: lepszy, worse: gorszy.', t('comparative', { pos: 'adj' }), w('niż bardziej')),
    point('ze', 'That, because, if: że, bo, jeśli', 'I think that he’s home', 'Myślę, że jest w domu<br>Always after a comma.', r(', (że|bo|ponieważ|jeśli|jeżeli|gdy|kiedy|żeby|który|która|które|którzy)›')),
    tense('conditional', 'Would: -by', { t: ['conditional', 'third-person', 'singular', 'masculine'], cells: null, en: 'conditional', match: [t('conditional', { pos: 'verb' }), w('by gdyby')], use: 'The past form with -by and its endings: zrobiłbym, I would do.' })
  ]
}
