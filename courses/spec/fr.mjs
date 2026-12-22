import { l, point, pos, r, s, t, tense, w } from './kit.mjs'
const pronouns = { '1sg': 'je', '2sg': 'tu', '3sg': 'il / elle / on', '1pl': 'nous', '2pl': 'vous', '3pl': 'ils / elles' }
const FINITE = ['subjunctive', 'imperative', 'participle', 'gerund', 'historic']
export default {
  tatoeba: 'fra',
  verbs: [['parler', 'speak'], ['finir', 'finish'], ['vendre', 'sell']],
  cues: { je: '1sg', j: '1sg', "j'": '1sg', tu: '2sg', il: '3sg', elle: '3sg', on: '3sg', nous: '1pl', vous: '2pl', ils: '3pl', elles: '3pl' },
  points: [
    point('gender', 'The and a: le, la, un, une', 'the book, the house, a book, a house', 'le livre, la maison, un livre, une maison<br>Every noun is masculine (le, un) or feminine (la, une); l’ before a vowel.', w('le la l un une'), r('‹l[’\']')),
    point('plural', 'Plural: les, des, -s', 'the books, some houses', 'les livres, des maisons<br>The -s is written, not heard: listen to les and des.', w('les des'), t('plural', { pos: 'noun' })),
    point('etre', 'To be: être', 'I am tired, you are here', 'je suis fatigué, tu es ici<br>Suis, es, est, sommes, êtes, sont.', l('être')),
    point('avoir', 'To have: avoir', 'I have a dog, I’m twenty', 'j’ai un chien, j’ai vingt ans<br>French “has” years, hunger, thirst and fear. Ai, as, a, avons, avez, ont.', l('avoir')),
    tense('present', 'Present', { t: ['present'], n: FINITE, en: 'present', pronouns, use: 'What happens now or usually.' }),
    point('ne-pas', 'Not: ne … pas', 'I don’t speak German', 'Je ne parle pas allemand<br>Ne before the verb, pas after it. In talk ne often drops.', w('pas'), s(3, w('ne n'), w('jamais rien plus personne'))),
    point('il-y-a', 'There is: il y a', 'there is a problem, there are two chairs', 'il y a un problème, il y a deux chaises', r('‹y (a|avait|aura)›')),
    point('contractions', 'Du, des, au, aux', 'of the city, to the market, some bread', 'du village, au marché, du pain<br>De + le = du, à + le = au, de + les = des, à + les = aux. Du and de la also mean some.', w('du au aux')),
    point('agreement', 'Adjectives agree', 'a small house, white cars', 'une petite maison, des voitures blanches<br>Usually add -e for feminine and -s for plural.', t('feminine', { pos: 'adj' }), t('plural', { pos: 'adj' })),
    point('possessive', 'My, your, his: mon, ma, mes', 'my brother, my sister, my friends', 'mon frère, ma sœur, mes amis<br>They agree with the thing owned: son livre is his book or her book.', w('mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs')),
    point('questions', 'Questions: est-ce que, où, qui', 'Do you speak French? Where is it? Who is it?', 'Est-ce que tu parles français ? Où est-ce ? Qui est-ce ?', w('qui où quand comment pourquoi combien quel quelle quels quelles'), r('est-ce qu')),
    point('object-pronouns', 'Object pronouns: me, te, le, la, lui', 'I see him, she gives me the book', 'je le vois, elle me donne le livre<br>They go right before the verb.', s(0, w('me te le la les lui leur m t'), pos('verb'))),
    point('reflexive', 'Oneself: se', 'he washes, they get up', 'il se lave, ils se lèvent<br>The pronoun matches the subject: me, te, se, nous, vous, se.', w('se s')),
    point('y-en', 'There and some of it: y, en', 'I’m going there, I want some', 'j’y vais, j’en veux', w('y en')),
    point('going-to', 'Going to: aller', 'I’m going to eat, they’re going to leave', 'je vais manger, ils vont partir<br>Aller in the present, then the infinitive.', s(1, l('aller'), t('infinitive'))),
    point('perfect-avoir', 'Past: avoir + participle', 'I spoke, we saw the film', 'j’ai parlé, nous avons vu le film<br>The everyday past (passé composé).', s(1, l('avoir'), t('participle past'))),
    point('perfect-etre', 'Past: être + participle', 'I went, she arrived', 'je suis allé, elle est arrivée<br>Verbs of coming and going, and se verbs, take être; the participle agrees.', s(1, l('être'), t('participle past'))),
    tense('imperfect', 'Imperfect', { t: ['imperfect'], n: FINITE, en: 'imperfect', pronouns, use: 'What used to happen, or was going on.' }),
    point('comparison', 'More than: plus … que', 'she is taller than me', 'elle est plus grande que moi<br>Meilleur and mieux: better; pire: worse.', s(3, w('plus moins aussi'), w('que qu'))),
    tense('imperative', 'Commands: tu', { t: ['imperative', 'second-person', 'singular'], n: ['negative'], cells: null, en: 'imperative', use: 'Telling one person you know what to do; the vous form is the present without vous.' }),
    tense('future', 'Future', { t: ['future'], n: FINITE, en: 'future', pronouns, use: 'What will happen: the endings go on the infinitive.' }),
    tense('conditional', 'Conditional', { t: ['conditional'], n: FINITE, en: 'conditional', pronouns, use: 'What would happen, and polite requests: je voudrais.' }),
    tense('subjunctive', 'Present subjunctive', { t: ['present', 'subjunctive', 'third-person', 'plural'], cells: null, en: 'subjunctive', match: [t('present subjunctive')], use: 'After il faut que, wishes and doubts: il faut que je finisse.' }),
    tense('historic', 'Passé simple', { t: ['historic', 'past', 'third-person', 'singular'], cells: null, en: 'past', match: [t('historic past')], use: 'The past of books and stories; not used in talk.' })
  ]
}
