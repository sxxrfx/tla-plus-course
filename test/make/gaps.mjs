// Grows small random specs full of functions that have no value in some place, sets without an end, and constants given
// by the settings. TLC works a value out only where it is asked for, so such a spec may hold, break or make no sense.
import { grow as other } from './deep.mjs'
import { dice } from './small.mjs'

export function growGaps(seed) {
  const { pick, upto, chance } = dice(seed)
  let fresh = 0
  const letter = () => `i${++fresh}`, one = (...ways) => pick(ways)()
  const vars = [['n', 'num'], ['f', 'fun'], ...chance(0.4) ? [['s', 'set']] : []], names = vars.map(v => v[0])
  const lines = ['EXTENDS Integers, Sequences, FiniteSets, TLC'], settings = []
  const sized = chance(0.4), fewer = chance(0.25)
  if (sized) { lines.push('CONSTANT N', `Size == ${pick(['2', '1 + 1', 'Cardinality({5, 6})', '[k \\in 0..2 |-> 2 \\div k][1]'])}`); settings.push('CONSTANT N <- Size') }
  if (fewer) { lines.push('Few == 0..3'); settings.push('CONSTANT Nat <- Few') }

  // a number that may have no value, with "at" the names of numbers it may use
  const num = (at, deep) => deep <= 0 ? pick([...at, String(upto(3))]) : one(
    () => pick([...at, ...sized ? ['N'] : [], String(upto(3))]), () => `(${num(at, deep - 1)} + ${upto(3)})`,
    () => `(${1 + upto(4)} \\div ${chance(0.5) ? 1 + upto(2) : num(at, deep - 1)})`, () => `(${num(at, deep - 1)} % ${chance(0.6) ? 1 + upto(3) : num(at, deep - 1)})`, () => `${fun(at, deep - 1)}[${num(at, 0)}]`, () => `${fun(at, deep - 1)}[${num(at, 0)}]`,
    () => { const c = letter(); return `(CHOOSE ${c} \\in ${set(at, 0)} : ${c} ${pick(['>', '<', '='])} ${num(at, deep - 1)})` },
    () => `(IF ${yes(at, deep - 1)} THEN ${num(at, deep - 1)} ELSE ${num(at, deep - 1)})`, () => `Pick(${fun(at, deep - 1)})`, () => `Table[${num(at, 0)}]`,
    () => { const g = letter(); return `(LET ${g} == ${fun(at, deep - 1)} IN ${pick([`${g}[${upto(3)}]`, `${g}[0] + ${g}[1]`, `Cardinality(DOMAIN ${g})`])})` },
    () => `<<${num(at, deep - 1)}, ${num(at, deep - 1)}>>[${1 + upto(2)}]`, () => `[a |-> ${num(at, deep - 1)}, b |-> ${num(at, deep - 1)}].${pick(['a', 'b'])}`,
    () => `Cardinality(${set(at, deep - 1)})`)
  const fun = (at, deep) => {
    if (deep <= 0) return pick(['f', 'f', '[k \\in 0..2 |-> k]', '[k \\in 0..2 |-> 2 \\div k]', '(0 :> 1 @@ 2 :> 0)'])
    const k = letter()
    return one(
      () => `[${k} \\in 0..2 |-> ${num([...at, k, k], deep - 1)}]`, () => `[${k} \\in 0..2 |-> ${num([...at, k, k], deep - 1)}]`, () => `[${k} \\in ${set(at, 0)} |-> ${num([k], deep - 1)}]`,
      () => `[${fun(at, deep - 1)} EXCEPT ![${num(at, 0)}] = ${pick([num(at, deep - 1), '@ + 1', '1'])}]`, () => `(${fun(at, deep - 1)} @@ ${fun(at, deep - 1)})`,
      () => `[a |-> ${fun(at, deep - 1)}, b |-> 1].a`, () => `(CHOOSE ${k} \\in {${fun(at, deep - 1)}} : TRUE)`, () => `(IF ${yes(at, deep - 1)} THEN ${fun(at, deep - 1)} ELSE f)`)
  }
  const set = (at, deep) => {
    if (deep <= 0) return pick(['0..2', '{1, 2}', '{0}', '{}', ...names.includes('s') ? ['s'] : []])
    const k = letter()
    return one(() => `{${num(at, deep - 1)}, ${num(at, deep - 1)}}`, () => `{${k} \\in 0..2 : ${yes([...at, k], deep - 1)}}`, () => `{${num([...at, k], deep - 1)} : ${k} \\in 0..2}`,
      () => `(DOMAIN ${fun(at, deep - 1)})`, () => `((${set(at, deep - 1)}) ${pick(['\\cup', '\\cap', '\\'])} (${set(at, deep - 1)}))`, () => `{${k}[1] : ${k} \\in {${fun(at, deep - 1)}, f}}`)
  }
  // sets that may have no end: only ever asked whether something is in them
  const wide = deep => deep <= 0 ? pick(['Nat', 'Int', 'Nat', '0..2']) : one(() => `{k \\in ${wide(deep - 1)} : k ${pick(['>', '<', '#'])} ${upto(3)}}`, () => `(${wide(deep - 1)} \\ {${upto(3)}})`, () => `(${wide(deep - 1)} \\cup {-1})`, () => `(0..4 \\cap ${wide(deep - 1)})`, () => wide(0))
  const yes = (at, deep) => {
    if (deep <= 0) return pick([`${num(at, 0)} ${pick(['=', '#', '<'])} ${num(at, 0)}`, 'TRUE'])
    const k = letter()
    return '(' + one(
      () => `${num(at, deep - 1)} ${pick(['=', '#', '<', '>='])} ${num(at, deep - 1)}`, () => `${num(at, deep - 1)} ${pick(['=', '#', '<', '>='])} ${upto(3)}`,
      () => `${yes(at, deep - 1)} ${pick(['/\\', '\\/', '=>', '<=>'])} ${yes(at, deep - 1)}`, () => `~${yes(at, deep - 1)}`,
      () => `${fun(at, deep - 1)} ${pick(['=', '#'])} ${fun(at, deep - 1)}`, () => `${fun(at, deep - 1)} \\in {${fun(at, deep - 1)}, ${fun(at, deep - 1)}}`,
      () => `${pick(['\\A', '\\E'])} ${k} \\in ${set(at, deep - 1)} : ${yes([...at, k, k], deep - 1)}`, () => `${pick(['\\A', '\\E'])} ${k} \\in {${fun(at, deep - 1)}, f} : ${k}[${upto(3)}] ${pick(['=', '<'])} ${upto(3)}`,
      () => `DOMAIN ${fun(at, deep - 1)} = ${set(at, 0)}`, () => `Cardinality({${fun(at, deep - 1)}, ${fun(at, deep - 1)}}) = ${1 + upto(2)}`,
      () => `${num(at, deep - 1)} \\in ${wide(deep - 1)}`, () => `<<${num(at, deep - 1)}, 1>> \\in Seq(${wide(0)})`, () => `${fun(at, deep - 1)} \\in [${pick(['0..2', set(at, 0)])} -> ${wide(deep - 1)}]`,
      () => `${set(at, deep - 1)} \\subseteq ${wide(deep - 1)}`, () => `${set(at, deep - 1)} \\in SUBSET ${wide(0)}`, () => `[a |-> ${num(at, deep - 1)}] \\in [a : ${wide(deep - 1)}]`,
      () => `<<${num(at, deep - 1)}, ${upto(3)}>> \\in ${wide(0)} \\X ${wide(0)}`, () => `${set(at, deep - 1)} = ${set(at, deep - 1)}`) + ')'
  }

  lines.push(`VARIABLES ${names.join(', ')}`, `vars == <<${names.join(', ')}>>`, `Pick(g) == ${pick(['g[1]', 'g[0]', 'IF 1 \\in DOMAIN g THEN g[1] ELSE 0', 'g[2] + n'])}`)
  lines.push(`Table[k \\in 0..2] == ${pick(['IF k = 0 THEN 1 ELSE k + Table[k - 1]', 'IF k = 2 THEN 0 ELSE 2 \\div k', 'k', 'IF k = 1 THEN 1 ELSE Table[1]'])}`)
  const small = e => `(${e}) % 3`, home = names.includes('s')
  const first = { num: () => pick(['n = 0', 'n \\in 0..1', `n = ${small(num([], 2).replace(/\b[nfs]\b/g, '1'))}`]), fun: () => pick(['f = [k \\in 0..2 |-> 0]', 'f = [k \\in 0..2 |-> k]', 'f = [k \\in 1..2 |-> 2 \\div k]', 'f \\in [0..1 -> 0..1]', `f = [k \\in 0..2 |-> ${pick(['2 \\div (k + n)', '2 \\div n', 'CHOOSE c \\in 0..1 : c < k'])}]`]), set: () => pick(['s = {}', 's = {1}', 's \\in SUBSET {0, 1}']) }
  const next = { num: at => `n' = ${chance(0.4) ? '(n + 1) % 3' : small(num(at, 2))}`, fun: at => `f' = ${pick([() => `[f EXCEPT ![${num(at, 0)}] = ${small(num(at, 1))}]`, () => `[j \\in 0..2 |-> ${small(num([...at, 'j'], 2))}]`, () => `[j \\in DOMAIN f |-> ${pick(['f[j]', '(f[j] + 1) % 3', small(num([...at, 'j'], 1))])}]`])()}`, set: at => `s' = ${set(at, 2)} \\cap 0..2` }
  lines.push(`Init == ${vars.map(([, k]) => `/\\ ${first[k]()}`).join(' ')}`)
  const at = ['n'], acts = Array.from({ length: 1 + upto(3) }, (_, i) => {
    lines.push(`A${i} == ${[...chance(0.6) ? [yes(at, 1 + upto(2))] : [], ...vars.map(([v, k]) => chance(0.35) ? `UNCHANGED ${v}` : next[k](at))].map(x => `/\\ ${x}`).join(' ')}`)
    return `A${i}`
  })
  lines.push(`Next == ${acts.join(' \\/ ')}`, `Spec == Init /\\ [][Next]_vars${chance(0.4) ? ` /\\ WF_vars(${pick(acts)})` : ''}`)
  settings.push('SPECIFICATION Spec')
  for (let i = 0, many = 1 + upto(2); i < many; i++) { lines.push(`Inv${i} == ${yes(at, 2 + upto(2))}${chance(0.4) ? ` \\/ ${yes(at, 2)}` : ''}`); settings.push(`INVARIANT Inv${i}`) }
  if (chance(0.25)) { lines.push(`Run == ${pick([() => `[]<>(n = ${upto(3)})`, () => `<>(${yes(at, 2)} = (n = n))`, () => `[][${yes(at, 2)}]_vars`, () => `(n = ${upto(3)}) ~> (n = ${upto(3)})`])()}`); settings.push('PROPERTY Run') }
  if (chance(0.6)) settings.push('CHECK_DEADLOCK FALSE')
  return { files: { G: `---- MODULE G ----\n${lines.join('\n')}\n====\n` }, root: 'G', settings: settings.join('\n') + '\n' }
}

/** Below a million: every kind of expression. From a million on: machines (deep.mjs). From two million on: the ones here. */
export const grow = seed => (seed < 2e6 ? other : growGaps)(seed)
