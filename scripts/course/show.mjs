// Shows a built course: some cards, sentences and their points. node scripts/course/show.mjs es [every]
import fs from 'node:fs'
import zlib from 'node:zlib'
const [code, points = 12, sentences = 14] = process.argv.slice(2)
const course = JSON.parse(zlib.gunzipSync(fs.readFileSync(`courses/${code}.json.gz`)))
const pick = (list, many) => list.filter((_, at) => at % Math.max(1, Math.floor(list.length / many)) === 0).slice(0, many)
const forms = course.grammar.filter((point) => point.group)
for (const point of pick(forms, Number(points))) console.log(`[${point.title}] ${point.front.replace(/<br>/g, ' / ').replace(/<[^>]*>/g, '')}  →  ${point.back.replace(/<br>/g, ' / ')}`)
console.log('')
for (const [id, text, english, lemmas, grammar, roman] of pick(course.sentences, Number(sentences))) console.log(`${text}${roman ? ` (${roman})` : ''} = ${english}  [${lemmas.map((at) => course.lemmas[at].split(':')[1]).join(' ')}]  {${grammar.map((at) => course.grammar[at].id.split(':g:')[1]).join(' ')}}`)
