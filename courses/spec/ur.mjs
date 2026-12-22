import { point, r, s, w } from './kit.mjs'
export default {
  tatoeba: 'urd', verbs: [], cues: {},
  points: [
    point('hai', 'To be: ہوں، ہے، ہیں', 'I am a student, this is a book, they are here', 'میں طالب علم ہوں، یہ کتاب ہے، وہ یہاں ہیں<br>The verb comes last.', w('ہوں ہے ہیں ہو')),
    point('gender', 'Gender: ا، ی', 'a boy, a girl, a good boy, a good girl', 'لڑکا، لڑکی، اچھا لڑکا، اچھی لڑکی<br>Many masculine words end in ا, feminine in ی, and adjectives follow them.', w('اچھا اچھی اچھے بڑا بڑی بڑے چھوٹا چھوٹی چھوٹے نیا نئی نئے')),
    point('possessive', 'My, your: میرا، تمہارا', 'my house, my book, our friends', 'میرا گھر، میری کتاب، ہمارے دوست<br>They agree with the thing owned.', w('میرا میری میرے تمہارا تمہاری تمہارے تیرا تیری تیرے ہمارا ہماری ہمارے اپنا اپنی اپنے')),
    point('ka', 'Of: کا، کی، کے', 'the boy’s book, the door of the house', 'لڑکے کی کتاب، گھر کا دروازہ<br>کا agrees with the thing owned.', w('کا کی کے')),
    point('questions', 'Question words', 'What is this? Where are you? Who is he?', 'یہ کیا ہے؟ آپ کہاں ہیں؟ وہ کون ہے؟<br>کیا at the front asks a yes or no question.', w('کیا کون کہاں کب کیوں کیسے کیسا کیسی کتنا کتنے کتنی کس')),
    point('nahin', 'Not: نہیں', 'I don’t know, he isn’t here', 'مجھے نہیں معلوم، وہ یہاں نہیں ہے<br>Before the verb; in commands مت or نہ.', w('نہیں مت نہ')),
    point('present', 'Present: -تا ہوں', 'I eat, she writes, we go', 'میں کھاتا ہوں، وہ لکھتی ہے، ہم جاتے ہیں<br>-تا for a man, -تی for a woman, -تے for a group, then ہوں, ہے, ہیں or ہو.', r('\\p{L}+ت[ایے] (ہوں|ہے|ہیں|ہو)›')),
    point('progressive', 'Doing now: رہا ہے', 'I am eating, she is writing', 'میں کھا رہا ہوں، وہ لکھ رہی ہے', s(0, w('رہا رہی رہے'), w('ہوں ہے ہیں ہو تھا تھی تھے'))),
    point('ko', 'To, object: کو', 'I gave the boy a book, I saw her', 'میں نے لڑکے کو کتاب دی، میں نے اس کو دیکھا', w('کو مجھے تمہیں اسے ہمیں انہیں')),
    point('postpositions', 'In, on, from, with', 'in the house, on the table, from Pakistan, with my friend', 'گھر میں، میز پر، پاکستان سے، دوست کے ساتھ<br>They follow the noun.', w('میں پر سے تک ساتھ')),
    point('have', 'To have: کے پاس', 'I have a car, she has a brother', 'میرے پاس گاڑی ہے، اس کا ایک بھائی ہے', w('پاس')),
    point('plural', 'Plural', 'boys, girls, books', 'لڑکے، لڑکیاں، کتابیں', r('\\p{L}{2}(یاں|یں|وں)›')),
    point('ne', 'Past with نے', 'I ate bread, she wrote a letter', 'میں نے روٹی کھائی، اس نے خط لکھا<br>In the past, the doer of a verb with an object takes نے, and the verb agrees with the object.', w('نے')),
    point('past', 'Past: گیا، آئی', 'he went, she came, we slept', 'وہ گیا، وہ آئی، ہم سوئے', w('گیا گئی گئے آیا آئی آئے ہوا ہوئی ہوئے')),
    point('tha', 'Was: تھا، تھی', 'I was tired, she was here', 'میں تھکا ہوا تھا، وہ یہاں تھی', w('تھا تھی تھے تھیں')),
    point('perfect', 'Have done: چکا ہے', 'I have eaten, she has gone', 'میں کھا چکا ہوں، وہ جا چکی ہے', w('چکا چکی چکے')),
    point('ga', 'Will: گا، گی، گے', 'I will go, she will write', 'میں جاؤں گا، وہ لکھے گی', w('گا گی گے')),
    point('want', 'Want, can, must', 'I want to eat, can you come?, I have to go', 'میں کھانا چاہتا ہوں، کیا تم آ سکتے ہو؟، مجھے جانا ہے', w('چاہتا چاہتی چاہتے سکتا سکتی سکتے چاہیے چاہئے')),
    point('imperative', 'Commands: -و، -یں', 'come!, please sit', 'آؤ!، بیٹھیں<br>-و to people you know, -یں or -یے politely.', r('‹(آؤ|جاؤ|کرو|دو|لو|سنو|دیکھو|بیٹھو|آئیں|آئیے|بیٹھیں|بیٹھیے|کریں|کیجیے|دیجیے)›')),
    point('comparison', 'More than: سے', 'he is bigger than me, the best', 'وہ مجھ سے بڑا ہے، سب سے اچھا', r('‹سے (بڑا|بڑی|بڑے|زیادہ|بہتر|اچھا|اچھی|چھوٹا|کم)›')),
    point('ke', 'That, because, if: کہ، کیونکہ، اگر', 'I know that he’s here, because I’m tired', 'مجھے معلوم ہے کہ وہ یہاں ہے، کیونکہ میں تھکا ہوا ہوں', w('کہ کیونکہ اگر جب جو'))
  ]
}
