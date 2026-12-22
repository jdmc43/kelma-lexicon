import { l, only, PERSONS, point, pos, s, t, tense, w } from './kit.mjs'
const pronouns = { '1sg': 'eu', '2sg': 'tu', '3sg': 'ele / ela / você', '1pl': 'nós', '3pl': 'eles / vocês' }
const cells = only(PERSONS, '1sg', '2sg', '3sg', '1pl', '3pl')
const FINITE = ['subjunctive', 'imperative', 'participle', 'gerund', 'personal', 'infinitive']
export default {
  tatoeba: 'por',
  verbs: [['falar', 'speak'], ['comer', 'eat'], ['abrir', 'open']],
  cues: { eu: '1sg', tu: '2sg', ele: '3sg', ela: '3sg', você: '3sg', nós: '1pl', eles: '3pl', elas: '3pl', vocês: '3pl' },
  points: [
    point('gender', 'The and a: o, a, um, uma', 'the book, the house, a book, a house', 'o livro, a casa, um livro, uma casa<br>Every noun is masculine (o, um) or feminine (a, uma).', w('o a um uma')),
    point('plural', 'Plural: -s', 'the books, the flowers', 'os livros, as flores<br>Add -s after a vowel, -es after r, s or z; -ão often becomes -ões.', w('os as'), t('plural', { pos: 'noun' })),
    point('contractions', 'No, na, do, da', 'in the house, of the city, to the beach', 'na casa, da cidade, à praia<br>Em, de, a and por join the article: em + a = na, de + o = do, a + a = à.', w('no na nos nas do da dos das ao à aos às pelo pela pelos pelas num numa')),
    point('ser', 'To be: ser', 'I am from Brazil, she is tall', 'Sou do Brasil, ela é alta<br>Ser says what something is: identity, origin, qualities, time.', l('ser')),
    point('estar', 'To be: estar', 'I am tired, it is hot', 'Estou cansado, está calor<br>Estar says how something is now, or where a movable thing is.', l('estar')),
    tense('present', 'Present', { t: ['present'], n: FINITE, cells, en: 'present', pronouns, use: 'What happens now or usually. Você and vocês take the he and they forms.' }),
    point('nao', 'Not: não', 'I don’t speak English', 'Não falo inglês<br>Não goes right before the verb.', w('não')),
    point('ha', 'There is: há, tem', 'there is a problem', 'há um problema, tem um problema<br>Há is the written word; Brazil says tem.', w('há')),
    point('agreement', 'Adjectives agree', 'a white house, white cars', 'uma casa branca, carros brancos<br>The adjective takes the noun’s gender and number.', t('feminine', { pos: 'adj' }), t('plural', { pos: 'adj' })),
    point('possessive', 'My, your: meu, minha, seu, sua', 'my brother, my sister, your books', 'meu irmão, minha irmã, seus livros<br>They agree with the thing owned.', w('meu minha meus minhas teu tua teus tuas seu sua seus suas nosso nossa nossos nossas')),
    point('questions', 'Question words', 'What do you want? Where is it? Who is it?', 'O que você quer? Onde está? Quem é?', w('quem onde quando como quanto quanta quantos quantas qual quais')),
    point('object-pronouns', 'Object pronouns: me, te, o, a, lhe', 'he saw me, I love you', 'ele me viu, eu te amo<br>Brazil puts them before the verb, Portugal usually after it with a hyphen: viu-me.', s(0, w('me te lhe nos lhes'), pos('verb'))),
    point('reflexive', 'Oneself: se', 'he sat down, they forgot', 'ele se sentou, eles se esqueceram<br>The pronoun matches the subject: me, te, se, nos, se.', w('se')),
    point('going-to', 'Going to: ir', 'I’m going to eat, they’re going to travel', 'vou comer, vão viajar<br>Ir in the present, then the infinitive: the everyday future.', s(0, l('ir'), t('infinitive'))),
    point('progressive', 'Doing now: estar + -ndo', 'I am eating, she is speaking', 'estou comendo, ela está falando<br>Portugal says estou a comer.', s(1, l('estar'), t('gerund'))),
    tense('preterite', 'Preterite', { t: ['preterite'], n: FINITE, cells, en: 'past', pronouns, use: 'What happened and is over.' }),
    tense('imperfect', 'Imperfect', { t: ['imperfect'], n: FINITE, cells, en: 'imperfect', pronouns, use: 'What used to happen, or was going on.' }),
    point('comparison', 'More than: mais … que', 'she is taller than me', 'ela é mais alta do que eu<br>Maior, menor, melhor and pior stand alone: bigger, smaller, better, worse.', s(3, w('mais menos'), w('que'))),
    tense('imperative', 'Commands', { t: ['imperative', 'third-person', 'singular'], n: ['negative'], cells: null, en: 'imperative', use: 'Telling someone (você) what to do; in talk Brazil also uses the he form: fala!' }),
    tense('future', 'Future', { t: ['future'], n: FINITE, cells, en: 'future', pronouns, use: 'What will happen, in writing; talk prefers vou falar.' }),
    tense('conditional', 'Conditional', { t: ['conditional'], n: FINITE, cells, en: 'conditional', pronouns, use: 'What would happen, and polite requests: gostaria.' }),
    tense('subjunctive', 'Present subjunctive', { t: ['present', 'subjunctive'], cells, en: 'subjunctive', pronouns, use: 'After wishes, doubts and requests: quero que você fale.' }),
    tense('past-subjunctive', 'Past subjunctive', { t: ['imperfect', 'subjunctive', 'first-person', 'singular'], cells: null, en: 'past-subjunctive', match: [t('imperfect subjunctive')], use: 'Unreal conditions: se eu falasse, if I spoke.' }),
    tense('future-subjunctive', 'Future subjunctive', { t: ['future', 'subjunctive', 'first-person', 'singular'], cells: null, en: 'subjunctive', match: [t('future subjunctive')], use: 'After quando and se, about the future: quando eu falar, when I speak.' })
  ]
}
