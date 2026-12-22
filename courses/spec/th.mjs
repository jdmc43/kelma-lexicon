import { point, r, w } from './kit.mjs'
export default {
  tatoeba: 'tha', verbless: true, cues: {},
  points: [
    point('pen', 'Is: เป็น, คือ', 'I am a student, this is a book', 'ฉันเป็นนักเรียน นี่คือหนังสือ<br>เป็น between a person and what they are; adjectives need no “is”.', r('(เป็น|คือ)')),
    point('mai', 'Not: ไม่', 'I don’t know, it’s not good', 'ฉันไม่รู้ ไม่ดี<br>Before the verb. Not a (noun): ไม่ใช่.', r('ไม่')),
    point('krap', 'Polite endings: ครับ, ค่ะ', 'hello, thank you, yes', 'สวัสดีครับ ขอบคุณค่ะ<br>A man says ครับ, a woman ค่ะ, or คะ in a question.', r('(ครับ|ค่ะ|คะ|นะ)')),
    point('mai-q', 'Question: ไหม, หรือ', 'Is it good? Are you coming?', 'ดีไหม คุณมาไหม', r('(ไหม|มั้ย|หรือ|หรอ)')),
    point('questions', 'Question words', 'What is this? Who is he? Where are you?', 'นี่คืออะไร เขาเป็นใคร คุณอยู่ที่ไหน<br>The question word stands where the answer would.', r('(อะไร|ใคร|ที่ไหน|เมื่อไร|เมื่อไหร่|ทำไม|อย่างไร|ยังไง|กี่|เท่าไร|เท่าไหร่|ไหน)')),
    point('mii', 'To have, there is: มี', 'I have a dog, there is a problem', 'ฉันมีหมา มีปัญหา', r('มี')),
    point('khong', 'Of, my: ของ', 'my house, his car', 'บ้านของฉัน รถของเขา<br>After the noun; ของ is often dropped.', r('ของ')),
    point('adjectives', 'Adjectives follow', 'a big house, the house is big', 'บ้านใหญ่<br>The same words say both.', r('(ใหญ่|เล็ก|ดี|สวย|ใหม่|เก่า|ร้อน|เย็น|มาก)')),
    point('nii', 'This, that: นี้, นั้น', 'this house, that person', 'บ้านนี้ คนนั้น<br>After the noun; alone: นี่, นั่น.', r('(นี้|นั้น|นี่|นั่น|โน้น)')),
    point('measure', 'Counting words: คน, ตัว, อัน', 'three people, two dogs, one book', 'คนสามคน หมาสองตัว หนังสือหนึ่งเล่ม<br>Noun, number, counting word.', r('(หนึ่ง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ|หลาย|กี่)(คน|ตัว|อัน|เล่ม|คัน|ใบ|ครั้ง|ปี|วัน|ชั่วโมง|นาที|เดือน)')),
    point('yuu', 'At, in: อยู่, ที่, ใน', 'I’m at home, in the house', 'ฉันอยู่บ้าน ในบ้าน ที่โรงเรียน', r('(อยู่|ที่|ใน)')),
    point('laew', 'Already: แล้ว', 'I’ve eaten, he has gone', 'ฉันกินแล้ว เขาไปแล้ว<br>Verbs never change; words around them give the time.', r('แล้ว')),
    point('kamlang', 'Doing now: กำลัง', 'I’m eating', 'ฉันกำลังกิน', r('กำลัง')),
    point('ja', 'Will: จะ', 'I will go, it will rain', 'ฉันจะไป ฝนจะตก', r('จะ')),
    point('want-can', 'Want, can, must', 'I want to eat, I can speak Thai, you must go', 'ฉันอยากกิน ฉันพูดภาษาไทยได้ คุณต้องไป<br>ได้, can, comes last.', r('(อยาก|ต้องการ|ต้อง|ได้|สามารถ|ควร)')),
    point('khoey', 'Have ever: เคย', 'I’ve been to Thailand', 'ฉันเคยไปเมืองไทย', r('เคย')),
    point('kap', 'And, with: และ, กับ', 'you and I, with my friend', 'คุณกับฉัน และ', r('(และ|กับ)')),
    point('kwaa', 'Than: กว่า', 'bigger than, the biggest', 'ใหญ่กว่า ใหญ่ที่สุด', r('(กว่า|ที่สุด)')),
    point('hai', 'Give, for, make: ให้', 'give me, I do it for you', 'ให้ฉัน ฉันทำให้คุณ', r('ให้')),
    point('because', 'Because, if, but, that', 'because I’m tired, if you come, I think that', 'เพราะฉันเหนื่อย ถ้าคุณมา แต่ ฉันคิดว่า', r('(เพราะ|ถ้า|แต่|ว่า|เมื่อ)'))
  ]
}
