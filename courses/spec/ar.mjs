import { l, point, r, s, SEMITIC, t, tense, verbless, w } from './kit.mjs'
const pronouns = { '1sg': 'أنا', '2msg': 'أنتَ', '2fsg': 'أنتِ', '3msg': 'هو', '3fsg': 'هي', '1pl': 'نحن', '2pl': 'أنتم', '3pl': 'هم' }
const cells = { ...SEMITIC, '2pl': { t: ['second-person', 'plural', 'masculine'], en: 'you all' }, '3pl': { t: ['third-person', 'plural', 'masculine'], en: 'they' } }
const NOT = ['passive', 'subjunctive', 'jussive', 'imperative', 'participle']
export default {
  tatoeba: 'ara', verbless: true,
  verbs: [['ar:كَتَبَ', 'write'], ['ar:شَرِبَ', 'drink'], ['ar:عَمِلَ', 'work']],
  cues: { أنا: '1sg', أنت: '2msg 2fsg', هو: '3msg', هي: '3fsg', نحن: '1pl', أنتم: '2pl', هم: '3pl' },
  points: [
    point('al', 'The: ال', 'a book, the book, the sun', 'كِتَاب، الكِتَاب، الشَّمْس<br>There is no word for “a”. Before t, d, r, z, s, sh, n and l-like letters the l is not heard: ash-shams.', t('definite', { pos: 'noun' }), r('‹ال\\p{L}{2}')),
    point('gender', 'Gender: ة', 'a student (man), a student (woman), a car', 'طَالِب، طَالِبَة، سَيَّارَة<br>Words ending in ة are feminine, and so are a few without it: شمس, يد.', r('\\p{L}{2}ة›')),
    point('no-be', 'No “is” in the present', 'I am a student, the house is big', 'أَنَا طَالِب، البَيْتُ كَبِير<br>The two halves simply stand side by side.', verbless(r('^(أنا|أنت|هو|هي|نحن|أنتم|هم|هذا|هذه)›'))),
    point('this', 'This: هذا، هذه', 'this is a book, this car', 'هٰذَا كِتَاب، هٰذِهِ السَّيَّارَة<br>هذا for masculine, هذه for feminine and for groups of things.', w('هذا هذه ذلك تلك هؤلاء')),
    point('possessive', 'My, your, his: ي، ك، ه', 'my house, your book, her brother', 'بَيْتِي، كِتَابُكَ، أَخُوهَا<br>The owner joins the end of the noun: ‎-ي, ‎-ك, ‎-ه, ‎-ها, ‎-نا, ‎-كم, ‎-هم.', r('\\p{L}{3}(كم|هم|نا|ها)›')),
    point('idafa', 'Of: two nouns together', 'the student’s book, the door of the house', 'كِتَابُ الطَّالِب، بَابُ البَيْت<br>The thing owned comes first, without ال.', s(0, t('construct', { pos: 'noun' }), t('definite', { pos: 'noun' }))),
    tense('present', 'Present', { t: ['non-past', 'indicative', 'active'], n: NOT, cells, en: 'present', pronouns, use: 'What happens now or usually. The letter in front says who: أ, ت, ي, ن.' }),
    point('questions', 'Question words', 'What is this? Where are you? Who is he? Do you speak English?', 'مَا هٰذَا؟ أَيْنَ أَنْت؟ مَنْ هُوَ؟ هَلْ تَتَكَلَّمُ الإِنْجِلِيزِيَّة؟<br>A yes or no question starts with هل.', w('ما ماذا من أين متى كيف لماذا كم هل أي')),
    point('la', 'Not: لا', 'I don’t know, she doesn’t drink', 'لَا أَعْرِف، لَا تَشْرَب<br>For the present.', w('لا')),
    point('laysa', 'Is not: ليس', 'I am not tired, it is not big', 'لَسْتُ مُتْعَبًا، لَيْسَ كَبِيرًا', w('ليس ليست لست لسنا ليسوا لستم')),
    point('li', 'To have: لـ، عند', 'I have a car, she has a brother', 'عِنْدِي سَيَّارَة، لَهَا أَخ<br>“At me” or “to me there is”.', w('عندي عندك عنده عندها عندنا عندهم لدي لديك لديه لديها لدينا لديهم لي لك له لها لنا لهم')),
    point('agreement', 'Adjectives follow and agree', 'a big house, the new car', 'بَيْتٌ كَبِير، السَّيَّارَةُ الجَدِيدَة<br>The adjective takes the noun’s gender, and ال when the noun has it.', t('feminine', { pos: 'adj' }), t('definite', { pos: 'adj' })),
    tense('past', 'Past', { t: ['past', 'active'], n: ['passive', 'participle'], cells, en: 'past', pronouns, use: 'The ending says who: ‎-تُ, ‎-تَ, ‎-تِ, ‎-تْ, ‎-نا, ‎-تم, ‎-وا.' }),
    point('plural', 'Plural', 'teachers, cars, books', 'مُعَلِّمُون، سَيَّارَات، كُتُب<br>People ‎-ون, most ة words ‎-ات, and many words change inside: كتاب, كتب.', t('plural', { pos: 'noun', every: true }), r('\\p{L}{3}(ات|ون)›')),
    point('prepositions', 'In, to, from, with', 'in the house, to school, from Morocco, with my friend', 'فِي البَيْت، إِلَى المَدْرَسَة، مِنَ المَغْرِب، مَعَ صَدِيقِي', w('في إلى من على عن مع')),
    point('object-pronouns', 'Him, her, me: ه، ها، ني', 'I saw him, she loves me', 'رَأَيْتُه، تُحِبُّنِي<br>Joined to the end of the verb.', r('\\p{L}{3}ني›')),
    point('an', 'To do: أن + verb', 'I want to eat, he has to go', 'أُرِيدُ أَنْ آكُل، يَجِبُ أَنْ يَذْهَب<br>Where English uses “to”, Arabic says أن and a conjugated verb.', w('أن')),
    point('sa', 'Will: سـ، سوف', 'I will write, she will come', 'سَأَكْتُب، سَوْفَ تَأْتِي', w('سوف'), r('‹س[أتين]\\p{L}{2}')),
    point('lam', 'Didn’t: لم', 'I didn’t write, he didn’t come', 'لَمْ أَكْتُب، لَمْ يَأْتِ<br>لم and the present form mean the past.', w('لم')),
    point('kana', 'Was: كان', 'I was tired, it was big, she was writing', 'كُنْتُ مُتْعَبًا، كَانَ كَبِيرًا، كَانَتْ تَكْتُب', w('كان كانت كنت كنا كانوا كنتم')),
    tense('imperative', 'Commands', { t: ['imperative', 'second-person', 'singular', 'masculine'], cells: null, en: 'imperative', match: [t('imperative', { pos: 'verb', every: true })], use: 'To a woman add ‎-ي, to several people ‎-وا. Don’t: لا تكتب.' }),
    point('comparison', 'More than: أكبر من', 'bigger than, the biggest house', 'أَكْبَرُ مِن، أَكْبَرُ بَيْت<br>The pattern أفعل for every gender.', t('comparative', { pos: 'adj' }), t('elative', { pos: 'adj' }), s(1, w('أكثر أقل أفضل أكبر أصغر أحسن'), w('من'))),
    point('alladhi', 'Who, which: الذي، التي', 'the man who works here', 'الرَّجُلُ الَّذِي يَعْمَلُ هُنَا', w('الذي التي الذين')),
    point('anna', 'That, because, if: أنّ، لأنّ، إذا', 'I know that he is here, because I am tired', 'أَعْرِفُ أَنَّهُ هُنَا، لِأَنَّنِي مُتْعَب', r('‹(أن|لأن)(ه|ها|ني|ك|نا|هم|كم)›'), w('لأن إذا لو'))
  ]
}
