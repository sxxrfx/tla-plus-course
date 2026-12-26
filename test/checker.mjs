// The checker: it says what TLC said, about every spec TLC was ever asked about, and each failing run it shows is a real one.
import { check, explore, firstStates, nextStates, prepare } from '../checker/run.js'
import { load } from '../checker/mean.js'
import { INFIX, PREFIX, readExpression, Unreadable } from '../checker/read.js'
import * as V from '../checker/value.js'
import { judge, tell } from './judge.mjs'
import { CASES } from './make/cases.mjs'
import { dice, Wide, WIDE } from './make/small.mjs'
import { hash, kept, lessons, LONG, parse, question, SPECS } from './specs.mjs'
import { filesOf } from '../page/text.js'

const fail = t => { throw new Error(t) }
const unknown = 'TLC was never asked about this. Run node test/ask.mjs.'

/* What must be so in every answer, whatever TLC says */
function sound(r, { files, root, settings }) {
  // the chart: every state is counted once, and no step from the start is left out
  if (r.levels && (r.levels.length !== r.depth || r.levels.some(n => !n) || r.levels.reduce((a, b) => a + b, 0) !== r.states)) fail(`${r.states} states, ${r.depth} deep, but by steps ${r.levels}`)
  if (!r.trace.length) return
  // the run: it begins where the spec begins, every step is one the spec allows, and it goes wrong at its end and not before
  const model = prepare(files, root, settings), key = s => s.includes(undefined) ? null : s.map(v => V.show(v)).join('\n'), keys = r.trace.map(x => key(x.state)), last = keys.length - 1
  // some other step may have no sense, and then it can't be asked whether this one was possible
  const some = f => { try { return f() } catch (x) { if (x instanceof V.Broken) return true; throw x } }
  const can = (i, k) => some(() => i < 0 ? firstStates(model).some(s => key(s) === k) : k === keys[i] || nextStates(model, r.trace[i].state).some(x => key(x.state) === k))
  const whole = r.verdict === 'breaks'   // a line without a value may stand in the way of asking again
  for (const [i, k] of keys.entries()) if (whole && k && !can(i - 1, k)) fail(`the run it shows takes a step to state ${i + 1} that the spec doesn’t allow`)
  if (r.kind === 'run' && !(r.loop <= last && can(last, keys[r.loop]))) fail(`the run it shows doesn’t go round: from its end there is no step back to state ${r.loop + 1}`)
  const p = r.kind === 'invariant' && model.invariants.find(p => p.name === r.name)
  if (p) for (const [i, x] of r.trace.entries()) if (p.code.ev(p.e, x.state, null) === (i === last)) fail(`${r.name} is ${i !== last} in state ${i + 1} of the run it shows`)
  if (r.kind === 'stuck' && nextStates(model, r.trace[last].state).length) fail('the run it shows isn’t stuck at its end')
}

const against = kind => ({ id, get, most, endless }) => [`${kind} ${id}`, () => {
  const q = get(), r = check(q.files, q.root, q.settings, { most }), answer = kept().get(question(q))
  if (endless && r.verdict === 'unfinished') return
  if (!answer) fail(unknown)
  const theirs = parse(answer), sort = judge(r, theirs)
  if (sort !== 'same' && sort !== theirs.sort) fail(`${sort === 'DIFFERENT' ? 'not what TLC says' : `${sort}, and before they could be compared`}\n${tell(r, theirs)}`)
  sound(r, q)
}]

/* What the answer to a small spec says, word for word where it matters */
const spoken = ([id, verdict, kind, states, long, settings, , says], i) => [`words ${id}`, () => {
  const { files } = SPECS.case()[i].get(), r = check(files, 'G', settings), got = [r.verdict, r.kind ?? null, r.states, r.trace.length], want = [verdict, kind, states, long]
  if (String(got) !== String(want)) fail(`expected ${want}, got ${got} ${r.message ?? ''}`)
  const said = `${r.module ?? 'G'} line ${r.at?.[0]}: ${r.message}`
  if (says && !says.test(said)) fail(`it said “${said}”`)
}]

