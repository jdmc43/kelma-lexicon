import { l, point, pos, r, s, t, tense, w } from './kit.mjs'
const pronouns = { '1sg': 'eu', '2sg': 'tu', '3sg': 'el / ea', '1pl': 'noi', '2pl': 'voi', '3pl': 'ei / ele' }
const FINITE = ['subjunctive', 'imperative', 'participle', 'gerund']
export default {
  tatoeba: 'ron',
  verbs: [['lucra', 'work'], ['vedea', 'see'], ['dormi', 'sleep']],
  cues: { eu: '1sg', tu: '2sg', el: '3sg', ea: '3sg', noi: '1pl', voi: '2pl', ei: '3pl', ele: '3pl' },
  points: [
    point('a', 'A: un, o', 'a man, a house', 'un om, o casă<br>Un for masculine and neuter nouns, o for feminine.', w('un o')),
    point('definite', 'The: at the end of the noun', 'the man, the house, the book', 'omul, casa, cartea<br>Romanian joins “the” to the noun: -ul, -le, -a.', t('definite nominative singular', { pos: 'noun' })),
    point('plural', 'Plural', 'men, houses, trains', 'oameni, case, trenuri<br>Masculine -i, feminine -e or -i, neuter -uri or -e. The: -i, -le.', t('plural', { pos: 'noun' })),
    point('fi', 'To be: a fi', 'I am tired, you are here', 'sunt obosit, ești aici<br>Sunt, ești, este (e), suntem, sunteți, sunt.', l('fi')),
    point('avea', 'To have: a avea', 'I have a dog, she has time', 'am un câine, ea are timp<br>Am, ai, are, avem, aveți, au.', l('avea')),
    tense('present', 'Present', { t: ['present'], n: FINITE, en: 'present', pronouns, use: 'What happens now or usually.' }),
    point('nu', 'Not: nu', 'I don’t know', 'Nu știu<br>Nu goes before the verb; n- before a vowel: n-am.', w('nu n')),
    point('agreement', 'Adjectives agree', 'a white house, white cars', 'o casă albă, mașini albe<br>The adjective follows the noun and takes its gender and number.', t('feminine', { pos: 'adj' }), t('plural', { pos: 'adj' })),
    point('possessive', 'My, your: meu, mea, tău, ta', 'my brother, my sister', 'fratele meu, sora mea<br>After the noun, which carries “the”.', w('meu mea mei mele tău ta tăi tale său sa săi sale nostru noastră noștri noastre vostru voastră voștri voastre lui ei lor')),
    point('questions', 'Question words', 'What are you doing? Where is it? Who is it?', 'Ce faci? Unde este? Cine este?', w('ce cine unde când cum cât câtă câți câte care')),
    point('object-pronouns', 'Object pronouns: îl, o, îmi, îți', 'I see him, she gives me the book', 'îl văd, îmi dă cartea<br>Short forms before the verb: mă, te, îl, o, ne, vă, îi, le; îmi, îți, îi, ne, vă, le.', w('mă te îl îmi îți îi ne vă le')),
    point('reflexive', 'Oneself: se', 'he washes, they get up', 'se spală, se ridică', w('se s')),
    point('sa', 'To do: să + verb', 'I want to eat, you must go', 'vreau să mănânc, trebuie să mergi<br>Where English uses “to”, Romanian says să and a conjugated verb.', w('să')),
    point('perfect', 'Past: am + participle', 'I worked, she saw', 'am lucrat, ea a văzut<br>Am, ai, a, am, ați, au, then the participle: the everyday past.', s(1, w('am ai a ați au'), t('participle past'))),
    point('future', 'Future: o să, voi', 'I will work, you will see', 'o să lucrez, voi lucra<br>O să + verb in talk; voi, vei, va, vom, veți, vor + infinitive in writing.', r('‹o să›'), s(0, w('voi vei va vom veți vor'), pos('verb'))),
    point('genitive', 'Of, to: -ului, -ei', 'the man’s house, I give the girl a book', 'casa omului, îi dau fetei o carte<br>One ending for “of the” and “to the”: masculine -ului, feminine -ei, plural -lor.', t('genitive definite', { pos: 'noun' })),
    tense('imperfect', 'Imperfect', { t: ['imperfect'], n: FINITE, en: 'imperfect', pronouns, use: 'What used to happen, or was going on.' }),
    point('comparison', 'More than: mai … decât', 'she is taller than me', 'este mai înaltă decât mine', s(3, w('mai'), w('decât'))),
    tense('imperative', 'Commands: tu', { t: ['imperative', 'second-person', 'singular'], n: ['negative'], cells: null, en: 'imperative', use: 'Telling one person you know what to do. Not to: nu + infinitive.' }),
    point('conditional', 'Would: aș, ai, ar', 'I would work, she would see', 'aș lucra, ea ar vedea<br>Aș, ai, ar, am, ați, ar, then the infinitive.', s(0, w('aș ar'), pos('verb'))),
    tense('pluperfect', 'Had done', { t: ['pluperfect', 'first-person', 'singular'], cells: null, en: 'pluperfect', match: [t('pluperfect')], use: 'What had happened before something else in the past.' })
  ]
}
