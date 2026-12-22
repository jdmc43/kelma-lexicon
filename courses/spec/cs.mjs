import { l, point, r, s, t, tense, w } from './kit.mjs'
const pronouns = { '1sg': 'já', '2sg': 'ty', '3sg': 'on / ona', '1pl': 'my', '2pl': 'vy', '3pl': 'oni' }
const FINITE = ['participle', 'imperative', 'dated', 'transgressive']
export default {
  tatoeba: 'ces',
  verbs: [['dělat', 'do'], ['mluvit', 'speak'], ['pracovat', 'work']],
  cues: { já: '1sg', ty: '2sg', on: '3sg m', ona: '3sg f', ono: '3sg n', my: '1pl', vy: '2pl', oni: '3pl pl' },
  points: [
    point('gender', 'Gender', 'castle, book, town: which gender?', 'hrad (masculine), kniha (feminine), město (neuter)<br>A consonant is usually masculine, -a feminine, -o neuter. There is no “the” or “a”.', t('nominative singular', { pos: 'noun' })),
    point('byt', 'To be: být', 'I am tired, this is a house', 'jsem unavený, to je dům<br>Jsem, jsi, je, jsme, jste, jsou.', l('být')),
    tense('present', 'Present', { t: ['present'], n: FINITE, en: 'present', pronouns, use: 'What happens now or usually. The ending says who, so já and ty are usually left out.' }),
    point('ne', 'Not: ne-', 'I don’t know, I’m not at home', 'nevím, nejsem doma<br>Ne- joins the verb.', r('‹ne(jsem|jsi|jsme|jste|jsou|ní|vím|víš|ví|mám|máš|má|chci|můžu|mohu|byl|bude|\\p{L}+(l|la|li|lo|m|š|me|te|jí|jou))›'), w('není ne')),
    point('questions', 'Question words', 'What is this? Where are you? Who is he?', 'Co je to? Kde jsi? Kdo je to?', w('co kdo kde kam kdy jak proč kolik jaký jaká jaké který která které čí odkud')),
    point('possessive', 'My, your, his: můj, tvůj, jeho', 'my house, my book, his friends', 'můj dům, moje kniha, jeho přátelé', w('můj moje má mé mého mojí mou mým mých tvůj tvoje tvá tvé tvého tvojí tvou náš naše našeho naší našich váš vaše vašeho vaší jeho její jejich svůj svoje své svou svého')),
    point('mit', 'To have: mít', 'I have a dog, she has time', 'mám psa, ona má čas<br>Mám, máš, má, máme, máte, mají.', l('mít')),
    point('accusative', 'Accusative: -u', 'I’m reading a book, I see my brother', 'čtu knihu, vidím bratra<br>The thing acted on: -a becomes -u, -e becomes -i; living masculine nouns take -a.', t('accusative singular', { pos: 'noun', every: true })),
    point('plural', 'Plural: -y, -i, -a', 'castles, books, towns', 'hrady, knihy, města', t('plural', { pos: 'noun', every: true })),
    point('past', 'Past: -l + jsem', 'I did, you spoke, he worked, she worked', 'dělal jsem, mluvil jsi, pracoval, pracovala<br>The -l form shows gender; jsem, jsi, jsme, jste say who. He, she and they need nothing.', t('participle past', { pos: 'verb', not: 'passive' })),
    point('locative', 'Locative: v, na, o', 'in Prague, at work, about the book', 'v Praze, na stole, o knize<br>Where something is, and what it’s about.', t('locative singular', { pos: 'noun', every: true }), s(1, w('v ve na o po při'), t('locative singular', { pos: 'noun' }))),
    point('genitive', 'Genitive', 'my brother’s house, without sugar', 'dům bratra, bez cukru<br>Of, from, without: masculine -u or -a, feminine -y or -e.', t('genitive singular', { pos: 'noun', every: true }), t('genitive plural', { pos: 'noun', every: true }), s(2, w('do od z ze bez u'), t('genitive', { pos: 'noun' }))),
    point('instrumental', 'Instrumental: s, -em, -ou', 'with my brother, by bus', 's bratrem, autobusem<br>With whom or by what: -em, feminine -ou.', t('instrumental singular', { pos: 'noun' }), t('instrumental plural', { pos: 'noun', every: true })),
    point('dative', 'Dative: mi, ti, mu, jí', 'give me the book, I’m cold', 'dej mi knihu, je mi zima', w('mi ti mu jí nám vám jim mně tobě')),
    point('agreement', 'Adjectives agree', 'a new house, a new book, new houses', 'nový dům, nová kniha, nové domy<br>-ý, -á, -é, and the noun’s case.', t('nominative', { pos: 'adj' }), t('accusative', { pos: 'adj' }), t('genitive', { pos: 'adj' })),
    point('se', 'Se, si', 'I’m learning, he’s called Jan', 'učím se, jmenuje se Jan<br>It sits in second place in the sentence.', w('se si')),
    point('infinitive', 'Want, can, must', 'I want to eat, I can help, we have to go', 'chci jíst, můžu pomoct, musíme jít', s(2, l('chtít', 'moci', 'muset', 'umět'), t('infinitive'))),
    point('future', 'Future: budu', 'I will be working, it will be cold', 'budu pracovat, bude zima<br>Budu + infinitive. A finished action uses a perfective verb’s present: udělám, I’ll do it.', w('budu budeš bude budeme budete budou')),
    tense('imperative', 'Commands', { t: ['imperative', 'second-person', 'singular'], cells: null, en: 'imperative', match: [t('imperative second-person', { every: true })], use: 'Add -te to a stranger or several people: dělejte.' }),
    point('comparison', 'More than: než', 'she is older than me', 'je starší než já<br>-ejší or -ší; better: lepší, worse: horší.', t('comparative', { pos: 'adj' }), w('než')),
    point('ze', 'That, because, if: že, protože, jestli', 'I think that he’s home', 'Myslím, že je doma<br>Always after a comma.', r(', (že|protože|jestli|když|aby|který|která|které|kteří)›')),
    point('by', 'Would: bych, bys, by', 'I would do it, if I knew', 'udělal bych to, kdybych věděl<br>The -l form with bych, bys, by, bychom, byste, by.', w('bych bys by bychom byste kdybych kdybys kdyby'))
  ]
}
