import { l, point, s, t, tense, w } from './kit.mjs'
const NOT = ['passive', 'participle', 'subjunctive', 'imperative', 'infinitive', 'archaic', 'dated', 'informal', 'supine']
export default {
  tatoeba: 'swe',
  verbs: [['tala', 'speak'], ['skriva', 'write'], ['läsa', 'read']],
  points: [
    point('a', 'A: en, ett', 'a car, a house', 'en bil, ett hus<br>Most nouns are en words, the others ett words. Learn it with the noun.', w('en ett')),
    point('definite', 'The: at the end of the noun', 'the car, the house, the woman', 'bilen, huset, kvinnan<br>En words add -en or -n, ett words -et or -t.', t('definite singular', { pos: 'noun' })),
    point('plural', 'Plural', 'cars, houses, the cars', 'bilar, hus, bilarna<br>-or, -ar, -er, -n or nothing; the: -na or -en.', t('plural', { pos: 'noun', not: 'archaic' })),
    point('vara', 'To be: vara', 'I am tired, you are here', 'jag är trött, du är här<br>Är for every person.', l('vara')),
    point('ha', 'To have: ha', 'I have a dog', 'jag har en hund<br>Har for every person.', l('ha')),
    tense('present', 'Present: -r', { t: ['present'], n: NOT, cells: null, en: 'present', use: 'One form for every person: jag talar, vi talar.' }),
    point('inte', 'Not: inte', 'I don’t know, he isn’t here', 'Jag vet inte, han är inte här<br>Inte follows the verb.', w('inte')),
    point('questions', 'Question words', 'What is that? Where do you live? Who is it?', 'Vad är det? Var bor du? Vem är det?', w('vad vem var när hur varför vilken vilket vilka vart')),
    point('objects', 'Me, you, him: mig, dig, honom', 'she loves him, give me the book', 'hon älskar honom, ge mig boken', w('mig dig honom henne oss er dem')),
    point('possessive', 'My, your, his: min, din, hans', 'my car, my house, his friends', 'min bil, mitt hus, hans vänner<br>Min with en words, mitt with ett words, mina with plurals.', w('min mitt mina din ditt dina hans hennes vår vårt våra er ert era deras sin sitt sina')),
    point('modals', 'Can, must, want: kan, måste, vill', 'I can swim, we must go', 'jag kan simma, vi måste gå', w('kan måste vill ska får bör kunde ville skulle')),
    point('agreement', 'Adjectives agree: -t, -a', 'a big car, a big house, big cars', 'en stor bil, ett stort hus, stora bilar<br>-t with ett words, -a with plurals and after the.', t('neuter', { pos: 'adj' }), t('plural', { pos: 'adj' })),
    tense('past', 'Past', { t: ['preterite'], n: NOT, cells: null, en: 'past', use: '-ade, -de or -te; strong verbs change their vowel: skrev.' }),
    point('perfect', 'Have done: har + supine', 'I have written, she has spoken', 'jag har skrivit, hon har talat', s(2, w('har hade'), t('supine'))),
    point('future', 'Will: ska, kommer att', 'I will read, it will rain', 'jag ska läsa, det kommer att regna<br>Ska for plans, kommer att for what will just happen.', s(3, w('ska skall'), t('infinitive')), s(0, w('kommer'), w('att'))),
    point('word-order', 'The verb comes second', 'Today I’m working, then he came', 'I dag arbetar jag, sedan kom han<br>When something else comes first, the subject moves after the verb.', s(2, w('idag dag nu då sedan ibland ofta här där'), t('present', { pos: 'verb' }), w('jag du han hon vi ni de det'))),
    point('imperative', 'Commands', 'speak!, write!, come here!', 'tala!, skriv!, kom hit!', t('imperative', { every: true, pos: 'verb' })),
    point('reflexive', 'Oneself: sig', 'he washes', 'han tvättar sig<br>Mig, dig, sig, oss, er, sig.', w('sig')),
    point('som', 'Who, which, that: som', 'the man who lives here', 'mannen som bor här', w('som')),
    point('att', 'That, because, if: att, eftersom, om', 'I think that he’s coming', 'jag tror att han kommer<br>In these clauses inte goes before the verb: att han inte kommer.', w('att eftersom om när medan innan')),
    point('comparison', 'More than: -are än', 'she is taller than me', 'hon är längre än jag', t('comparative', { pos: 'adj' }), s(3, w('mer mindre bättre'), w('än'))),
    point('passive', 'Is done: -s', 'the door is opened, it is sold here', 'dörren öppnas, det säljs här', t('passive', { pos: 'verb', every: true }))
  ]
}
