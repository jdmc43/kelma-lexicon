import { l, point, pos, s, t, tense, w } from './kit.mjs'
const pronouns = { '1sg': 'yo', '2sg': 'tú', '3sg': 'él / ella / usted', '1pl': 'nosotros', '2pl': 'vosotros', '3pl': 'ellos / ustedes' }
const FINITE = ['subjunctive', 'imperative', 'participle', 'gerund', 'with-voseo']
export default {
  tatoeba: 'spa',
  verbs: [['hablar', 'speak'], ['comer', 'eat'], ['vivir', 'live']],
  cues: { yo: '1sg', tú: '2sg', él: '3sg', ella: '3sg', usted: '3sg', nosotros: '1pl', nosotras: '1pl', vosotros: '2pl', ellos: '3pl', ellas: '3pl', ustedes: '3pl' },
  points: [
    point('gender', 'The and a: el, la, un, una', 'the book, the house, a book, a house', 'el libro, la casa, un libro, una casa<br>Every noun is masculine (el, un) or feminine (la, una). Most in -o are masculine, most in -a feminine.', w('el la un una')),
    point('plural', 'Plural: -s, -es', 'the books, the cities', 'los libros, las ciudades<br>Add -s after a vowel and -es after a consonant. The is los or las.', w('los las'), t('plural', { pos: 'noun' })),
    point('ser', 'To be: ser', 'I am from Mexico, she is tall', 'Soy de México, ella es alta<br>Ser says what something is: identity, origin, qualities, time.', l('ser')),
    point('estar', 'To be: estar', 'I am tired, the bank is here', 'Estoy cansado, el banco está aquí<br>Estar says how or where something is: states and places.', l('estar')),
    tense('present', 'Present', { t: ['present'], n: FINITE, en: 'present', pronouns, use: 'What happens now or usually.' }),
    point('no', 'Not: no', 'I don’t speak German', 'No hablo alemán<br>No goes right before the verb.', w('no')),
    point('hay', 'There is, there are: hay', 'there is a problem, there are two chairs', 'hay un problema, hay dos sillas<br>Hay never changes in the present.', w('hay')),
    point('agreement', 'Adjectives agree', 'a white house, white cars', 'una casa blanca, coches blancos<br>The adjective takes the noun’s gender and number, and usually follows it.', t('feminine', { pos: 'adj' }), t('plural', { pos: 'adj' })),
    point('possessive', 'My, your, his: mi, tu, su', 'my sister, your friends, their house', 'mi hermana, tus amigos, su casa<br>They take -s before a plural; nuestro and vuestro agree in gender too.', w('mi mis tu tus su sus nuestro nuestra nuestros nuestras vuestro vuestra')),
    point('questions', 'Question words', 'What do you want? Where is it? Who are they?', '¿Qué quieres? ¿Dónde está? ¿Quiénes son?<br>Question words carry a written accent.', w('qué quién quiénes dónde cuándo cómo cuánto cuánta cuántos cuántas cuál cuáles')),
    point('gustar', 'To like: gustar', 'I like coffee, she likes books', 'me gusta el café, le gustan los libros<br>The thing liked is the subject: it “is pleasing to me”.', l('gustar')),
    point('object-pronouns', 'Object pronouns: me, te, lo, la, le', 'I see him, she gives me the book', 'lo veo, me da el libro<br>They go before the conjugated verb, or onto the end of an infinitive.', s(0, w('me te lo la le nos os les'), pos('verb'))),
    point('reflexive', 'Oneself: se', 'he washes, they get up', 'se lava, se levantan<br>The pronoun matches the subject: me, te, se, nos, os, se.', w('se')),
    point('going-to', 'Going to: ir a', 'I’m going to eat, they’re going to travel', 'voy a comer, van a viajar<br>Ir in the present, a, then the infinitive.', s(0, l('ir'), w('a'), t('infinitive'))),
    point('progressive', 'Doing now: estar + -ndo', 'I am eating, she is speaking', 'estoy comiendo, está hablando<br>-ar verbs take -ando, the others -iendo.', s(1, l('estar'), t('gerund'))),
    tense('preterite', 'Preterite', { t: ['preterite'], n: FINITE, en: 'past', pronouns, use: 'What happened once and is over.' }),
    tense('imperfect', 'Imperfect', { t: ['imperfect'], n: FINITE, en: 'imperfect', pronouns, use: 'What used to happen, or was going on.' }),
    point('perfect', 'Have done: haber + participle', 'I have eaten, we have seen it', 'he comido, lo hemos visto<br>Haber (he, has, ha, hemos, habéis, han), then the participle in -ado or -ido.', s(1, l('haber'), t('participle past'))),
    point('por-para', 'For: por and para', 'this is for you, thanks for everything', 'esto es para ti, gracias por todo<br>Para looks ahead (goal, person, deadline), por back (cause, exchange, through).', w('por para')),
    point('comparison', 'More than: más … que', 'she is taller than me, less than before', 'es más alta que yo, menos que antes<br>Mejor and peor stand alone: better, worse.', s(3, w('más menos'), w('que')), s(3, w('tan tanto tanta tantos tantas'), w('como'))),
    tense('imperative', 'Commands: tú', { t: ['imperative', 'second-person', 'singular'], n: ['negative', 'formal', 'with-voseo'], cells: null, en: 'imperative', use: 'Telling one person you know what to do.' }),
    tense('future', 'Future', { t: ['future'], n: FINITE, en: 'future', pronouns, use: 'What will happen: the endings go on the whole infinitive.' }),
    tense('conditional', 'Conditional', { t: ['conditional'], n: FINITE, en: 'conditional', pronouns, use: 'What would happen, and polite requests.' }),
    tense('subjunctive', 'Present subjunctive', { t: ['present', 'subjunctive'], n: ['with-voseo'], en: 'subjunctive', pronouns, use: 'After wishes, doubts and requests: quiero que hables.' }),
    tense('past-subjunctive', 'Past subjunctive', { t: ['imperfect', 'subjunctive', 'first-person', 'singular'], cells: null, en: 'past-subjunctive', match: [t('imperfect subjunctive')], use: 'Unreal conditions and wishes in the past: si hablara, if I spoke.' })
  ]
}
