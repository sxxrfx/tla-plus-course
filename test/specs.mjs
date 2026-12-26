// Every spec the checker is held against TLC with, and TLC's answers to them, kept in answers.txt under a hash of the question.
// So a spec that hasn't changed is never asked about again, and one that has changed has no answer until `node test/ask.mjs` gets it.
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { filesOf, readLesson } from '../page/text.js'
import { worth } from '../checker/graph.js'
import { CASES } from './make/cases.mjs'
import { CORNERS } from './make/corners.mjs'
import { grow } from './make/gaps.mjs'

const COURSE = path.resolve(import.meta.dirname, '../course'), ANSWERS = path.join(import.meta.dirname, 'answers.txt')
export const hash = (x, long = 9) => createHash('sha256').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('base64url').slice(0, long)
const once = f => { let made; return () => made ??= f() }
const range = (first, many) => Array.from({ length: many }, (_, i) => first + i)

export const lessons = once(() => fs.readdirSync(path.join(COURSE, 'lessons')).filter(f => f.endsWith('.txt')).sort().map(f => readLesson(fs.readFileSync(path.join(COURSE, 'lessons', f), 'utf8'), parseInt(f))))

/* The specs in course/specs. Their settings mostly begin with the name of their module; these don't. */
const ROOTS = Object.fromEntries(Object.entries({
  ScaleTwoPhase: 'Scale2 Scale3 Scale4 Scale5 Scale6 Scale7 Scale8 ScaleS2 ScaleS3 ScaleS4 ScaleS5 ScaleS6 ScaleS7 ScaleS8',
  MCAB2: 'ab2empty ab2fair ab2refine ab2safety ab2string ab2wrong', AB2H: 'ab2h', MCAB2P: 'ab2p', MCAB2Pw: 'ab2pw',
  MCAB3: 'ab3fair ab3safety', MCAB: 'abfair abnofair absafety abweak abwfnext', ABNoAckBit: 'acknobit', ABNoBit: 'rcvnobit',
  MCABSpec: 'eq1 eq2 fair nofair one safety wfb wfb2', SimpleProgram: 'sp-deadlock sp-fair sp-hack sp-nofair',
  TwoPhaseBad: 'bad', MCTwoPhase: 'implements nostutter typeok', MCTrace: 'trace',
}).flatMap(([root, names]) => names.split(' ').map(n => [n, root])))
const folder = Object.fromEntries(['', 'ab', 'impl'].map(sub => [sub, once(() => Object.fromEntries(fs.readdirSync(path.join(COURSE, 'specs', sub)).filter(f => /\.(tla|cfg)$/.test(f)).map(f => [f, fs.readFileSync(path.join(COURSE, 'specs', sub, f), 'utf8')])))]))
const used = (all, root) => {
  const files = {}, take = n => { const t = all[n + '.tla']; if (!t || files[n]) return; files[n] = t; for (const m of t.matchAll(/EXTENDS\s+([\w\s,]+?)\n(?=\S|\s*\n|\s*[A-Z\\-])|INSTANCE\s+(\w+)/g)) (m[1] ?? m[2]).split(/[\s,]+/).forEach(take) }
  take(root)
  return files
}
// These take nearly nine tenths of the checker's time together, so they are a part of their own. The slowest come first, so that no thread begins with one of them at the end.
export const LONG = `MCPaxosCommit without SYMMETRY, MCBadMajority without SYMMETRY, PSl7_PaxosBooking, PSl7_PaxosBooking_2up, ScaleS8 without SYMMETRY, Scale8, ScaleS7 without SYMMETRY, Scale7, PSfinal_SchedulerInd_Guess, PSb2_Pool_8x4,
PSb2_Pool_8x4s without SYMMETRY, PSl9_BookingCrash, PSfinal_SchedulerInd, PSl9_BookingLive_WFSpec, PSl9_BookingLive_SFSpec, Scale6, PSl9_BookingLive, ScaleS6 without SYMMETRY, PSl9_BookingLive_NoTMRetrySpec, QuickSort, OneDecree, PSl7_PaxosBooking_oneup, OneDecreeForget, Scale5, ScaleS5 without SYMMETRY, PSb2_Pool_7x3`.split(/,\s+/)
const inCourse = once(() => Object.keys(folder).flatMap(sub => {
  const all = folder[sub]()
  return Object.keys(all).filter(f => f.endsWith('.cfg')).flatMap(f => {
    const name = f.slice(0, -4), id = path.join(sub, name), settings = all[f]
    const root = ROOTS[name] ?? Object.keys(all).filter(m => m.endsWith('.tla') && name.startsWith(m.slice(0, -4))).sort((a, b) => b.length - a.length)[0].slice(0, -4)
    const one = (id, settings) => ({ id, get: () => ({ files: used(all, root), root, settings }), most: 400000, long: LONG.includes(id) })
    return [one(id, settings), .../^SYMMETRY/m.test(settings) ? [one(id + ' without SYMMETRY', settings.replace(/^SYMMETRY.*$/m, ''))] : []]
  })
}))

