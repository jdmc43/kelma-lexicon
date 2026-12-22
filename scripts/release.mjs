#!/usr/bin/env node
// Publishes the built nets as a version:
//   1. a GitHub release <version> with the nets as assets: <code>.json.gz, and <code>.sqlite.gz (scripts/build-db.mjs),
//      which servers (the Immersion API) and Kelma Review download and look words up in; and the courses
//      (scripts/build-course.mjs) as <code>.course.json.gz;
//   2. a commit on the orphan branch `nets` holding only the nets (and the licence), tagged
//      nets-<version>, which jsDelivr serves to browsers (the extension without Kelma, CORS open):
//      https://cdn.jsdelivr.net/gh/jdmc43/kelma-lexicon@nets-<version>/<code>.json.gz
//
//   node scripts/release.mjs v2026.12.14            (gh must be signed in; the nets built)
//   node scripts/release.mjs v2026.12.14 --dry-run
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const [version, flag] = process.argv.slice(2)
const dry = flag === '--dry-run'
if (!/^v\d{4}\.\d{1,2}\.\d{1,2}(-\d+)?$/.test(version || '')) {
  console.error('usage: node scripts/release.mjs v<yyyy.m.d>[-n] [--dry-run]')
  process.exit(1)
}
const run = (cmd, args, options = {}) => {
  console.log(`$ ${cmd} ${args.join(' ')}`)
  return dry && !options.always ? '' : execFileSync(cmd, args, { cwd: root, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', ...options })
}

const nets = readdirSync(path.join(root, 'nets')).filter((file) => file.endsWith('.json.gz')).sort()
if (!nets.length) throw new Error('no nets: build them first (scripts/build-net.mjs)')
const databases = nets.map((file) => file.replace('.json.gz', '.sqlite.gz'))
const missing = databases.filter((file) => !existsSync(path.join(root, 'nets', file)))
if (missing.length) throw new Error(`no databases for ${missing.join(', ')}: node scripts/build-db.mjs`)
if (run('git', ['status', '--porcelain'], { always: true }).trim()) throw new Error('commit the sources first (the release is tagged at HEAD)')

// A release's files are named flat: a course beside its net is <code>.course.json.gz.
const courses = readdirSync(path.join(root, 'courses')).filter((file) => file.endsWith('.json.gz')).sort()
if (!courses.length) throw new Error('no courses: build them first (scripts/build-course.mjs all)')
const courseDir = mkdtempSync(path.join(tmpdir(), 'lexicon-courses-'))
const courseFiles = courses.map((file) => path.join(courseDir, file.replace('.json.gz', '.course.json.gz')))
courses.forEach((file, at) => copyFileSync(path.join(root, 'courses', file), courseFiles[at]))

// 1. The GitHub release (tagged at HEAD).
const notes = path.join(tmpdir(), `lexicon-${version}.md`)
writeFileSync(notes, `The Kelma lexicon's nets (${nets.length}) and courses (${courses.length}), CC BY-SA 4.0; the courses' sentences: Tatoeba, CC BY 2.0 FR, and the Darija Open Dataset, MIT. Built from ${run('git', ['rev-parse', '--short', 'HEAD'], { always: true }).trim()}.\n\nBrowsers: https://cdn.jsdelivr.net/gh/jdmc43/kelma-lexicon@nets-${version}/<code>.json.gz\n`)
run('gh', ['release', 'create', version, '--target', run('git', ['rev-parse', 'HEAD'], { always: true }).trim(), '--title', version, '--notes-file', notes, ...[...nets, ...databases].map((file) => path.join('nets', file)), ...courseFiles])

// 2. The nets branch: a worktree of it, the nets copied in, committed, tagged, pushed.
const worktree = mkdtempSync(path.join(tmpdir(), 'lexicon-nets-'))
rmSync(worktree, { recursive: true })
const hasBranch = run('git', ['ls-remote', '--heads', 'origin', 'nets'], { always: true }).trim() !== ''
try {
  if (hasBranch) {
    run('git', ['fetch', 'origin', 'nets'], { always: true })
    run('git', ['worktree', 'add', '-B', 'nets', worktree, 'origin/nets'], { always: true })
  } else {
    run('git', ['worktree', 'add', '--detach', worktree], { always: true })
    run('git', ['switch', '--orphan', 'nets'], { cwd: worktree, always: true })
  }
  for (const file of readdirSync(worktree)) if (file !== '.git') rmSync(path.join(worktree, file), { recursive: true, force: true })
  for (const file of nets) copyFileSync(path.join(root, 'nets', file), path.join(worktree, file))
  for (const file of ['LICENSE', 'NOTICE']) if (existsSync(path.join(root, file))) copyFileSync(path.join(root, file), path.join(worktree, file))
  writeFileSync(path.join(worktree, 'README.md'), `# The Kelma lexicon's nets\n\nOnly the built nets (one per language, gzipped JSON), one commit per version, tagged nets-<version>. Sources, licence details and how they are built: the main branch.\n\n    https://cdn.jsdelivr.net/gh/jdmc43/kelma-lexicon@nets-<version>/<code>.json.gz\n`)
  run('git', ['add', '-A'], { cwd: worktree, always: true })
  run('git', ['commit', '-q', '-m', `Nets ${version}`], { cwd: worktree })
  run('git', ['tag', `nets-${version}`], { cwd: worktree })
  run('git', ['push', '-q', 'origin', 'nets', `nets-${version}`], { cwd: worktree })
} finally {
  execFileSync('git', ['worktree', 'remove', '--force', worktree], { cwd: root, stdio: 'ignore' })
}
console.log(`released ${version}: ${nets.length} nets; browsers: https://cdn.jsdelivr.net/gh/jdmc43/kelma-lexicon@nets-${version}/de.json.gz`)
