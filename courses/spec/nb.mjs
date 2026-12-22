import { l, point, s, t, tense, w } from './kit.mjs'
const NOT = ['passive', 'participle', 'subjunctive', 'imperative', 'infinitive', 'archaic', 'dated', 'informal', 'supine']
export default {
  tatoeba: 'nob',
  verbs: [['snakke', 'speak'], ['skrive', 'write'], ['lese', 'read']],
  points: [
    point('a', 'A: en, ei, et', 'a car, a door, a house', 'en bil, ei dør, et hus<br>Masculine en, feminine ei (or en), neuter et. Learn it with the noun.', w('en ei et')),
    point('definite', 'The: at the end of the noun', 'the car, the door, the house', 'bilen, døra, huset<br>-en, -a or -et.', t('definite singular', { pos: 'noun' })),
    point('plural', 'Plural', 'cars, houses, the cars', 'biler, hus, bilene<br>-er or nothing; the: -ene.', t('plural', { pos: 'noun' })),
    point('vaere', 'To be: være', 'I am tired, you are here', 'jeg er trøtt, du er her<br>Er for every person.', l('være')),
    point('ha', 'To have: ha', 'I have a dog', 'jeg har en hund<br>Har for every person.', l('ha')),
    tense('present', 'Present: -r', { t: ['present'], n: NOT, cells: null, en: 'present', use: 'One form for every person: jeg snakker, vi snakker.' }),
    point('ikke', 'Not: ikke', 'I don’t know, he isn’t here', 'Jeg vet ikke, han er ikke her<br>Ikke follows the verb.', w('ikke')),
    point('questions', 'Question words', 'What is that? Where do you live? Who is it?', 'Hva er det? Hvor bor du? Hvem er det?', w('hva hvem hvor når hvordan hvorfor hvilken hvilket hvilke')),
    point('objects', 'Me, you, him: meg, deg, ham', 'she loves him, give me the book', 'hun elsker ham, gi meg boka', w('meg deg ham henne oss dere dem')),
    point('possessive', 'My, your, his: min, din, hans', 'my car, my house, his friends', 'bilen min, huset mitt, vennene hans<br>Usually after the noun, which then says “the”.', w('min mi mitt mine din di ditt dine hans hennes vår vårt våre deres sin si sitt sine')),
    point('modals', 'Can, must, want: kan, må, vil', 'I can swim, we must go', 'jeg kan svømme, vi må gå', w('kan skal vil må bør kunne skulle ville måtte')),
    point('agreement', 'Adjectives agree: -t, -e', 'a big car, a big house, big cars', 'en stor bil, et stort hus, store biler<br>-t with et words, -e with plurals and after the.', t('neuter', { pos: 'adj' }), t('plural', { pos: 'adj' })),
    tense('past', 'Past', { t: ['past'], n: NOT, cells: null, en: 'past', use: '-et, -te or -de; strong verbs change their vowel: skrev.' }),
    point('perfect', 'Have done: har + participle', 'I have written, she has read', 'jeg har skrevet, hun har lest', s(2, w('har hadde'), t('participle past')), s(2, w('har hadde'), t('supine'))),
    point('imperative', 'Commands', 'speak!, write!, come here!', 'snakk!, skriv!, kom hit!', t('imperative', { every: true, pos: 'verb' })),
    point('reflexive', 'Oneself: seg', 'he washes', 'han vasker seg<br>Meg, deg, seg, oss, dere, seg.', w('seg')),
    point('som', 'Who, which, that: som', 'the man who lives here', 'mannen som bor her', w('som')),
    point('at', 'That, because, if: at, fordi, hvis', 'I think that he’s coming', 'jeg tror at han kommer<br>In these clauses ikke goes before the verb.', w('at fordi hvis når da om mens før')),
    point('comparison', 'More than: -ere enn', 'she is taller than me', 'hun er høyere enn meg', t('comparative', { pos: 'adj' }), s(3, w('mer mindre bedre'), w('enn'))),
    point('passive', 'Is done: bli, -s', 'it is sold here, he was seen', 'det selges her, han ble sett', t('passive', { pos: 'verb', every: true }), s(2, l('bli'), t('participle past')))
  ]
}
