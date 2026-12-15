#!/usr/bin/env node
// The nets as SQLite files (nets/<code>.sqlite.gz): what servers and Kelma Review open, looking each word up in the
// file instead of holding a language's every form in memory (@kelma/words' netdb.mjs; the same answers as the JSON).
//
//   node scripts/build-db.mjs            every built net
//   node scripts/build-db.mjs de ja      some
import { readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync, gzipSync } from 'node:zlib'
import { writeNetFile } from '@kelma/words/node'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const dir = path.join(root, 'nets')
const asked = process.argv.slice(2)
const codes = readdirSync(dir).filter((file) => file.endsWith('.json.gz')).map((file) => file.replace('.json.gz', ''))
  .filter((code) => !asked.length || asked.includes(code)).sort()
for (const code of codes) {
  const started = Date.now()
  const json = JSON.parse(gunzipSync(readFileSync(path.join(dir, `${code}.json.gz`))).toString('utf8'))
  const file = path.join(tmpdir(), `kelma-net-${code}-${process.pid}.sqlite`)
  rmSync(file, { force: true })
  await writeNetFile(json, file)
  const bytes = readFileSync(file)
  writeFileSync(path.join(dir, `${code}.sqlite.gz`), gzipSync(bytes, { level: 9 }))
  rmSync(file, { force: true })
  console.log(`${code}: ${(bytes.length / 1e6).toFixed(1)} MB, gzipped ${(statSync(path.join(dir, `${code}.sqlite.gz`)).size / 1e6).toFixed(1)} MB (${Date.now() - started} ms)`)
}
