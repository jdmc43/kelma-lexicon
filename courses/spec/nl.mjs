import { l, only, PERSONS, point, r, s, t, tense, w } from './kit.mjs'
const odd = ['imperative', 'subjunctive', 'participle', 'archaic', 'Flanders', 'colloquial', 'dated', 'formal', 'infinitive']
const present = { '1sg': { ...PERSONS['1sg'] }, '3sg': { ...PERSONS['3sg'] }, pl: { t: ['plural'], en: 'we' } }
export default {
  tatoeba: 'nld',
  verbs: [['maken', 'make'], ['drinken', 'drink'], ['werken', 'work']],
  cues: { ik: '1sg', hij: '3sg', zij: '3sg', het: '3sg', wij: 'pl', we: 'pl', jullie: 'pl' },
  points: [
    point('the', 'The: de, het', 'the man, the house', 'de man, het huis<br>De for common nouns and every plural, het for neuter ones.', w('de het')),
    point('a', 'A, not a: een, geen', 'a dog, no time', 'een hond, geen tijd', w('een geen')),
    point('zijn', 'To be: zijn', 'I am tired, you are here', 'ik ben moe, jij bent hier<br>Ben, bent, is, zijn.', l('zijn')),
    point('hebben', 'To have: hebben', 'I have a dog, she has time', 'ik heb een hond, zij heeft tijd<br>Heb, hebt, heeft, hebben.', l('hebben')),
    tense('present', 'Present', { t: ['present'], n: odd, cells: present, en: 'present', pronouns: { '1sg': 'ik', '3sg': 'hij / zij', pl: 'wij / jullie / zij' }, use: 'Ik takes the stem, jij and hij add -t, the plural is the infinitive.' }),
    point('plural', 'Plural: -en, -s', 'the books, the tables', 'de boeken, de tafels', t('plural', { pos: 'noun' })),
    point('niet', 'Not: niet', 'I don’t know, he isn’t here', 'Ik weet het niet, hij is niet hier<br>Not a: geen.', w('niet')),
    point('questions', 'Question words', 'What is that? Where do you live? Who is it?', 'Wat is dat? Waar woon je? Wie is het?', w('wat wie waar wanneer hoe waarom welke welk hoeveel')),
    point('possessive', 'My, your, his: mijn, jouw, zijn', 'my father, our house', 'mijn vader, ons huis', w('mijn jouw uw haar ons onze hun')),
    point('objects', 'Me, you, him: mij, jou, hem', 'she loves him, give me the book', 'zij houdt van hem, geef mij het boek', w('mij me jou hem haar hen ons')),
    point('modals', 'Can, must, want: kunnen, moeten, willen', 'I can swim, we must go', 'Ik kan zwemmen, we moeten gaan<br>The other verb goes to the end as an infinitive.', l('kunnen', 'moeten', 'willen', 'mogen', 'zullen')),
    point('adjectives', 'Adjectives: -e', 'the big house, a big house, a big dog', 'het grote huis, een groot huis, een grote hond<br>Add -e before a noun, except after een with a het noun.', t('indefinite positive plural', { pos: 'adj' })),
    point('perfect-hebben', 'Past: hebben + participle', 'I made it, we worked', 'Ik heb het gemaakt, we hebben gewerkt<br>Ge- + stem + -t, -d or -en, at the end.', s(8, l('hebben'), t('participle past'))),
    point('perfect-zijn', 'Past: zijn + participle', 'I went, she came home', 'Ik ben gegaan, ze is thuisgekomen<br>Verbs of moving and changing take zijn.', s(8, l('zijn'), t('participle past'))),
    point('progressive', 'Doing now: aan het', 'I am working', 'Ik ben aan het werken', r('‹aan het \\p{L}+en›')),
    point('separable', 'Verbs that split', 'I get up, he calls you', 'Ik sta op, hij belt je op<br>Opstaan, opbellen: the first part goes to the end.', r(' (op|aan|af|uit|in|mee|voor|toe|terug|weg|na|door|over|neer)[.!?]*$')),
    tense('past', 'Simple past', { t: ['past', 'singular'], n: odd, cells: { sg: { t: ['singular'], en: 'I' } }, en: 'past', use: '-te or -de (plural -ten, -den); strong verbs change their vowel: dronk.' }),
    point('omdat', 'Because, that, if: verb last', 'because he is ill, that she comes', 'omdat hij ziek is, dat ze komt', w('omdat dat als of toen terwijl voordat nadat')),
    point('going-to', 'Going to: gaan', 'I’m going to work', 'Ik ga werken', s(5, l('gaan'), t('infinitive'))),
    point('comparison', 'More than: -er dan', 'she is taller than me', 'zij is groter dan ik<br>Better: beter, more: meer.', t('comparative', { pos: 'adj' }), s(3, w('meer minder beter liever'), w('dan'))),
    point('te', 'To: te + infinitive', 'I’m trying to sleep', 'Ik probeer te slapen<br>In order to: om … te.', s(0, w('te'), t('infinitive'))),
    point('reflexive', 'Oneself: zich', 'he washes', 'hij wast zich<br>Me, je, zich, ons, je, zich.', w('zich')),
    point('er', 'There: er', 'there is a problem, there are people', 'er is een probleem, er zijn mensen', w('er')),
    point('passive', 'Is done: worden + participle', 'the car is being repaired', 'De auto wordt gerepareerd', s(8, l('worden'), t('participle past')))
  ]
}
