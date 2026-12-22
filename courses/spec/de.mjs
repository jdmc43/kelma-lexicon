import { l, point, r, s, t, tense, w } from './kit.mjs'
const pronouns = { '1sg': 'ich', '2sg': 'du', '3sg': 'er / sie / es', '1pl': 'wir', '2pl': 'ihr', '3pl': 'sie / Sie' }
const FINITE = ['subjunctive', 'subjunctive-i', 'subjunctive-ii', 'imperative', 'participle', 'infinitive']
export default {
  tatoeba: 'deu',
  verbs: [['machen', 'do'], ['sehen', 'see'], ['arbeiten', 'work']],
  cues: { ich: '1sg', du: '2sg', er: '3sg', es: '3sg', man: '3sg', wir: '1pl', ihr: '2pl', sie: '3sg 3pl' },
  points: [
    point('gender', 'The: der, die, das', 'the man, the woman, the child', 'der Mann, die Frau, das Kind<br>Every noun is masculine (der), feminine (die) or neuter (das). Learn the article with the noun.', w('der die das')),
    point('a', 'A, not a: ein, eine, kein', 'a dog, a cat, no time', 'ein Hund, eine Katze, keine Zeit<br>Ein for masculine and neuter, eine for feminine. Kein is “not a”.', w('ein eine kein keine')),
    point('sein', 'To be: sein', 'I am tired, you are here', 'ich bin müde, du bist hier<br>Bin, bist, ist, sind, seid, sind.', l('sein')),
    point('haben', 'To have: haben', 'I have a dog, she has time', 'ich habe einen Hund, sie hat Zeit<br>Habe, hast, hat, haben, habt, haben.', l('haben')),
    tense('present', 'Present', { t: ['present'], n: FINITE, en: 'present', pronouns, use: 'What happens now, usually, or soon. Many verbs change their vowel for du and er: ich sehe, du siehst.' }),
    point('plural', 'Plural', 'the children, the women, the cars', 'die Kinder, die Frauen, die Autos<br>Always die. The ending is -e, -er, -n, -en, -s or none, often with an umlaut: learn it with the noun.', t('plural', { pos: 'noun', every: true })),
    point('nicht', 'Not: nicht', 'I don’t know, he isn’t here', 'Ich weiß nicht, er ist nicht hier<br>Nicht goes near the end, before what it denies. Not a: kein.', w('nicht')),
    point('questions', 'Question words', 'What is that? Where do you live? Who is it?', 'Was ist das? Wo wohnst du? Wer ist es?<br>The verb comes right after the question word.', w('was wer wo wann wie warum wohin woher wen wem welche welcher welches wieviel')),
    point('accusative', 'Accusative: den, einen, ihn', 'I see the man, I have a dog, she loves him', 'Ich sehe den Mann, ich habe einen Hund, sie liebt ihn<br>The person or thing the verb acts on. Only masculine articles change.', w('den einen meinen deinen seinen ihren unseren keinen ihn mich dich')),
    point('possessive', 'My, your, his: mein, dein, sein', 'my father, your mother, her book', 'mein Vater, deine Mutter, ihr Buch<br>The endings are ein’s and eine’s.', w('mein meine meiner meinem meines dein deine deiner deinem seine seiner seinem ihre ihrer ihrem unser unsere unserer unserem euer eure')),
    point('modals', 'Can, must, want: können, müssen, wollen', 'I can swim, we must go', 'Ich kann schwimmen, wir müssen gehen<br>The modal is conjugated and the other verb waits at the end as an infinitive.', l('können', 'müssen', 'wollen', 'dürfen', 'sollen', 'mögen')),
    point('dative', 'Dative: dem, der, mir, dir', 'I help the man, give me the book, with the woman', 'Ich helfe dem Mann, gib mir das Buch, mit der Frau<br>To or for whom, and always after mit, nach, bei, von, zu, aus and seit.', w('dem einem meinem deinem seinem ihrem unserem keinem mir dir ihm ihnen vom zum zur beim')),
    point('perfect-haben', 'Past: haben + participle', 'I did it, we saw the film', 'Ich habe es gemacht, wir haben den Film gesehen<br>The everyday past. The participle (ge-…-t or ge-…-en) goes to the end.', s(8, l('haben'), t('participle past'))),
    point('perfect-sein', 'Past: sein + participle', 'I went, she came home', 'Ich bin gegangen, sie ist nach Hause gekommen<br>Verbs of moving and changing take sein.', s(8, l('sein'), t('participle past'))),
    point('separable', 'Verbs that split', 'I get up, he calls you', 'Ich stehe auf, er ruft dich an<br>Aufstehen, anrufen: the first part goes to the end of the sentence.', r(' (auf|an|ab|aus|ein|mit|vor|zu|zurück|weg|los|nach|hin|her|statt|teil|fern|um)[.!?]*$')),
    point('weil', 'Because, that, if: verb last', 'because he is ill, that she comes', 'weil er krank ist, dass sie kommt<br>After weil, dass, ob, wenn and als, the verb goes to the end.', w('weil dass ob wenn als obwohl damit bevor nachdem')),
    tense('past', 'Simple past', { t: ['preterite'], n: FINITE, en: 'past', pronouns, use: 'War, hatte and the modals in talk; every verb in writing.' }),
    point('adjectives', 'Adjective endings', 'a good man, the red car, with old friends', 'ein guter Mann, das rote Auto, mit alten Freunden<br>Before a noun the adjective takes an ending; after sein it takes none.', t('strong', { pos: 'adj' }), t('weak', { pos: 'adj' }), t('mixed', { pos: 'adj' })),
    point('reflexive', 'Oneself: sich', 'he washes, I’m looking forward to it', 'er wäscht sich, ich freue mich darauf<br>Mich, dich, sich, uns, euch, sich.', w('sich')),
    point('comparison', 'More than: -er als', 'she is taller than me, as big as', 'sie ist größer als ich, so groß wie<br>Most: am größten. Better: besser, more: mehr.', t('comparative', { pos: 'adj' }), s(3, w('mehr weniger lieber besser'), w('als'))),
    tense('imperative', 'Commands: du', { t: ['imperative', 'second-person', 'singular'], cells: null, en: 'imperative', use: 'The du form without -st: Mach! Polite: Machen Sie!' }),
    point('future', 'Will: werden + infinitive', 'I will do it, it will rain', 'Ich werde es machen, es wird regnen<br>Werde, wirst, wird, werden. For plans, the present is more usual.', s(8, l('werden'), t('infinitive'))),
    point('passive', 'Is done: werden + participle', 'the car is being repaired', 'Das Auto wird repariert<br>Past: wurde repariert.', s(8, l('werden'), t('participle past'))),
    point('zu', 'To: zu + infinitive', 'I’m trying to sleep, in order to learn', 'Ich versuche zu schlafen, um zu lernen', s(0, w('zu'), t('infinitive')), t('infinitive-zu')),
    point('genitive', 'Genitive: des, -s', 'the man’s car, because of the weather', 'das Auto des Mannes, wegen des Wetters<br>Masculine and neuter nouns add -s or -es.', w('des eines meines deines seines ihres unseres')),
    point('would', 'Would: würde, hätte, wäre', 'I would do that, if I had time', 'Ich würde das machen, wenn ich Zeit hätte<br>Würde + infinitive; hätte, wäre, könnte and möchte stand alone.', w('würde würdest würden würdet hätte hättest hätten hättet wäre wärst wären wärest könnte könntest könnten möchte möchtest möchten sollte sollten müsste müssten'))
  ]
}