/* Many states. Two counters that go their own ways have as many states as the two together, and each step from the start reaches one more until the middle. */
const many = ['many states', () => {
  const n = 560, r = check({ G: `---- MODULE G ----\nEXTENDS Integers\nVARIABLES x, y\nInit == x = 0 /\\ y = 0\nNext == (x < ${n - 1} /\\ x' = x + 1 /\\ y' = y) \\/ (y < ${n - 1} /\\ y' = y + 1 /\\ x' = x)\nFar == x + y < ${2 * n - 2}\n====\n` }, 'G', 'INIT Init\nNEXT Next\nINVARIANT Far\n')
  if (r.verdict !== 'breaks' || r.states !== n * n || r.trace.length !== 2 * n - 1 || r.levels.some((m, i) => m !== n - Math.abs(n - 1 - i))) fail(`${r.verdict} ${r.states} states, ${r.trace.length} long`)
}]

/* Two signs side by side without brackets: the reader groups them as the real parser does. A row is everything that begins with one sign. */
const NAMES = { '#': '/=', '\\cup': '\\union', '\\cap': '\\intersect', '~': '\\lnot', '/\\': '\\land', '\\/': '\\lor', '<=': '\\leq', '>=': '\\geq', '<=>': '\\equiv', '(+)': '\\oplus', '(-)': '\\ominus', '(.)': '\\odot', '(\\X)': '\\otimes', '(/)': '\\oslash' }
const infix = Object.keys(INFIX).filter(op => !['-+->', '\\cdot', '::='].includes(op)), prefix = Object.keys(PREFIX)
export const ROWS = {
  ...Object.fromEntries(infix.map(x => [x, [...infix.map(y => `a ${x} b ${y} c`), ...prefix.flatMap(p => [`${p} a ${x} b`, `a ${x} ${p} b`, ...infix.map(y => `a ${x} ${p} b ${y} c`)])]])),
  ...Object.fromEntries(prefix.map(x => [`${x} alone`, [...prefix.map(y => `${x} ${y} a`), `${x} a'`, `${x} f[a]`, `${x} f.g'`]])),
  places: ["f[a]'", "f'[a]", "f.g[a]'", 'f[a].g', "a + b'", "a ^ b'", "f'.g"],
}
const bare = op => NAMES[op] ?? op
const tree = n => ({
  name: () => n.path[0].name, infix: () => `${bare(n.op)}(${tree(n.a)},${tree(n.b)})`, prefix: () => `${n.op === '-' ? '-.' : bare(n.op)}(${tree(n.a)})`, prime: () => `'(${tree(n.a)})`,
  product: () => `$CartesianProd(${n.parts.map(tree)})`, apply: () => `$FcnApply(${tree(n.f)},${n.args.map(tree)})`, field: () => `$RcdSelect(${tree(n.f)},${n.name})`,
})[n.t]?.() ?? `?${n.t}`
export const grouped = line => { try { return tree(readExpression(line)) } catch (x) { if (x instanceof Unreadable) return x.unsupported ? 'REFUSED' : 'REJECT'; throw x } }
const signs = ([name, lines]) => [`signs ${name}`, () => {
  const answer = kept().get(hash(lines)) ?? fail(unknown)
  if (answer !== hash(lines.map(grouped))) fail('the reader groups some of these in another way than TLA+’s own parser. node test/ask.mjs says which.')
}]

/* Random expressions. TLC has confirmed each value the page works out. */
const HEAD = 'EXTENDS Integers, Sequences, FiniteSets, TLC\nRECURSIVE Sum(_)\nSum(S) == IF S = {} THEN 0 ELSE LET e == CHOOSE e \\in S : TRUE IN e + Sum(S \\ {e})\nFirst(S) == CHOOSE e \\in S : TRUE\n'
export const sums = body => ({ files: { G: `---- MODULE G ----\n${HEAD}${body}\n====\n` }, root: 'G', settings: '' })
export function valuesOf(seed) {
  const d = dice(seed + 5e6), found = []
  for (let n = 0; found.length < 40 && n < 1000; n++) {
    const w = new Wide(d, { loose: d.chance(0.4) ? 0.5 : 0, wrong: d.chance(0.1) ? 0.05 : 0, words: ['"a"', '"b"', '"cat"', '"Cat"'], helpers: [{ name: 'Sum', gives: 'num', takes: ['set'] }, { name: 'First', gives: 'num', takes: ['set'] }] }), text = w.make(d.pick(WIDE), [], 1 + d.upto(3))
    try { const { scope } = load(sums(`D == ${text}`).files, 'G', ''), value = scope.names.get('D').code.ev(null, null, null); V.key(value); found.push([text, V.show(value)]) } catch (x) { if (![Unreadable, V.Broken, V.TooBig, RangeError].some(k => x instanceof k)) throw x }
  }
  return found
}
const values = seed => [`values ${seed}`, () => { if (!kept().has(hash(valuesOf(seed)))) fail(`TLC never confirmed these values, so one of them has changed. Run node test/ask.mjs.`) }]
export const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1)

