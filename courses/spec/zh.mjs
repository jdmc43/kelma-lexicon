import { point, r } from './kit.mjs'
export default {
  tatoeba: 'cmn', verbless: true, cues: {},
  points: [
    point('shi', 'Is: 是', 'I am a student, this is a book', '我是学生，这是书<br>Between two nouns only: “she is tall” takes no 是.', r('是')),
    point('bu', 'Not: 不', 'I am not, I don’t know, not good', '我不是，我不知道，不好', r('不')),
    point('ma', 'Question: 吗', 'Are you a student? Is it good?', '你是学生吗？好吗？<br>吗 at the end; the word order stays.', r('[吗嗎]')),
    point('de', 'Of, my: 的', 'my book, a red car', '我的书，红色的车<br>Between owner or description and noun.', r('的')),
    point('questions', 'Question words', 'What is this? Who is he? Where are you?', '这是什么？他是谁？你在哪儿？<br>The question word stands where the answer would.', r('(什么|什麼|谁|誰|哪|怎么|怎麼|为什么|為什麼|几|幾|多少|多久)')),
    point('hen', 'Very: 很 + adjective', 'she is tall, I’m well', '她很高，我很好<br>很 links a person and a quality; it barely means “very”.', r('(很|非常|真|太)')),
    point('you', 'To have, there is: 有', 'I have a dog, there is a problem, I have no time', '我有一只狗，有问题，我没有时间<br>Not: 没有, never 不有.', r('有')),
    point('zhe-na', 'This, that: 这、那', 'this book, that person, here, there', '这本书，那个人，这里，那里', r('[这這那]')),
    point('measure', 'Counting words: 个、本、只', 'three people, two books, a dog', '三个人，两本书，一只狗<br>A number needs one before the noun. 个 is the most common.', r('[一二三四五六七八九十两兩几幾这這那每][个個本只隻张張条條件杯辆輛位块塊次天年家点點些]')),
    point('zai', 'At, in: 在', 'I’m at home, I work in Beijing', '我在家，我在北京工作<br>The place comes before the verb.', r('在')),
    point('le', 'Done, changed: 了', 'I ate, he has gone, it’s cold now', '我吃了，他走了，天冷了', r('了')),
    point('mei', 'Didn’t: 没', 'I didn’t eat, he hasn’t come', '我没吃，他没来<br>没 for the past, without 了.', r('[没沒]')),
    point('want-can', 'Want, can, must: 想、要、会、能', 'I want to go, I can speak Chinese, you must come', '我想去，我会说中文，你要来<br>会: know how; 能: be able; 可以: be allowed.', r('(想|要|会|會|能|可以|应该|應該|必须|必須|得)')),
    point('ye-dou', 'Also, all: 也、都', 'I’m going too, we all like it', '我也去，我们都喜欢<br>Before the verb.', r('[也都]')),
    point('zhengzai', 'Doing now: 在、着', 'I’m eating, the door is open', '我在吃饭，门开着', r('(正在|着|著|呢)')),
    point('guo', 'Have ever: 过', 'I’ve been to China, I’ve never eaten it', '我去过中国，我没吃过', r('[过過]([。！？，]|$|\\p{L})')),
    point('ba-ba', 'Suggestion: 吧', 'let’s go, you’re tired, I guess', '走吧，你累了吧', r('吧')),
    point('gei', 'To, for: 给、对、跟', 'I’m calling you, she talks to me, with my friend', '我给你打电话，她对我说，跟朋友一起', r('[给給对對跟和]')),
    point('bi', 'Than: 比', 'she is taller than me, better', '她比我高，更好', r('(比|更|最)')),
    point('result', 'Results: 完、到、好、懂', 'I’ve finished, I found it, I understand', '我做完了，我找到了，我听懂了<br>A second verb says how the first came out.', r('[看听聽说說做吃写寫找拿买買学學想](完|到|好|懂|见|見|错|錯)')),
    point('de-how', 'How well: 得', 'she speaks well, he runs fast', '她说得很好，他跑得快', r('\\p{L}得')),
    point('ba', 'Object first: 把', 'close the door, I ate the apple', '把门关上，我把苹果吃了<br>For doing something to a certain thing.', r('把')),
    point('bei', 'Is done: 被', 'the book was taken', '书被拿走了', r('被')),
    point('because', 'Because, if, but: 因为、如果、但是', 'because I’m tired, if you come, but', '因为我累，如果你来，但是', r('(因为|因為|所以|如果|要是|但是|可是|虽然|雖然|的时候|的時候)'))
  ]
}
