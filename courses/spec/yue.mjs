import { point, r } from './kit.mjs'
export default {
  tatoeba: 'yue', verbless: true, cues: {},
  points: [
    point('hai', 'Is: 係', 'I am a student, this is a book', '我係學生，呢本係書<br>Between two nouns only.', r('係')),
    point('m', 'Not: 唔', 'I am not, I don’t know, not good', '我唔係，我唔知，唔好', r('唔')),
    point('aa', 'Question: A 唔 A, 呀, 咩', 'Is it good? Are you a student?', '好唔好呀？你係唔係學生呀？<br>Say the verb, 唔, and the verb again.', r('((\\p{L})唔\\2|呀|咩|未呀|嗎)')),
    point('ge', 'Of, my: 嘅', 'my book, a red car', '我嘅書，紅色嘅車', r('嘅')),
    point('questions', 'Question words', 'What is this? Who is he? Where are you?', '呢個係乜嘢？佢係邊個？你喺邊度？', r('(乜|咩嘢|邊|點解|點樣|點|幾|幾時)')),
    point('hou', 'Very: 好 + adjective', 'she is tall, I’m well', '佢好高，我好好', r('好')),
    point('jau', 'To have, there is: 有、冇', 'I have a dog, I have no time', '我有隻狗，我冇時間', r('[有冇]')),
    point('ni-go', 'This, that: 呢、嗰', 'this book, that person, here, there', '呢本書，嗰個人，呢度，嗰度', r('[呢嗰哩]')),
    point('measure', 'Counting words: 個、本、隻', 'three people, two books, the dog', '三個人，兩本書，隻狗<br>Without a number it means “the”.', r('[個本隻張條件杯架位次啲]')),
    point('hai2', 'At, in: 喺', 'I’m at home, I work in Hong Kong', '我喺屋企，我喺香港做嘢', r('喺')),
    point('zo', 'Done: 咗', 'I ate, he has gone', '我食咗，佢走咗<br>Didn’t: 冇 before the verb.', r('咗')),
    point('gan', 'Doing now: 緊', 'I’m eating', '我食緊飯', r('緊')),
    point('want-can', 'Want, can, must', 'I want to go, I can speak Cantonese, you can come', '我想去，我識講廣東話，你可以嚟', r('(想|要|識|可以|得|應該)')),
    point('keoi', 'They, we: 哋', 'we, you all, they', '我哋，你哋，佢哋', r('哋')),
    point('dou', 'Also, all: 都', 'I’m going too, we all like it', '我都去，我哋都鍾意', r('都')),
    point('gwo', 'Have ever: 過', 'I’ve been to Hong Kong', '我去過香港', r('過')),
    point('bei', 'Give, to, by: 畀、俾', 'give me, he was hit', '畀我，佢畀人打', r('[畀俾]')),
    point('gwo-than', 'Than: 過', 'she is taller than me', '佢高過我<br>Adjective + 過.', r('(高|大|細|多|少|好|快|貴|平)過')),
    point('particles', 'Endings: 啦、喇、㗎、囉', 'let’s go, it’s late now', '走啦，夜喇', r('[啦喇㗎囉喎啩添]')),
    point('because', 'Because, if, but', 'because I’m tired, if you come', '因為我攰，如果你嚟，不過', r('(因為|所以|如果|但係|不過|嘅時候)'))
  ]
}
