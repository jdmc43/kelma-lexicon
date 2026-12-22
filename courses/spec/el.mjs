import { l, point, r, s, t, tense, w } from './kit.mjs'
const pronouns = { '1sg': 'εγώ', '2sg': 'εσύ', '3sg': 'αυτός / αυτή', '1pl': 'εμείς', '2pl': 'εσείς', '3pl': 'αυτοί' }
const FINITE = ['passive', 'participle', 'imperative', 'dependent']
export default {
  tatoeba: 'ell',
  verbs: [['γράφω', 'write'], ['αγοράζω', 'buy'], ['μιλάω', 'speak']],
  cues: { εγώ: '1sg', εσύ: '2sg', αυτός: '3sg', αυτή: '3sg', αυτό: '3sg', εμείς: '1pl', εσείς: '2pl', αυτοί: '3pl' },
  points: [
    point('the', 'The: ο, η, το', 'the man, the woman, the child', 'ο άντρας, η γυναίκα, το παιδί<br>Every noun is masculine (ο), feminine (η) or neuter (το). Names take it too: ο Γιάννης.', w('ο η το')),
    point('a', 'A: ένας, μία, ένα', 'a man, a woman, a child', 'ένας άντρας, μια γυναίκα, ένα παιδί', w('ένας μία μια ένα έναν')),
    point('eimai', 'To be: είμαι', 'I am tired, you are here', 'είμαι κουρασμένος, είσαι εδώ<br>Είμαι, είσαι, είναι, είμαστε, είστε, είναι.', l('είμαι')),
    point('echo', 'To have: έχω', 'I have a dog, there is a problem', 'έχω έναν σκύλο, υπάρχει ένα πρόβλημα', l('έχω')),
    tense('present', 'Present', { t: ['present'], n: FINITE, en: 'present', pronouns, use: 'What happens now or usually. The ending says who, so εγώ is usually left out.' }),
    point('den', 'Not: δεν', 'I don’t know', 'Δεν ξέρω<br>Δεν goes right before the verb; μην after να and in commands.', w('δεν δε μην μη')),
    point('questions', 'Question words', 'What do you want? Where is it? Who is it?', 'Τι θέλεις; Πού είναι; Ποιος είναι;<br>The Greek question mark looks like a semicolon.', w('τι πού ποιος ποια ποιο ποιον ποιοι πότε πώς γιατί πόσο πόσα πόσοι')),
    point('accusative', 'Accusative: τον, την, το', 'I see the man, I want the book, to Athens', 'βλέπω τον άντρα, θέλω το βιβλίο, στην Αθήνα<br>The thing acted on, and after most prepositions.', w('τον την τη τους τις')),
    point('se', 'In, to, at: στο, στη', 'in the house, to the sea, at school', 'στο σπίτι, στη θάλασσα, στο σχολείο<br>Σε joins the article: σε + το = στο.', w('στο στη στην στον στα στους στις σε')),
    point('genitive', 'Of: του, της', 'my brother’s house, Maria’s book', 'το σπίτι του αδερφού μου, το βιβλίο της Μαρίας', t('genitive', { pos: 'noun', every: true })),
    point('possessive', 'My, your, his: μου, σου, του', 'my house, your friend', 'το σπίτι μου, ο φίλος σου<br>After the noun, which keeps its article.', s(0, { p: ['noun'] }, w('μου σου του της μας σας τους'))),
    point('plural', 'Plural: οι, τα', 'the men, the women, the children', 'οι άντρες, οι γυναίκες, τα παιδιά', w('οι τα'), t('nominative plural', { pos: 'noun' })),
    point('agreement', 'Adjectives agree', 'a good man, a good book', 'ένας καλός άντρας, ένα καλό βιβλίο<br>-ος, -η or -α, -ο, and the noun’s number and case.', t('feminine', { pos: 'adj' }), t('neuter', { pos: 'adj' }), t('plural', { pos: 'adj' })),
    point('object-pronouns', 'Me, you, him before the verb', 'I love you, give it to me, I see him', 'σ’ αγαπώ, δώσ’ μου το, τον βλέπω<br>Before the verb; after a command.', s(0, w('με σε τον την το μας σας τους τις τα μου σου του της'), { p: ['verb'] })),
    point('na', 'To do: να + verb', 'I want to eat, you must go', 'θέλω να φάω, πρέπει να φύγεις<br>Where English uses “to”, Greek says να and a conjugated verb.', w('να')),
    tense('past', 'Past', { t: ['past', 'perfective'], n: ['passive', 'participle', 'imperative'], en: 'past', pronouns, use: 'What happened once. The stress moves back, and short verbs add ε-: έγραψα.' }),
    point('tha', 'Will: θα', 'I will write, we will go', 'θα γράψω, θα πάμε<br>Θα and the να form.', w('θα')),
    tense('imperfect', 'Imperfect', { t: ['imperfect'], n: ['passive', 'participle'], en: 'imperfect', pronouns, use: 'What used to happen, or was going on.' }),
    point('perfect', 'Have done: έχω + -ει', 'I have written', 'έχω γράψει', s(1, l('έχω'), t('infinitive-aorist'))),
    tense('imperative', 'Commands', { t: ['imperative', 'perfective', 'second-person', 'singular'], n: ['passive'], cells: null, en: 'imperative', match: [t('imperative second-person', { every: true })], use: 'To a stranger or several people: -τε. Don’t: μην + verb.' }),
    point('passive', 'Verbs in -μαι', 'I sleep, I come, it is sold', 'κοιμάμαι, έρχομαι, πωλείται<br>A second set of endings: -μαι, -σαι, -ται, -μαστε, -στε, -νται.', r('\\p{L}{2}(ομαι|αμαι|άμαι|ούμαι|εσαι|άσαι|εται|άται|είται|όμαστε|ονται|ούνται)›')),
    point('comparison', 'More than: πιο … από', 'she is taller than me', 'είναι πιο ψηλή από μένα<br>Better: καλύτερος, worse: χειρότερος.', w('πιο καλύτερος καλύτερη καλύτερο χειρότερος'), t('comparative', { pos: 'adj' })),
    point('oti', 'That, because, if: ότι, γιατί, αν', 'I think that he’s coming', 'νομίζω ότι έρχεται', w('ότι πως επειδή αν όταν που'))
  ]
}