/* What a lesson shows as the translation of a PlusCal program is what the real translator writes. Where the reader has to write a part of it, our answer stands there. */
export const plain = s => s.replace(/\\\*.*$/gm, '').replace(/\s+/g, ' ')
export const programs = () => lessons().flatMap(l => Object.values(l.specs).filter(s => s.text.includes('--algorithm')).map(s => { const hole = l.blocks.find(b => b.k === 'ex' && !b.pick && b.cases.some(c => c.spec === s.name)), [files, root] = filesOf(l, s.name, hole?.answer); return { id: `lesson ${l.id} ${s.name}`, root, text: files[root], untranslated: files[root].replace(/^\\\* BEGIN TRANSLATION[\s\S]*?^\\\* END TRANSLATION.*$/m, '') } }))
const translated = p => [`translation ${p.id}`, () => { if ((kept().get(hash(p.untranslated)) ?? fail(unknown)) !== hash(plain(p.text))) fail('this isn’t what the PlusCal translator writes') }]

/* Promises about whole runs, where the truth needs no tool: the spec has one run, and in it x stays 0 for ever. So each plain part has the same
   value at every moment, [] and <> change nothing, and P ~> Q is the same as P => Q. TLC 1.7.4 is wrong about the first nine, because a part of them names no variable. */
export const still = p => ({ files: { G: `---- MODULE G ----\nEXTENDS Integers\nVARIABLE x\nInit == x = 0\nNext == x' = x\nRun == ${p}\n====\n` }, root: 'G', settings: 'INIT Init\nNEXT Next\nPROPERTY Run\n' })
export const SLIPS = ['<>(TRUE)', '<>(1 = 1)', '(1 = 2) ~> (x = 1)', '[](1 = 1 \\/ <>[](x = 1))', '[](x = 0 => <>(1 = 1))', '[](1 = 2 => <>(x = 1))', '[](1 = 2 => [](x = 1))', '(1 = 1) \\/ <>(x = 1)',
  '[](\\A i \\in 2147483646..2147483647 : i > x)']   // the range ends at the largest number, and TLC counts past it
function promise({ pick, chance }, deep) {
  if (!deep || chance(0.2)) return pick([['x = 0', true], ['x = 1', false], ['1 = 1', true], ['1 = 2', false], ['TRUE', true], ['FALSE', false]])
  const d = { pick, chance }, [a, p] = promise(d, deep - 1)
  if (chance(0.5)) return pick([[`[](${a})`, p], [`<>(${a})`, p], [`~(${a})`, !p]])
  const [b, q] = promise(d, deep - 1)
  return pick([[`((${a}) /\\ (${b}))`, p && q], [`((${a}) \\/ (${b}))`, p || q], [`((${a}) => (${b}))`, !p || q], [`((${a}) ~> (${b}))`, !p || q], [`((${a}) <=> (${b}))`, p === q]])
}
const truth = (text, so) => { const { files, root, settings } = still(text), r = check(files, root, settings); if (r.verdict !== (so ? 'holds' : 'breaks')) fail(`${text} is ${so}, and the page says ${r.verdict} ${r.message ?? ''}`) }

/* A search can be left and goes on where it was, so the page stays alive. */
const slices = ['a search in slices', () => {
  const { files, root, settings } = SPECS.course().find(s => s.id === 'Scale3').get(), work = explore(prepare(files, root, settings), { every: 10 }), seen = []
  for (;;) { const s = work.next(); if (s.done) { const r = check(files, root, settings); if (s.value.states !== r.states || seen.length < 10 || seen.some((n, i) => n < seen[i - 1])) fail(`${seen.length} slices, ${s.value.states} states`); return } seen.push(s.value.states) }
}]

export const long = () => LONG.map(id => SPECS.course().find(s => s.id === id)).map(against('course'))
export default () => [
  ...CASES.map(spoken), ...Object.entries(SPECS).flatMap(([kind, all]) => all().filter(s => !s.long).map(against(kind))), many, slices,
  ...Object.entries(ROWS).map(signs), ...SEEDS.map(values), ...programs().map(translated),
  ...SLIPS.map(p => [`still ${p}`, () => truth(p, true)]), ...Array.from({ length: 30 }, (_, i) => [`still ${i + 1}`, () => { const d = dice(i + 7); for (let n = 0; n < 100; n++) truth(...promise(d, 4)) }]),
]
