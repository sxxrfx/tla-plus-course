// Runs everything the lessons claim. Each spec goes through the page's checker and TLC, and both must say what the lesson says.
// In each exercise the empty start and every wrong answer must be refused, and our own answer accepted.
//   node test/lessons.mjs [numbers]
//   node test/lessons.mjs --quick [numbers]    only the page's checker, a second or two
import fs from 'node:fs'
import os from 'node:os'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { filesOf, readLesson, bare, places } from '../page/text.js'
import { judge as mark } from '../page/judge.js'
import { answer, graph, worth } from '../checker/graph.js'
import { tlc, warm, pool, JAR } from './tlc.mjs'
import { judge, tell } from './judge.mjs'
import { readWords, readFilms } from '../page/core.js'
import { DRAWINGS } from '../page/drawings.js'

const dir = path.resolve(import.meta.dirname, '../course/lessons'), args = process.argv.slice(2), quick = args.includes('--quick'), only = args.map(Number).filter(Boolean)
const lessons = fs.readdirSync(dir).filter(f => f.endsWith('.txt') && (!only.length || only.includes(parseInt(f)))).sort().map(f => readLesson(fs.readFileSync(path.join(dir, f), 'utf8'), parseInt(f)))
const faults = [], jobs = []
const wrong = (l, text) => faults.push(`lesson ${l.id}: ${text}`)
// What the lesson shows as the translation of a PlusCal program must be what the real translator writes.
const plain = s => s.replace(/\\\*.*$/gm, '').replace(/\s+/g, ' ')
function translated(l, s) {
  const [files, root] = filesOf(l, s.name), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pcal-')), f = path.join(dir, root + '.tla')
  fs.writeFileSync(f, files[root].replace(/^\\\* BEGIN TRANSLATION[\s\S]*?^\\\* END TRANSLATION.*$/m, ''))
  execFileSync('java', ['-XX:TieredStopAtLevel=1', '-cp', JAR, 'pcal.trans', '-nocfg', root + '.tla'], { cwd: dir, stdio: 'ignore' })
  const theirs = fs.readFileSync(f, 'utf8')
  fs.rmSync(dir, { recursive: true })
  if (plain(theirs) !== plain(files[root])) wrong(l, `${s.name} doesn’t show what the PlusCal translator writes`)
}
// Every text and every problem of the old course must be reachable from some lesson.
function nothingLost() {
  const at = path.join(dir, '../words'), all = fs.readdirSync(at).filter(f => f.endsWith('.html')), kept = new Set(lessons.flatMap(l => l.longer)), asked = lessons.flatMap(l => l.problems)
  const problems = all.filter(f => f.startsWith('ps-')).flatMap(f => [...fs.readFileSync(path.join(at, f), 'utf8').matchAll(/id="(ps-[a-z0-9]+-[a-z0-9-]+)"/g)].map(m => m[1]))
  for (const f of all) if (!f.startsWith('ps-') && !kept.has(f.slice(0, -5))) faults.push(`no lesson leads to the longer text ${f}`)
  for (const p of problems) if (asked.filter(a => a === p).length !== 1) faults.push(`the old problem ${p} belongs to ${asked.filter(a => a === p).length} lessons`)
  for (const p of asked) if (!problems.includes(p)) faults.push(`there is no old problem ${p}`)
}
if (!only.length) nothingLost()
const limit = { most: 100000 }
let endless = 0
const course = path.dirname(dir), text = f => fs.readFileSync(path.join(course, f), 'utf8')
const words = new Set(readWords(text('words.txt')).map(w => w.word)), films = readFilms(text('films.txt')), many = fs.readdirSync(dir).length

