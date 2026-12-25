// Works out random expressions in the page, then asks the real TLC whether each one equals that value.
//   node test/values.mjs FIRST HOW_MANY_MODULES
import { load } from '../checker/mean.js'
import * as V from '../checker/value.js'
import { Unreadable } from '../checker/read.js'
import { Wide, WIDE, dice } from './grow.mjs'
import { tlc, warm, pool } from './tlc.mjs'

const first = Number(process.argv[2] ?? 1), many = Number(process.argv[3] ?? 60), EACH = 40
const HEAD = 'EXTENDS Integers, Sequences, FiniteSets, TLC\nRECURSIVE Sum(_)\nSum(S) == IF S = {} THEN 0 ELSE LET e == CHOOSE e \\in S : TRUE IN e + Sum(S \\ {e})\nFirst(S) == CHOOSE e \\in S : TRUE\n'
const module = body => ({ G: `---- MODULE G ----\n${HEAD}${body}\n====\n` })
warm()
let same = 0, silent = 0, refused = 0
const off = []
await pool(Array.from({ length: many }, (_, i) => first + i), 5, async seed => {
  const d = dice(seed + 5e6), tests = []
  while (tests.length < EACH) {
    const w = new Wide(d, { loose: d.chance(0.4) ? 0.5 : 0, wrong: d.chance(0.1) ? 0.05 : 0, words: ['"a"', '"b"', '"cat"', '"Cat"'], helpers: [{ name: 'Sum', gives: 'num', takes: ['set'] }, { name: 'First', gives: 'num', takes: ['set'] }] })
    const text = w.make(d.pick(WIDE), [], 1 + d.upto(3))
    let value
    try { const { scope } = load(module(`D == ${text}`), 'G', ''); value = scope.names.get('D').code.ev(null, null, null); V.key(value); value = V.show(value) } catch (x) {
      if (x instanceof Unreadable) { refused++; continue }
      if (x instanceof V.Broken || x instanceof V.TooBig || x instanceof RangeError) { silent++; continue }
      throw x
    }
    tests.push([text, value])
  }
  const ask = async list => {
    const r = await tlc(module(list.map(([t, v], i) => `ASSUME A${i} == (${t}) = ${v}`).join('\n')), 'G', '', { keep: false, memory: 200 })
    if (r.verdict === 'holds') { same += list.length; return }
    if (list.length === 1) { off.push(`${list[0][0]}\n    page ${list[0][1]}\n    TLC  ${(r.message ?? '').replaceAll('\n', ' ').slice(0, 300)}`); return }
    const half = list.length >> 1
    await ask(list.slice(0, half)); await ask(list.slice(half))
  }
  await ask(tests)
})
console.log(off.slice(0, 40).join('\n'))
console.log(`${same + off.length} values worked out twice: ${same} the same, ${off.length} different. ${silent} had no value and ${refused} could not be read, and are not counted.`)
if (off.length) process.exitCode = 1
