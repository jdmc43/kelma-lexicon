// Short English meanings for a course's words that the sources don't define (COURSE_WANTED=1 build-course.mjs lists them),
// from the word and one of its sentences.
//   COURSE_WANTED=1 node scripts/build-course.mjs all && node scripts/course/fill-meanings.mjs   (OPENROUTER_API_KEY)
import fs from 'node:fs'
import { askJson, pool, spentThisRun } from '../../src/ai.mjs'

const SYSTEM = `You write the English side of a beginner's vocabulary cards. Each item is a dictionary word (headword and part of speech) of the language named, and a sentence it is used in, with a free translation. Give the meaning a beginner's dictionary puts first for the word in that use: one to four English words, at most two senses with a comma between, verbs with "to", no brackets, no grammar terms, no explanation. The sentence only tells you which word it is: never copy a phrase of its translation that means something else (Spanish que is "that", not "whatever"). For little words give the plain English equivalent: French pas "not", Italian di "of, from", Spanish mi "my", German sein "to be", Spanish se "himself, herself". meaning is empty when the word is a person's or place's name, foreign, a typo, vulgar or insulting, or when the sentence uses a different word than the headword (headword Habe, the noun, but the sentence has ich habe).`
const SCHEMA = { type: 'object', properties: { items: { type: 'array', items: { type: 'object', properties: { n: { type: 'integer' }, meaning: { type: 'string' } }, required: ['n', 'meaning'], additionalProperties: false } } }, required: ['items'], additionalProperties: false }

/** What Gemini answered before is kept; DeepSeek answers the rest as well, faster and for less. */
function ask(request) {
  const offline = process.env.LEXICON_AI_OFFLINE
  process.env.LEXICON_AI_OFFLINE = '1' // (Read as the call starts, before anything is awaited.)
  const kept = askJson({ ...request, model: 'google/gemini-3.8-flash' })
  if (offline === undefined) delete process.env.LEXICON_AI_OFFLINE
  return kept.catch(() => askJson({ ...request, model: 'deepseek/deepseek-v4-flash', reasoning: false }))
}

const jobs = []
for (const file of fs.readdirSync('data/course').filter((name) => name.endsWith('.wanted.json'))) {
  const code = file.split('.')[0]
  const wanted = JSON.parse(fs.readFileSync(`data/course/${file}`))
  for (let at = 0; at < wanted.length; at += 40) jobs.push({ code, items: wanted.slice(at, at + 40) })
}
console.log(`${jobs.reduce((sum, job) => sum + job.items.length, 0)} words in ${jobs.length} batches`)
if (process.argv.includes('--count')) process.exit()
const found = new Map()
await pool(jobs, 10, async ({ code, items }) => {
  const user = `Language: ${code}\n` + items.map((item, n) => `${n}. ${item.word} (${item.pos || '?'}): ${item.text} = ${item.english}`).join('\n')
  try {
    const { answer } = await ask({ task: `meanings-${code}`, system: SYSTEM, schema: SCHEMA, user })
    for (const { n, meaning } of answer.items) if (items[n] && meaning.length <= 60) found.set(code, [...(found.get(code) || []), { id: items[n].id, meaning: meaning.trim() }])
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