/* Everything a lesson shows or asks for: its specs, its sums, and each answer to an exercise in each spec it is tried in. */
export function runsOf(l) {
  const run = (id, [files, root, settings], more) => ({ id: `lesson ${l.id} ${id}`, get: () => ({ files, root, settings }), most: 100000, ...more })
  return [
    ...Object.values(l.specs).filter(s => !(s.text + s.set).includes('%%') && s.set.trim()).map(s => run(s.name, filesOf(l, s.name))),
    ...l.blocks.filter(b => b.k === 'calc').flatMap(b => b.sums.map(x => {
      const [files, root, set] = b.spec ? filesOf(l, b.spec) : [{ Sum: '---- MODULE Sum ----\nEXTENDS Integers\n====' }, 'Sum', '']
      return run(x.text, [{ ...files, [root]: files[root].replace(/\n====\s*$/, `\nASSUME (${x.text}) = (${worth(files, root, set, x.text).value})\n====\n`) }, root, set])
    })),
    // an answer that never ends in the page wouldn't end in TLC either
    ...l.blocks.filter(b => b.k === 'ex' && !b.pick).flatMap(b => [{ why: 'our answer', text: b.answer }, ...b.right, ...b.wrong].flatMap(w => b.cases.map(c => run(`${b.id} ${c.spec} (${w.why})`, filesOf(l, c.spec, w.text), { endless: w.why !== 'our answer' })))),
  ]
}

const G = body => ({ G: body.startsWith('----') ? body : `---- MODULE G ----\nEXTENDS Integers, FiniteSets\nVARIABLE x\n${body}\n====\n` })
/** Kind to specs. Each is { id, get() → { files, root, settings }, most }. */
export const SPECS = {
  case: () => CASES.map(([id, , , , , settings, body]) => ({ id, get: () => ({ files: G(body), root: 'G', settings }) })),
  corner: () => CORNERS.map(c => ({ id: c.id, get: () => c, most: 20000 })),
  random: () => [...range(100000, 1000), ...range(1000000, 1000), ...range(2300000, 700)].map(random),
  course: inCourse,
  lesson: () => lessons().flatMap(runsOf),
}
export const random = seed => ({ id: String(seed), get: () => grow(seed), most: 20000 })
export const question = ({ files, root, settings }) => hash([files, root, settings])

/* What TLC said, in a letter or two */
const SAYS = { h: ['holds'], i: ['breaks', 'invariant'], s: ['breaks', 'start'], t: ['breaks', 'step'], r: ['breaks', 'run'], k: ['breaks', 'stuck'], a: ['breaks', 'assume'], e: ['empty'], n: ['senseless'], u: ['unreadable'], w: ['always'], x: ['refused'], z: ['unfinished'] }
export const write = (b, sort) => [Object.keys(SAYS).find(k => SAYS[k][0] === b.verdict && (SAYS[k][1] ?? null) === (b.kind ?? null)) + (sort === 'same' ? '' : sort[0]), b.states || 0, b.long || 0, b.depth || 0].join(' ').replace(/( 0)+$/, '')
const SORTS = { d: 'declined', l: 'lost', c: 'cut', o: 'order' }
export const parse = line => { const [says, states = 0, long = 0, depth = 0] = line.split(' '), [verdict, kind = null] = SAYS[says[0]]; return { verdict, kind, states: +states, long: +long, depth: +depth, sort: SORTS[says[1]] ?? 'same' } }
/** Everything kept, as one table from question to answer. */
export const kept = once(() => new Map((fs.existsSync(ANSWERS) ? fs.readFileSync(ANSWERS, 'utf8') : '').split('\n').filter(l => l && !l.startsWith('#')).map(l => { const i = l.indexOf(' '); return [l.slice(0, i), l.slice(i + 1)] })))
export const keep = table => fs.writeFileSync(ANSWERS, `# What TLC 1.7.4 and its parser said. Written by test/ask.mjs, and read by test/specs.mjs, which also says what the letters mean.\n${[...table].map(([k, v]) => `${k} ${v}`).sort().join('\n')}\n`)
