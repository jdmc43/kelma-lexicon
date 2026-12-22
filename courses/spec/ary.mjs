import { l, point, r, s, SEMITIC, t, tense, verbless, w } from './kit.mjs'
import { darijaSentences } from '../../scripts/darija/sentences.mjs'
const pronouns = { '1sg': 'أنا', '2sg': 'نتا / نتي', '2msg': 'نتا', '2fsg': 'نتي', '3msg': 'هو', '3fsg': 'هي', '1pl': 'حنا', '2pl': 'نتوما', '3pl': 'هوما' }
const { '2msg': m, ...rest } = SEMITIC
const present = { ...SEMITIC, '2msg': { ...m, also: ['third-person', 'singular', 'feminine'] }, '3fsg': { ...rest['3fsg'], also: ['second-person', 'singular', 'masculine'] } }
const past = { '1sg': rest['1sg'], '2sg': { t: ['second-person', 'singular'], en: 'you' }, '3msg': rest['3msg'], '3fsg': rest['3fsg'], '1pl': rest['1pl'], '2pl': rest['2pl'], '3pl': rest['3pl'] }
const NOT = ['imperative', 'participle', 'passive']
export default {
  verbless: true, sentences: darijaSentences, latinBeside: true,
  credits: ['Sentences: Darija Open Dataset, MIT License, © 2020 Aissam Outchakoucht and contributors (its version of October 2023)', 'Forms: Wiktionary’s contributors (CC BY-SA 4.0) and the Darija Open Dataset (MIT)'],
  verbs: [['ary:كْتَبْ', 'write'], ['ary:شْرَب', 'drink'], ['ary:خْرَج', 'go out']],
  cues: { أنا: '1sg', انا: '1sg', ana: '1sg', نتا: '2msg 2sg', nta: '2msg 2sg', نتي: '2fsg 2sg', nti: '2fsg 2sg', هو: '3msg', howa: '3msg', هي: '3fsg', hiya: '3fsg', حنا: '1pl', '7na': '1pl', نتوما: '2pl', هوما: '3pl', homa: '3pl' },
  points: [
    point('l', 'The: ل', 'a house, the house, the sun', 'دار (dar), الدار (ddar), الشمس (chchems)<br>The l joins the word, and before d, t, r, s, ch, n and the like the letter doubles instead.', r('‹ال\\p{L}{2}'), t('definite', { pos: 'noun' })),
    point('no-be', 'No “is” in the present', 'I’m tired, the house is big', 'أنا عيان (ana 3eyyan), الدار كبيرة (ddar kbira)<br>The two halves stand side by side.', verbless(r('^(أنا|انا|نتا|نتي|هو|هي|حنا|نتوما|هوما)›'))),
    point('gender', 'Gender: -a', 'a boy, a girl, a big car', 'ولد (weld), بنت (bent), طوموبيل كبيرة (tomobil kbira)<br>Most feminine words end in -a, written ة.', r('\\p{L}{2}ة›')),
    point('this', 'This, that: هاد، هادا، هاديك', 'this house, this is a book, that woman', 'هاد الدار (had ddar), هادا كتاب (hada ktab), هاديك المرا (hadik lmra)<br>هاد before a noun with “the”, for everyone.', w('هاد هادا هادي هادو هاداك هاديك هادوك داك ديك دوك هادشي داكشي')),
    point('dyal', 'Of, my: ديال', 'my house, the man’s book, yours', 'الدار ديالي (ddar dyali), الكتاب ديال الراجل (lktab dyal rrajel), ديالك (dyalek)<br>ديال + the owner. Close family takes the ending alone: خويا (khouya), my brother.', w('ديال ديالي ديالك ديالو ديالها ديالنا ديالكم ديالهم د')),
    point('questions', 'Question words', 'What’s this? Where are you? Who is it? How are you?', 'شنو هادا؟ (chnou hada), فين نتا؟ (fin nta), شكون؟ (chkoun), كيداير؟ (kidayer)<br>A yes or no question can start with واش (wach).', w('شنو آش اش فين فاين شكون علاش فوقاش امتى كيفاش شحال واش منين شمن')),
    tense('present', 'Present: ka-', { t: ['present'], n: NOT, shape: '^كا', cells: present, en: 'present', pronouns, use: 'ka- marks the present, then n- (I, we), t- (you, she) or y- (he, they): kankteb, katkteb, kaykteb.' }),
    point('ma-ch', 'Not: ma … ch', 'I don’t know, he didn’t come', 'ما كانعرفش (ma kan3refch), ما جاش (ma jach)<br>Ma before the verb and -ch on its end.', r('‹ما ?\\p{L}+ش›'), r('‹ma ?[\\p{L}2-9]+(ch|sh)›'), r('‹ما \\p{L}+ (والو|حد|حتى)›')),
    point('machi', 'Is not: machi', 'it’s not good, I’m not from here', 'ماشي مزيان (machi mezyan), أنا ماشي من هنا (ana machi mn hna)', w('ماشي')),
    point('3nd', 'To have: 3nd', 'I have a car, she has time, I don’t have', 'عندي طوموبيل (3ndi tomobil), عندها الوقت (3ndha lweqt), ما عنديش (ma 3ndich)', r('‹(ما ?)?عند(ي|ك|و|ه|ها|نا|كم|هم)ش?›')),
    point('kayn', 'There is: kayn', 'there is a problem, there’s nobody', 'كاين مشكل (kayn mouchkil), ما كاين حد (ma kayn 7ed)<br>Kayna for feminine, kaynin for plural.', w('كاين كاينة كاينين كاينا ماكاينش ماكاين')),
    tense('past', 'Past', { t: ['past'], n: NOT, cells: past, en: 'past', pronouns, use: 'The ending says who: -t (I), -ti (you), nothing (he), -at (she), -na (we), -tou (you all), -ou (they): ktebt, ktebti, kteb, ketbat, ktebna, ktebtou, ketbou.' }),
    point('object-pronouns', 'Me, you, him on the verb', 'I saw him, she loves you, give me', 'شفتو (cheftou), كاتبغيك (katbghik), عطيني (3tini)<br>-ni, -ek, -ou, -ha, -na, -kom, -hom.', r('\\p{L}{3}ني›')),
    point('ghadi', 'Will: ghadi', 'I’m going to write, she’ll come', 'غادي نكتب (ghadi nkteb), غادي تجي (ghadi tji)<br>Ghadi and the form without ka-. Short: gha.', w('غادي غاديا غادية غا'), r('‹غ[نتي]\\p{L}{2,}›')),
    point('bgha', 'Want, can, must', 'I want to eat, you can go, you have to', 'بغيت ناكل (bghit nakoul), تقدر تمشي (tqder temchi), خاصك (khassek)<br>The second verb is conjugated too, without ka-.', r('‹(بغي|بغا|بغى|باغي|كانبغي|نقدر|تقدر|يقدر|قدر|خاص|خص)\\p{L}*›')),
    tense('imperative', 'Commands', { t: ['imperative', 'second-person', 'singular', 'masculine'], n: ['negative'], cells: null, en: 'imperative', match: [t('imperative', { pos: 'verb', every: true })], use: 'To a woman add -i, to several people -ou. Don’t: ma tkteb-ch.' }),
    point('agreement', 'Adjectives follow and agree', 'a big house, the new car, good people', 'دار كبيرة (dar kbira), الطوموبيل الجديدة (ttomobil jjdida), ناس مزيانين (nas mezyanin)', t('feminine', { pos: 'adj' }), t('plural', { pos: 'adj' })),
    point('plural', 'Plural', 'houses, books, teachers', 'ديور (dyour), كتوبا (ktouba), معلمين (m3allmin)<br>Many change inside; others add -in or -at.', t('plural', { pos: 'noun', every: true })),
    point('kan', 'Was: kan', 'I was tired, she was working', 'كنت عيان (kont 3eyyan), كانت كاتخدم (kant katkhdem)', w('كان كانت كنت كنا كانو كانوا كنتي كنتو')),
    point('participle', 'Doing, done: -a-i-', 'I’m sitting, he’s asleep, we’re going', 'أنا جالس (ana jales), هو ناعس (howa na3es), حنا ماشيين (7na machyin)', t('active participle', { pos: 'verb' })),
    point('comparison', 'More than: kter mn', 'bigger than you, better', 'كبر منك (kber mennek), حسن (7sen)', s(1, w('كثر كتر قل حسن كبر صغر'), w('من منك مني منو منها'))),
    point('lli', 'Who, which: lli', 'the man who works here', 'الراجل لي كايخدم هنا (rrajel lli kaykhdem hna)', w('لي اللي')),
    point('bach', 'That, because, if, so that', 'because I’m tired, if you want, in order to learn', 'حيت أنا عيان (7it ana 3eyyan), إلا بغيتي (ila bghiti), باش نتعلم (bach nt3llem)', w('حيت حيتاش إلا الا يلا باش بلي كون ملي'))
  ]
}
