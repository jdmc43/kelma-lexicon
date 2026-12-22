import { point, r, w } from './kit.mjs'
export default {
  tatoeba: 'jpn', verbless: true, cues: {},
  points: [
    point('desu', 'Is: です、だ', 'I am a student. It’s a book.', '学生です。本だ。<br>です is polite, だ plain. Nobody says who when it is clear.', r('(です|だ)([。！？?!かねよ]|$)')),
    point('wa', 'Topic: は', 'I am a student. As for today, it’s cold.', '私は学生です。今日は寒い。<br>は (said wa) names what the sentence is about.', r('[^でに]は')),
    point('ka', 'Question: か', 'Is it a book? Where is it?', '本ですか。どこですか。<br>か at the end asks; plain talk just raises the voice.', r('か[。？?]?$')),
    point('no', 'Of, my: の', 'my book, a Japanese car', '私の本、日本の車<br>The owner comes first.', r('の\\p{L}')),
    point('kore', 'This, that: これ、この', 'this is a book, this book, that person', 'これは本です、この本、あの人<br>こ near me, そ near you, あ far from both. これ alone, この before a noun.', r('(これ|それ|あれ|この|その|あの|ここ|そこ|あそこ)')),
    point('questions', 'Question words', 'What is it? Who is it? Where? When?', '何ですか。誰ですか。どこ？いつ？', r('(何|誰|だれ|どこ|いつ|なぜ|どうして|どう|いくつ|いくら|どれ|どの|なに)')),
    point('wo', 'Object: を', 'I eat bread, I read a book', 'パンを食べます、本を読みます<br>を marks what the verb acts on, and the verb comes last.', r('を')),
    point('masu', 'Polite verbs: ます', 'I eat, I go, I don’t drink', '食べます、行きます、飲みません<br>Now, usually, or later. Not: ません.', r('(ます|ません)([。！？?!かねよ]|$)')),
    point('ga', 'Subject: が', 'there is a dog, I like music', '犬がいます、音楽が好きです', r('\\p{L}が')),
    point('aru-iru', 'There is: ある、いる', 'there is a table, there is a cat', 'テーブルがあります、猫がいます<br>いる for people and animals, ある for things.', r('(が|も|は|に)(ある|あり|あっ|いる|いま|いた|いな)')),
    point('ni', 'To, at: に', 'I go to Tokyo, at seven, there is one on the table', '東京に行きます、七時に、テーブルの上にあります', r('に[^は]')),
    point('de', 'At, by: で', 'I eat at home, by bus', '家で食べます、バスで行きます<br>Where something is done, and with what.', r('\\p{L}で[^すしはも]')),
    point('adjectives', 'Adjectives: い and な', 'a big house, a quiet town, it’s not expensive', '大きい家、静かな町、高くない<br>い words change themselves: 高い, 高くない, 高かった. な words take な before a noun.', r('(\\p{L}い(です|[。！？]|$)|くない|くて|かった|[かい]な\\p{L})')),
    point('mashita', 'Past, polite: ました', 'I ate, I didn’t go', '食べました、行きませんでした<br>Was: でした.', r('(ました|ませんでした|でした)')),
    point('nai', 'Not, plain: ない', 'I don’t eat, I don’t know', '食べない、わからない', r('(ない|なかった)([。！？?!よねわ]|$|と|の|ん)')),
    point('ta', 'Past, plain: た', 'I ate, he went, I drank', '食べた、行った、飲んだ<br>The same change as て: って, んで, いて, して.', r('[^しい](た|だ)([。！？?!よね]|$)')),
    point('te', 'And then, please: て', 'please eat, I got up and went', '食べてください、起きて行きました<br>て joins actions, and asks: 〜てください.', r('(て|で)(ください|くれ|から|、)')),
    point('teiru', 'Doing now: ている', 'I am eating, I live in Tokyo', '食べています、東京に住んでいます<br>Often shortened to てる.', r('[てで](いる|います|いた|いて|いま|る([。！？]|$)|ます)')),
    point('to-mo', 'And, with, too: と、も', 'bread and milk, with a friend, me too', 'パンと牛乳、友達と、私も', r('(\\p{L}と\\p{L}|も)')),
    point('tai', 'Want: たい、ほしい', 'I want to eat, I want a car', '食べたい、車がほしい', r('(たい|たく|たかった|欲しい|ほしい)')),
    point('kara', 'From, because: から', 'from Tokyo, because it’s cold', '東京から、寒いから<br>Also ので, because. まで: until.', r('(から|ので|まで)')),
    point('to-omou', 'That: と思う、と言う', 'I think it’s good, he said he’s coming', 'いいと思います、来ると言いました', r('と(思|言|おも|い[いっう])')),
    point('koto', 'Can: ことができる、-られる', 'I can swim, I can’t eat it', '泳ぐことができます、食べられない', r('(できる|できます|でき|られ|こと)')),
    point('hou', 'Than: より、のほうが', 'bigger than me, tea is better', '私より大きい、お茶のほうがいい', r('(より|方が|ほうが|一番|もっと)')),
    point('tara', 'If, when: たら、と、ば', 'if it rains, when I got home', '雨が降ったら、家に帰ると', r('(たら|だら|なら|れば|えば|けば|せば|てば|めば|とき|時)')),
    point('must', 'Must: なければならない', 'I have to go, you may eat, don’t', '行かなければならない、食べてもいい、だめ', r('(なければ|なきゃ|なくては|ないと|てもいい|てはいけ|べき)'))
  ]
}
