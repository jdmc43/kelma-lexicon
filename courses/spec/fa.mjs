import { l, point, r, s, t, tense, w } from './kit.mjs'
const pronouns = { '1sg': 'من', '2sg': 'تو', '3sg': 'او', '1pl': 'ما', '2pl': 'شما', '3pl': 'آنها' }
const NOT = ['perfect', 'participle', 'subjunctive', 'imperative', 'imperfect', 'pluperfect', 'progressive']
export default {
  tatoeba: 'pes',
  verbs: [['خوردن', 'eat'], ['رفتن', 'go'], ['دیدن', 'see']],
  cues: { من: '1sg', تو: '2sg', او: '3sg', ما: '1pl', شما: '2pl', آنها: '3pl' },
  points: [
    point('ast', 'To be: است، هستم', 'this is a book, I am a student', 'این کتاب است، من دانشجو هستم<br>The verb comes last. Short endings do too: خوبم, I’m well.', w('است هستم هستی هست هستیم هستید هستند نیست نیستم نیستی نیستیم نیستید نیستند')),
    point('ezafe', 'Of, and adjectives: -e', 'my house, a big book, the city of Tehran', 'خانهٔ من، کتاب بزرگ، شهر تهران (khâne-ye man, ketâb-e bozorg, shahr-e Tehrân)<br>An unwritten -e links a noun to what follows it.', s(0, { p: ['noun'] }, w('من تو او ما شما آنها')), s(0, { p: ['noun'] }, { p: ['adj'] })),
    tense('present', 'Present: می', { t: ['present', 'indicative'], n: NOT, en: 'present', pronouns, use: 'می and the present stem, then ‎-م, ‎-ی, ‎-د, ‎-یم, ‎-ید, ‎-ند. Also the near future.' }),
    point('na', 'Not: نـ', 'I don’t know, he didn’t go', 'نمی‌دانم، نرفت<br>It joins the front of the verb.', r('‹نمی'), r('‹ن(یست|بود|دار|رفت|کرد|شد|خور|خواه)'), w('نه')),
    point('questions', 'Question words', 'What is this? Where are you? Who is he?', 'این چیست؟ کجا هستی؟ او کیست؟<br>A yes or no question can start with آیا.', w('چه چی چیست کجا کجاست کی کیست چرا چطور چگونه چند چقدر کدام آیا')),
    point('dashtan', 'To have: داشتن', 'I have a dog, she has time', 'یک سگ دارم، او وقت دارد', l('داشتن')),
    point('ra', 'Object: را', 'I saw the man, I read the book', 'مرد را دیدم، کتاب را خواندم<br>را follows a definite object.', w('را مرا')),
    point('plural', 'Plural: ها', 'books, children, people', 'کتاب‌ها، بچه‌ها، مردم<br>After a number the noun stays singular: دو کتاب.', t('plural', { pos: 'noun' }), r('ها(ی)?›')),
    point('prepositions', 'In, to, from, with', 'in the house, to school, from Iran, with my friend', 'در خانه، به مدرسه، از ایران، با دوستم', w('در به از با برای تا روی')),
    point('possessive', 'My, your, his: ‎-م، ‎-ت، ‎-ش', 'my friend, your house, his name', 'دوستم، خانه‌ات، اسمش', r('\\p{L}{3}(مان|تان|شان)›'), r('‹(اسم|دوست|پدر|مادر|برادر|خواهر|دست)(م|ت|ش)›')),
    tense('past', 'Past', { t: ['past', 'indicative'], n: NOT, en: 'past', pronouns, use: 'The past stem with ‎-م, ‎-ی, nothing, ‎-یم, ‎-ید, ‎-ند.' }),
    tense('subjunctive', 'To do: بـ', { t: ['subjunctive', 'first-person', 'singular'], n: ['past', 'imperfect', 'perfect'], cells: null, en: 'subjunctive', match: [t('subjunctive', { pos: 'verb', not: 'past perfect' })], use: 'After want, can and must: می‌خواهم بروم, I want to go.' }),
    point('mikhaham', 'Want, can, must', 'I want to go, you can eat, we have to see', 'می‌خواهم بروم، می‌توانی بخوری، باید ببینیم', l('خواستن', 'توانستن'), w('باید')),
    tense('imperfect', 'Was doing: می + past', { t: ['imperfect', 'first-person', 'singular'], cells: null, en: 'imperfect', match: [t('imperfect', { pos: 'verb' })], use: 'What used to happen, or was going on.' }),
    tense('perfect', 'Have done', { t: ['perfect', 'present', 'first-person', 'singular'], cells: null, en: 'perfect', match: [t('perfect present indicative', { pos: 'verb' })], use: 'The participle in ه and a short “am”: رفته‌ام.' }),
    point('khahad', 'Will: خواهم', 'I will go, it will rain', 'خواهم رفت، باران خواهد آمد<br>For writing; talk uses the present.', w('خواهم خواهی خواهد خواهیم خواهید خواهند')),
    tense('imperative', 'Commands', { t: ['imperative', 'second-person', 'singular'], cells: null, en: 'imperative', match: [t('imperative', { pos: 'verb', every: true })], use: 'Polite, or several people: ‎-ید.' }),
    point('comparison', 'More than: ‎-تر از', 'bigger than me, the best', 'بزرگ‌تر از من، بهترین', t('comparative', { pos: 'adj' }), t('superlative', { pos: 'adj' }), w('بیشتر بهتر کمتر بدتر')),
    point('ke', 'That, who, because, if: که، چون، اگر', 'I know that he’s here, if you want', 'می‌دانم که او اینجاست، اگر بخواهی', w('که چون زیرا اگر وقتی'))
  ]
}
