// Short English meanings for a course's words that the sources don't define (COURSE_WANTED=1 build-course.mjs lists them),
// from the word and one of its sentences.
//   COURSE_WANTED=1 node scripts/build-course.mjs all && node scripts/course/fill-meanings.mjs   (OPENROUTER_API_KEY)
import fs from 'node:fs'
import { askJson, pool, spentThisRun } from '../../src/ai.mjs'

const SYSTEM = `You write the English side of a language learner's vocabulary cards. Each item is a dictionary word (its headword and part of speech) in the language named, and a sentence it appears in with its translation. Give the word's usual meaning that fits the sentence, as a dictionary would: at most five words, verbs with "to", no explanation. meaning is empty for a person's or place's name, a foreign word, a typo, or a vulgar or insulting word.`
const SCHEMA = { type: 'object', properties: { items: { type: 'array', items: { type: 'object', properties: { n: { type: 'integer' }, meaning: { type: 'string' } }, required: ['n', 'meaning'], additionalProperties: false } } }, required: ['items'], additionalProperties: false }

const jobs = []
for (const file of fs.readdirSync('data/course').filter((name) => name.endsWith('.wanted.json'))) {
  const code = file.split('.')[0]
  const wanted = JSON.parse(fs.readFileSync(`data/course/${file}`))
  for (let at = 0; at < wanted.length; at += 40) jobs.push({ code, items: wanted.slice(at, at + 40) })
}
console.log(`${jobs.reduce((sum, job) => sum + job.items.length, 0)} words in ${jobs.length} batches`)
if (process.argv.includes('--count')) process.exit()
const found = new Map()
await pool(jobs, 12, async ({ code, items }) => {
  const user = `Language: ${code}\n` + items.map((item, n) => `${n}. ${item.word} (${item.pos || '?'}): ${item.text} = ${item.english}`).join('\n')
  try {
    const { answer } = await askJson({ model: ['ary', 'ar', 'fa', 'ur', 'he', 'yue', 'th'].includes(code) ? 'google/gemini-3.8-flash' : 'anthropic/claude-haiku-5.5', task: `meanings-${code}`, system: SYSTEM, schema: SCHEMA, user })
    for (const { n, meaning } of answer.items) if (items[n] && meaning.trim() && meaning.length <= 60) found.set(code, [...(found.get(code) || []), { id: items[n].id, meaning: meaning.trim() }])
  } catch (error) { console.error(`${code}: ${error.message}`) }
})
for (const [code, list] of found) {
  fs.mkdirSync(`sources/${code}`, { recursive: true })
  const file = `sources/${code}/meanings.jsonl`
  const had = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(JSON.parse) : []
  const all = new Map([...had, ...list].map((entry) => [entry.id, entry]))
  fs.writeFileSync(file, [...all.values()].sort((a, b) => (a.id < b.id ? -1 : 1)).map((entry) => JSON.stringify(entry)).join('\n') + '\n')
}
console.log(`${[...found.values()].reduce((sum, list) => sum + list.length, 0)} written, $${spentThisRun().toFixed(3)}`)
