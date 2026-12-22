import { l, point, pos, r, s, t, tense, w } from './kit.mjs'
const pronouns = { '1sg': 'io', '2sg': 'tu', '3sg': 'lui / lei', '1pl': 'noi', '2pl': 'voi', '3pl': 'loro' }
const FINITE = ['subjunctive', 'imperative', 'participle', 'gerund', 'historic']
export default {
  tatoeba: 'ita',
  verbs: [['parlare', 'speak'], ['vedere', 'see'], ['dormire', 'sleep']],
  cues: { io: '1sg', tu: '2sg', lui: '3sg', lei: '3sg', noi: '1pl', voi: '2pl', loro: '3pl' },
  points: [
    point('gender', 'The and a: il, lo, la, un, una', 'the book, the student, the house, a house', 'il libro, lo studente, la casa, una casa<br>Il before most consonants, lo before s + consonant, z, gn or ps, l’ before a vowel; la is feminine.', w('il lo la l un uno una')),
    point('plural', 'Plural: -i, -e', 'the books, the houses, the students', 'i libri, le case, gli studenti<br>-o and -e become -i, feminine -a becomes -e.', w('i gli le'), t('plural', { pos: 'noun' })),
    point('contractions', 'Nel, del, al, sul', 'in the garden, of the city, at the cinema', 'nel giardino, della città, al cinema<br>A, da, di, in and su join the article.', w('nel nella nei nelle nello negli del della dei delle dello degli al alla ai alle allo agli dal dalla dai dalle dallo dagli sul sulla sui sulle sullo sugli')),
    point('essere', 'To be: essere', 'I am tired, it’s late', 'sono stanco, è tardi<br>Sono, sei, è, siamo, siete, sono.', l('essere')),
    point('avere', 'To have: avere', 'I have a dog, I’m hungry', 'ho un cane, ho fame<br>Italian “has” hunger, thirst, fear and years.', l('avere')),
    tense('present', 'Present', { t: ['present'], n: FINITE, en: 'present', pronouns, use: 'What happens now or usually.' }),
    point('non', 'Not: non', 'I don’t speak German', 'Non parlo tedesco<br>Non goes right before the verb.', w('non')),
    point('ce', 'There is: c’è, ci sono', 'there is a problem, there are two chairs', 'c’è un problema, ci sono due sedie', s(0, w('ci c'), l('essere')), r('‹c[’\']è')),
    point('agreement', 'Adjectives agree', 'a white house, white cars', 'una casa bianca, macchine bianche<br>The adjective takes the noun’s gender and number.', t('feminine', { pos: 'adj' }), t('plural', { pos: 'adj' })),
    point('possessive', 'My, your: il mio, la mia', 'my book, my sister', 'il mio libro, mia sorella<br>With the article, except before one close relative.', w('mio mia miei mie tuo tua tuoi tue suo sua suoi sue nostro nostra nostri nostre vostro vostra vostri vostre')),
    point('questions', 'Question words', 'What are you doing? Where is it? Who is it?', 'Che cosa fai? Dov’è? Chi è?', w('chi cosa dove quando come perché quanto quanta quanti quante quale quali')),
    point('piacere', 'To like: piacere', 'I like coffee, she likes books', 'mi piace il caffè, le piacciono i libri<br>The thing liked is the subject: it “is pleasing to me”.', l('piacere')),
    point('object-pronouns', 'Object pronouns: mi, ti, lo, la, gli, le', 'I see him, she gives me the book', 'lo vedo, mi dà il libro<br>They go before the conjugated verb, or onto the end of an infinitive.', s(0, w('mi ti lo la gli le ci vi li'), pos('verb'))),
    point('reflexive', 'Oneself: si', 'he washes, they get up', 'si lava, si alzano<br>The pronoun matches the subject: mi, ti, si, ci, vi, si.', w('si')),
    point('perfect-avere', 'Past: avere + participle', 'I spoke, we saw the film', 'ho parlato, abbiamo visto il film<br>The everyday past. The participle ends in -ato, -uto or -ito, and many are irregular.', s(1, l('avere'), t('participle past'))),
    point('perfect-essere', 'Past: essere + participle', 'I went, she arrived', 'sono andato, è arrivata<br>Verbs of moving and changing take essere, and the participle agrees with the subject.', s(1, l('essere'), t('participle past'))),
    point('progressive', 'Doing now: stare + -ndo', 'I am speaking, they are sleeping', 'sto parlando, stanno dormendo', s(1, l('stare'), t('gerund'))),
    tense('imperfect', 'Imperfect', { t: ['imperfect'], n: FINITE, en: 'imperfect', pronouns, use: 'What used to happen, or was going on.' }),
    point('comparison', 'More than: più … di, più … che', 'she is taller than me', 'è più alta di me<br>Di before a person or thing, che between two qualities. Migliore and peggiore: better, worse.', s(3, w('più meno'), w('di del della dei delle che'))),
    tense('imperative', 'Commands: tu', { t: ['imperative', 'second-person', 'singular'], n: ['negative', 'formal'], cells: null, en: 'imperative', use: 'Telling one person you know what to do. Not to: non + infinitive.' }),
    tense('future', 'Future', { t: ['future'], n: FINITE, en: 'future', pronouns, use: 'What will happen, and guesses: sarà tardi, it must be late.' }),
    tense('conditional', 'Conditional', { t: ['conditional'], n: FINITE, en: 'conditional', pronouns, use: 'What would happen, and polite requests: vorrei.' }),
    tense('subjunctive', 'Present subjunctive', { t: ['present', 'subjunctive', 'first-person', 'singular'], cells: null, en: 'subjunctive', match: [t('present subjunctive')], use: 'After wishes, doubts and opinions: penso che parli.' }),
    tense('past-subjunctive', 'Past subjunctive', { t: ['imperfect', 'subjunctive', 'first-person', 'singular'], cells: null, en: 'past-subjunctive', match: [t('imperfect subjunctive')], use: 'Unreal conditions: se parlassi, if I spoke.' }),
    tense('historic', 'Passato remoto', { t: ['historic', 'past', 'third-person', 'singular'], cells: null, en: 'past', match: [t('historic past')], use: 'The past of books and stories; the south says it too.' })
  ]
}
