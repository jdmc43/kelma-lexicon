// OpenRouter chat completions for the AI steps: JSON answers, every answer cached by
// its request (data/ai-cache: nothing is paid for twice), every call's cost logged
// (data/ai-ledger.jsonl), a spending cap per run (LEXICON_AI_BUDGET_USD, default 5).
import { createHash } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const root = new URL('..', import.meta.url).pathname
const CACHE = `${root}data/ai-cache`
const LEDGER = `${root}data/ai-ledger.jsonl`
let spent = 0
const budget = Number(process.env.LEXICON_AI_BUDGET_USD || 5)

export const spentThisRun = () => spent

export function ledgerTotal() {
  if (!existsSync(LEDGER)) return 0
  return readFileSync(LEDGER, 'utf8').split('\n').filter(Boolean).reduce((sum, line) => sum + (JSON.parse(line).cost || 0), 0)
}

function firstJson(text) {
  const start = text.search(/[[{]/)
  if (start < 0) throw new Error(`no JSON in answer: ${text.slice(0, 200)}`)
  const open = text[start]
  const close = open === '{' ? '}' : ']'
  const end = text.lastIndexOf(close)
  return JSON.parse(text.slice(start, end + 1))
}

/**
 * @param {object} input
 * @param {string} input.model OpenRouter model id
 * @param {string} input.system
 * @param {string} input.user
 * @param {object} [input.schema] a JSON schema for the answer (strict structured output)
 * @param {string} input.task for the ledger
 * @param {number} [input.maxTokens]
 * @returns {Promise<{ answer: any, cost: number, cached: boolean }>}
 */
export async function askJson({ model, system, user, schema = null, task, maxTokens = 16000, reasoning = 'low' }) {
  const key = createHash('sha256').update(JSON.stringify({ model, system, user, schema })).digest('hex')
  const file = `${CACHE}/${key.slice(0, 2)}/${key}.json`
  if (existsSync(file)) return { answer: JSON.parse(readFileSync(file, 'utf8')).answer, cost: 0, cached: true }
  // LEXICON_AI_OFFLINE=1: cached answers only (no call is made, none is paid for).
  if (process.env.LEXICON_AI_OFFLINE === '1') throw new Error('not cached (LEXICON_AI_OFFLINE)')
  if (spent >= budget) throw new Error(`AI budget of $${budget} for this run reached (LEXICON_AI_BUDGET_USD)`)
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) throw new Error('OPENROUTER_API_KEY is not set')
  const body = {
    model,
    temperature: 0,
    max_tokens: maxTokens,
    usage: { include: true },
    // Thinking spends most of the answer's tokens on lookups like these: a little only.
    ...(reasoning ? { reasoning: { effort: reasoning } } : reasoning === false ? { reasoning: { enabled: false } } : {}),
    messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    ...(schema ? { response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema } } } : {})
  }
  let lastError
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'X-Title': 'Kelma lexicon build' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(Number(process.env.LEXICON_AI_TIMEOUT_MS) || 300_000)
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data.error) throw new Error(`OpenRouter ${response.status}: ${JSON.stringify(data.error || data).slice(0, 300)}`)
      const choice = data.choices?.[0]
      const cost = Number(data.usage?.cost) || 0
      spent += cost
      appendFileSync(LEDGER, JSON.stringify({ at: new Date().toISOString(), task, model: data.model || model, cost, input: data.usage?.prompt_tokens, output: data.usage?.completion_tokens }) + '\n')
      if (choice?.finish_reason === 'length') throw new Error('answer cut off (max_tokens)')
      const answer = firstJson(String(choice?.message?.content || ''))
      mkdirSync(`${CACHE}/${key.slice(0, 2)}`, { recursive: true })
      writeFileSync(file, JSON.stringify({ model, task, answer }))
      return { answer, cost, cached: false }
    } catch (err) {
      lastError = err
      if (/budget/.test(err.message)) throw err
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt))
    }
  }
  throw lastError
}

/** Runs jobs with at most `limit` at once; results in order. */
export async function pool(items, limit, worker) {
  const results = new Array(items.length)
  let next = 0
  async function run() {
    while (next < items.length) {
      const index = next++
      results[index] = await worker(items[index], index)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run))
  return results
}
