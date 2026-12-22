import { l, point, s, t, tense, w } from './kit.mjs'
const NOT = ['passive', 'participle', 'subjunctive', 'imperative', 'infinitive', 'archaic', 'dated', 'informal', 'supine']
export default {
  tatoeba: 'dan',
  verbs: [['tale', 'speak'], ['skrive', 'write'], ['læse', 'read']],
  points: [
    point('a', 'A: en, et', 'a car, a house', 'en bil, et hus<br>Most nouns are en words, the others et words. Learn it with the noun.', w('en et')),
    point('definite', 'The: at the end of the noun', 'the car, the house, the woman', 'bilen, huset, kvinden<br>En words add -en, et words -et.', t('definite singular', { pos: 'noun' })),
    point('plural', 'Plural', 'cars, houses, the cars', 'biler, huse, bilerne<br>-er, -e or nothing; the: -ne or -ene.', t('plural', { pos: 'noun' })),
    point('vaere', 'To be: være', 'I am tired, you are here', 'jeg er træt, du er her<br>Er for every person.', l('være')),
    point('have', 'To have: have', 'I have a dog', 'jeg har en hund<br>Har for every person.', l('have')),
    tense('present', 'Present: -r', { t: ['present'], n: NOT, cells: null, en: 'present', use: 'One form for every person: jeg taler, vi taler.' }),
    point('ikke', 'Not: ikke', 'I don’t know, he isn’t here', 'Jeg ved det ikke, han er her ikke<br>Ikke follows the verb.', w('ikke')),
    point('questions', 'Question words', 'What is that? Where do you live? Who is it?', 'Hvad er det? Hvor bor du? Hvem er det?', w('hvad hvem hvor hvornår hvordan hvorfor hvilken hvilket hvilke')),
    point('objects', 'Me, you, him: mig, dig, ham', 'she loves him, give me the book', 'hun elsker ham, giv mig bogen', w('mig dig ham hende os jer dem')),
    point('possessive', 'My, your, his: min, din, hans', 'my car, my house, his friends', 'min bil, mit hus, hans venner<br>Min with en words, mit with et words, mine with plurals.', w('min mit mine din dit dine hans hendes vores jeres deres sin sit sine')),
    point('modals', 'Can, must, want: kan, skal, vil', 'I can swim, we must go', 'jeg kan svømme, vi skal gå', w('kan skal vil må bør kunne skulle ville måtte')),
    point('agreement', 'Adjectives agree: -t, -e', 'a big car, a big house, big cars', 'en stor bil, et stort hus, store biler<br>-t with et words, -e with plurals and after the.', t('neuter', { pos: 'adj' }), t('plural', { pos: 'adj' })),
    tense('past', 'Past', { t: ['past'], n: NOT, cells: null, en: 'past', use: '-ede or -te; strong verbs change their vowel: skrev.' }),
    point('perfect', 'Have done: har + participle', 'I have written, she has spoken', 'jeg har skrevet, hun har talt<br>Verbs of moving take er: han er gået.', s(2, w('har havde'), t('participle past')), s(1, w('er var'), t('participle past'))),
    point('imperative', 'Commands', 'speak!, write!, come here!', 'tal!, skriv!, kom her!', t('imperative', { every: true, pos: 'verb' })),
    point('reflexive', 'Oneself: sig', 'he washes', 'han vasker sig<br>Mig, dig, sig, os, jer, sig.', w('sig')),
    point('der', 'There is; who, which: der, som', 'there is a problem, the man who lives here', 'der er et problem, manden der bor her', w('der som')),
    point('at', 'That, because, if: at, fordi, hvis', 'I think that he’s coming', 'jeg tror, at han kommer<br>In these clauses ikke goes before the verb.', w('at fordi hvis når da om mens før')),
    point('comparison', 'More than: -ere end', 'she is taller than me', 'hun er højere end mig', t('comparative', { pos: 'adj' }), s(3, w('mere mindre bedre'), w('end'))),
    point('passive', 'Is done: blive, -s', 'it is sold here, he was seen', 'det sælges her, han blev set', t('passive', { pos: 'verb', every: true }), s(2, l('blive'), t('participle past')))
  ]
}
