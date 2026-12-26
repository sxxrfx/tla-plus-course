// Gets the answers that test/answers.txt lacks from the real tools. It needs Java and TLC, and takes half a second for each question.
//   node test/ask.mjs                    asks about everything new, and forgets the answers that nothing uses any more
//   node test/ask.mjs random FIRST MANY  holds the checker against TLC on new random specs, and keeps nothing.
//                                        Below a million they are small, from a million on machines, from two million on full of gaps
//   node test/ask.mjs values FIRST MANY  the same with random expressions, 40 at a time
import { check } from '../checker/run.js'
import { INFIX } from '../checker/read.js'
import { grouped, plain, programs, ROWS, SEEDS, SLIPS, still, sums, valuesOf } from './checker.mjs'
import { judge, tell } from './judge.mjs'
import { ready, tlc, translate, trees } from './make/tlc.mjs'
import { hash, keep, kept, parse, question, random, SPECS, write } from './specs.mjs'

ready()
const [what, first, many] = process.argv.slice(2), seeds = Array.from({ length: +many }, (_, i) => +first + i), off = [], tally = {}
const pool = async (jobs, work) => { let next = 0; await Promise.all(Array.from({ length: 5 }, async () => { while (next < jobs.length) await work(jobs[next++]) })) }
const against = async (s, limits) => {
  const q = s.get(), ours = check(q.files, q.root, q.settings, { most: s.most })
  if (s.endless && ours.verdict === 'unfinished') return null
  const theirs = await tlc(q, limits), sort = judge(ours, theirs)
  tally[sort] = (tally[sort] ?? 0) + 1
  if (sort !== 'same') off.push([sort, `${sort}  ${s.id}\n${tell(ours, theirs)}`])
  return write(theirs, sort)
}
// The values the page works out, 40 to a spec. When TLC doesn't agree with all of them, the spec is halved until the wrong one is left.
async function confirm(list) {
  const { verdict, message } = await tlc(sums(list.map(([t, v], i) => `ASSUME A${i} == (${t}) = ${v}`).join('\n')), { memory: 200 })
  if (verdict === 'holds') { tally.same = (tally.same ?? 0) + list.length; return true }
  if (list.length === 1) { off.push(['DIFFERENT', `DIFFERENT  ${list[0][0]}\n    page  ${list[0][1]}\n    TLC   ${message?.replaceAll('\n', ' ').slice(0, 300)}`]); return false }
  const half = list.length >> 1
  return !(await Promise.all([confirm(list.slice(0, half)), confirm(list.slice(half))])).includes(false)
}

if (what === 'random') await pool(seeds.map(random), s => against(s, { seconds: 40, memory: 200 }))
else if (what === 'values') await pool(seeds, s => confirm(valuesOf(s)))
else {
  const had = kept(), table = new Map(), fill = async (k, f) => { const v = had.get(k) ?? await f(); if (v) table.set(k, v) }
  await pool(Object.values(SPECS).flatMap(all => all()), s => fill(question(s.get()), () => against(s)))
  await pool(SEEDS, s => { const list = valuesOf(s); return fill(hash(list), async () => await confirm(list) && 'confirmed') })
  await pool(programs(), p => fill(hash(p.untranslated), async () => hash(plain(await translate(p)))))
  const rows = Object.values(ROWS).filter(l => { const v = had.get(hash(l)); if (v === hash(l.map(grouped))) table.set(hash(l), v); return !table.has(hash(l)) })
  if (rows.length) {
    const theirs = await trees(rows.flat(), Object.keys(INFIX).filter(op => !'=> <=> ~> /\\ \\/ = # < > <= >= \\in \\notin \\subseteq @@ :> \\ \\cap \\cup .. + - % \\X * \\o \\div ^ -+-> \\cdot ::='.split(' ').includes(op)))
    for (const l of rows) table.set(hash(l), hash(l.map(x => { const real = theirs.shift(), mine = grouped(x); if (mine === 'REFUSED') return mine; if (mine !== real) off.push(['DIFFERENT', `DIFFERENT  ${x}   page: ${mine}   real: ${real}`]); return real })))
  }
  for (const p of SLIPS) { const { verdict } = await tlc(still(p)); console.log(`${p} is true, and TLC says: ${verdict}`) }
  keep(table)
  console.log(`${table.size} answers kept, ${[...table.keys()].filter(k => !had.has(k)).length} of them new`)
}
off.sort().slice(0, 60).forEach(([, t]) => console.log(t))
console.log(JSON.stringify(tally))
process.exitCode = off.some(([s]) => s === 'DIFFERENT') ? 1 : 0
