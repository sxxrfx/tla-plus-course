// Promises about whole runs that TLC 1.7.4 gets wrong, because a part of them mentions no variable.
// Here the truth needs no tool. The spec has one run, and in it x stays 0 for ever. So each plain part has the
// same value at every moment, [] and <> change nothing, and P ~> Q is the same as P => Q.
//   node test/tlc-slips.mjs        the page against that truth on 3000 promises, and TLC on the listed ones
import { check } from '../checker/run.js'
import { tlc, warm, pool } from './tlc.mjs'
import { dice } from './grow.mjs'

const spec = p => ({ G: `---- MODULE G ----\nEXTENDS Integers\nVARIABLE x\nInit == x = 0\nNext == x' = x\nRun == ${p}\n====\n` })
const settings = 'INIT Init\nNEXT Next\nPROPERTY Run\n'
const SLIPS = [
  ['<>(TRUE)', true], ['<>(1 = 1)', true], ['(1 = 2) ~> (x = 1)', true], ['[](1 = 1 \\/ <>[](x = 1))', true],
  ['[](x = 0 => <>(1 = 1))', true], ['[](1 = 2 => <>(x = 1))', true], ['[](1 = 2 => [](x = 1))', true], ['(1 = 1) \\/ <>(x = 1)', true],
  ['[](\\A i \\in 2147483646..2147483647 : i > x)', true],   // the range ends at the largest number, and TLC counts past it
]

const { pick, chance } = dice(7)
const grow = deep => {
  if (!deep || chance(0.2)) return pick([['x = 0', true], ['x = 1', false], ['1 = 1', true], ['1 = 2', false], ['TRUE', true], ['FALSE', false]])
  const [a, p] = grow(deep - 1)
  if (chance(0.5)) return pick([[`[](${a})`, p], [`<>(${a})`, p], [`~(${a})`, !p]])
  const [b, q] = grow(deep - 1)
  return pick([[`((${a}) /\\ (${b}))`, p && q], [`((${a}) \\/ (${b}))`, p || q], [`((${a}) => (${b}))`, !p || q], [`((${a}) ~> (${b}))`, !p || q], [`((${a}) <=> (${b}))`, p === q]])
}
const wrong = []
const hold = ([text, truth]) => {
  const { verdict, message } = check(spec(text), 'G', settings)
  if (verdict !== (truth ? 'holds' : 'breaks')) wrong.push(`${text}  truth ${truth}, page ${verdict} ${message ?? ''}`)
}
SLIPS.forEach(hold)
for (let i = 0; i < 3000; i++) hold(grow(4))
console.log(`${3000 + SLIPS.length} promises about one still run: the page is wrong on ${wrong.length}`)
wrong.slice(0, 10).forEach(w => console.log('  ' + w))

warm()
await pool(SLIPS, 4, async ([text, truth]) => {
  const t = await tlc(spec(text), 'G', settings)
  console.log(`  TLC says ${t.verdict === 'holds' ? 'holds' : t.verdict === 'breaks' ? 'breaks' : 'it can’t tell'}, and the truth is ${truth ? 'holds' : 'breaks'}: ${text}`)
})
process.exitCode = wrong.length ? 1 : 0