for (const l of lessons) {
  const all = JSON.stringify(l.blocks, (k, v) => ['code', 'given', 'start', 'answer', 'right', 'wrong'].includes(k) ? undefined : typeof v === 'string' ? v.replace(/`[^`]*`/g, '') : v)
  for (const [, w] of all.matchAll(/\{(?!line |lesson )([a-z][^}|"\\]*)(?:\|[^}]*)?\}/g)) if (!words.has(w)) wrong(l, `there is no word “${w}” in words.txt`)
  for (const [, n] of all.matchAll(/\{lesson (\d+)\}/g)) if (n > 36) wrong(l, `there is no lesson ${n}`)
  for (const f of l.film ?? []) if (!films[f]) wrong(l, `there is no film ${f}`)
  for (const n of l.needs) if (n >= l.id) wrong(l, `it needs lesson ${n}, which comes later`)
  for (const id of l.longer) if (!fs.existsSync(path.join(course, 'words', id + '.html'))) wrong(l, `there is no longer text ${id}`)
  for (const b of l.blocks) if (b.draw && b.draw !== 'none' && !DRAWINGS[b.draw]) wrong(l, `there is no drawing ${b.draw}`)
  for (const s of l.blocks.flatMap(b => b.specs ?? (b.spec ? [b.spec, b.swap ?? b.spec] : []))) if (!l.specs[s]) wrong(l, `there is no spec ${s}`)
  for (const s of Object.values(l.specs)) {
    if (s.text.includes('%%') || s.set.includes('%%') || !s.set.trim()) continue
    if (!quick && s.text.includes('--algorithm')) translated(l, s)
    const files = filesOf(l, s.name), r = answer(...files, limit)
    if (s.expect) {
      const [verdict, a, b] = s.expect.split(' ')
      const ok = r.verdict === verdict && (verdict === 'holds' ? !a || r.states === Number(a) : !a || r.kind === a && (!b || r.trace.length === Number(b)))
      if (!ok) wrong(l, `${s.name} should be “${s.expect}”, and is ${r.verdict} ${r.kind ?? ''} ${r.states} states, ${r.trace.length} long ${r.message ?? ''} ${r.at ?? ''}`)
    } else wrong(l, `${s.name} doesn’t say what to expect`)
    jobs.push({ id: `${l.id} ${s.name}`, files, r })
  }
  for (const b of l.blocks) {
    if (b.k === 'calc') for (const x of b.sums) {
      const files = b.spec ? filesOf(l, b.spec) : [{ Sum: '---- MODULE Sum ----\nEXTENDS Integers\n====' }, 'Sum', ''], w = worth(...files, x.text)
      if (w.trouble) wrong(l, `${x.text}: ${w.trouble}`)
      else {
        const [mods, root, set] = files, text = mods[root].replace(/\n====\s*$/, `\nASSUME (${x.text}) = (${w.value})\n====\n`)
        jobs.push({ id: `${l.id} ${x.text}`, files: [{ ...mods, [root]: text }, root, set], r: { verdict: 'holds', states: 0, trace: [] }, sum: w.value })
      }
    }
    if ((b.k === 'bench' || b.k === 'all' || b.k === 'runs') && b.code) for (const n of b.code.split(',')) if (n !== 'none' && !places(l.specs[b.spec].text)[n]) wrong(l, `${b.spec} has no ${n} to show`)
    if (b.k === 'bench' && b.run && b.run !== 'check') {
      const g = graph(...filesOf(l, b.spec)); let at = g.starts[0]
      for (const x of b.run.split(';')) { const s = g.steps[at].find(s => s.label === x); if (!s) { wrong(l, `${b.spec} can’t do ${x}`); break } at = s.to }
    }
    if (b.k === 'ask' && b.options.filter(o => o.right).length !== 1) wrong(l, `the question “${b.ask}” needs one right answer`)
    if (b.k !== 'ex') continue
    if (b.pick) { if (b.pick.filter(o => o.right).length !== 1) wrong(l, `${b.id} needs one right choice`); continue }
    const say = r => `${r.head} ${r.say ?? ''} ${r.line ?? ''}`
    const a = mark(l, b, b.answer); if (!a.ok) wrong(l, `our own answer to ${b.id} is refused: ${say(a)}`)
    for (const w of b.right) { const r = mark(l, b, w.text); if (!r.ok) wrong(l, `${b.id} refuses a right answer: ${w.why}: ${say(r)}`) }
    if (mark(l, b, b.start).ok) wrong(l, `${b.id} accepts an empty answer`)
    if (!b.wrong.length) wrong(l, `${b.id} has no wrong answer to test`)
    for (const w of b.wrong) { const r = mark(l, b, w.text); if (r.ok) wrong(l, `${b.id} accepts a wrong answer: ${w.why}`); else if (process.env.SAY) console.log(`  ${l.id} ${b.id}, ${w.why}: ${say(r)}`) }
    for (const [why, text] of [['answer', b.answer], ...[...b.right, ...b.wrong].map(w => [w.why, w.text])]) for (const c of b.cases) {
      const files = filesOf(l, c.spec, text), r = answer(...files, limit)
      if (r.verdict === 'unfinished' && why !== 'answer') endless++
      else jobs.push({ id: `${l.id} ${b.id} ${c.spec} (${why})`, files, r })
    }
  }
}
if (quick) {
  console.log(`${lessons.length} lessons, ${faults.length} things are wrong`)
  faults.forEach(f => console.log(f))
  process.exit(faults.length ? 1 : 0)
}
warm()
let same = 0
await pool(jobs, 5, async j => {
  const b = await tlc(...j.files, { seconds: 60 }), a = { ...j.r, long: j.r.trace.length, ms: 0 }, v = judge(a, b)
  if (v === 'same') same++
  else faults.push(tell({ id: j.id + (j.sum ? ' = ' + j.sum : ''), ours: a, theirs: b }))
})
console.log(`${lessons.length} lessons: TLC agrees on ${same} of ${jobs.length} runs, and ${faults.length} things are wrong${endless ? `. ${endless} wrong answers never end, so TLC wasn’t asked` : ''}`)
faults.forEach(f => console.log(f))
process.exitCode = faults.length ? 1 : 0
