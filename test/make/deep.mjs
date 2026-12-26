// Grows small random machines that go somewhere: a few variables, guarded actions, and promises that take several steps to break.
// test/make/small.mjs tries out what can be written; this tries out the search, the loops and fairness.
import { dice, growSpec } from './small.mjs'

const NAMES = ['x', 'y', 'z']
const kinds = ({ pick, upto, chance }) => ({
  num() {
    const top = 2 + upto(3)
    return {
      all: `0..${top}`, first: v => pick([`${v} = 0`, `${v} = 0`, `${v} \\in 0..1`]),
      is: v => pick([`${v} = ${upto(top + 1)}`, `${v} = ${upto(top + 1)}`, `${v} > ${upto(top)}`, `${v} < ${1 + upto(top)}`, `${v} # ${upto(top + 1)}`, `${v} % 2 = ${upto(2)}`]),
      moves: v => pick([[`${v} < ${top}`, `${v} + 1`], [`${v} < ${top}`, `${v} + 1`], [`${v} > 0`, `${v} - 1`], [null, `(${v} + 1) % ${top + 1}`], [null, `(${v} + 2) % ${top + 1}`], [null, String(upto(top + 1))], [null, `IF ${v} = ${top} THEN 0 ELSE ${v} + 1`]]),
      grows: v => `${v}' ${pick(['>=', '<=', '>'])} ${v}`,
    }
  },
  word() {
    const words = ['"off"', '"on"', '"done"'].slice(0, 2 + upto(2))
    return {
      all: `{${words.join(', ')}}`, first: v => pick([`${v} = "off"`, `${v} = "off"`, `${v} \\in {"off", "on"}`]),
      is: v => pick([`${v} = ${pick(words)}`, `${v} = ${pick(words)}`, `${v} # ${pick(words)}`, `${v} \\in {${pick(words)}, ${pick(words)}}`]),
      moves: v => pick([[`${v} = ${pick(words)}`, pick(words)], [`${v} = "off"`, '"on"'], [`${v} = "on"`, words.at(-1)], [null, pick(words)], [null, `CHOOSE w \\in {${words.join(', ')}} : w # ${v}`]]),
      grows: v => `(${v} = ${pick(words)}) => (${v}' # ${pick(words)})`,
    }
  },
  set() {
    return {
      all: 'SUBSET (1..3)', first: v => `${v} = {}`,
      is: v => pick([`${1 + upto(3)} \\in ${v}`, `${1 + upto(3)} \\notin ${v}`, `Cardinality(${v}) = ${upto(4)}`, `${v} = {}`, `${v} \\subseteq 1..${1 + upto(2)}`, `\\A i, j \\in ${v} : i = j`]),
      moves: v => pick([[null, `${v} \\cup {${1 + upto(3)}}`], [null, `${v} \\cup {${1 + upto(3)}}`], [`${v} # {}`, `${v} \\ {${1 + upto(3)}}`], [`${v} # {}`, `${v} \\ {CHOOSE i \\in ${v} : \\A j \\in ${v} : i <= j}`], [null, `{i \\in 1..3 : i \\notin ${v}}`], [null, '{}']]),
      grows: v => pick([`${v} \\subseteq ${v}'`, `Cardinality(${v}') <= Cardinality(${v}) + 1`]),
    }
  },
  row() {
    return {
      all: 'UNION {[1..n -> 1..2] : n \\in 0..3}', first: v => `${v} = <<>>`,
      is: v => pick([`Len(${v}) = ${upto(4)}`, `Len(${v}) < ${1 + upto(3)}`, `${v} = <<${1 + upto(2)}, ${1 + upto(2)}>>`, `${v} # <<>> /\\ Head(${v}) = ${1 + upto(2)}`, `\\E i \\in 1..Len(${v}) : ${v}[i] = ${1 + upto(2)}`]),
      moves: v => pick([[`Len(${v}) < 3`, `Append(${v}, ${1 + upto(2)})`], [`Len(${v}) < 3`, `Append(${v}, ${1 + upto(2)})`], [`${v} # <<>>`, `Tail(${v})`], [`Len(${v}) = 3`, `SubSeq(${v}, 2, 3)`], [`Len(${v}) < 2`, `${v} \\o ${v}`]]),
      grows: v => `Len(${v}') >= Len(${v})`,
    }
  },
  book() {
    const who = () => pick(['"a"', '"b"'])
    return {
      all: '[{"a", "b"} -> 0..2]', first: v => `${v} = [p \\in {"a", "b"} |-> 0]`,
      is: v => pick([`${v}[${who()}] = ${upto(3)}`, `${v}[${who()}] = ${upto(3)}`, `${v}["a"] ${pick(['=', '#', '<', '>='])} ${v}["b"]`, `\\A p \\in {"a", "b"} : ${v}[p] > ${upto(2)}`]),
      moves: v => { const p = who(); return pick([[`${v}[${p}] < 2`, `[${v} EXCEPT ![${p}] = @ + 1]`], [`${v}[${p}] < 2`, `[${v} EXCEPT ![${p}] = @ + 1]`], [null, `[${v} EXCEPT ![${p}] = 0]`], [null, `[${v} EXCEPT !["a"] = ${v}["b"], !["b"] = ${v}["a"]]`], [`${v}["a"] = ${v}["b"]`, `[p \\in {"a", "b"} |-> 2 - ${v}[p]]`]]) },
      grows: v => `${v}'[${who()}] >= ${v}[${who()}]`,
    }
  },
})

export function growDeep(seed) {
  const d = dice(seed), { pick, upto, chance } = d, make = kinds(d), names = NAMES.slice(0, chance(0.3) ? 2 : 3)
  const vars = names.map(v => ({ v, ...make[pick(['num', 'num', 'word', 'word', 'set', 'row', 'book'])]() }))
  const is = (x = pick(vars)) => `(${x.is(x.v)})`, P = () => chance(0.3) ? `(${is()} ${pick(['/\\', '\\/'])} ${is()})` : is()
  const lines = ['EXTENDS Integers, Sequences, FiniteSets', `VARIABLES ${names.join(', ')}`, `vars == <<${names.join(', ')}>>`, `Init == ${vars.map(x => `/\\ ${x.first(x.v)}`).join(' ')}`]
  // the first actions move each variable in turn, so that no machine stands still
  const acts = Array.from({ length: vars.length + 1 + upto(3) }, (_, i) => {
    const moved = i < vars.length ? [vars[i]] : vars.filter(() => chance(0.5)), parts = chance(i < vars.length ? 0.25 : 0.6) ? [is()] : []
    if (!moved.length) moved.push(pick(vars))
    const after = moved.map(x => { const [when, to] = x.moves(x.v); if (when) parts.push(when); return `${x.v}' = ${to}` })
    const still = names.filter(n => !moved.some(x => x.v === n))
    if (still.length) after.push(`UNCHANGED <<${still.join(', ')}>>`)
    lines.push(`A${i} == ${[...parts, ...after].map(t => `/\\ (${t})`).join(' ')}`)
    return `A${i}`
  })
  lines.push(`Next == ${acts.join(' \\/ ')}`)
  const fair = [...acts.filter(() => chance(0.4)).map(a => `${pick(['WF', 'WF', 'SF'])}_vars(${a})`), ...chance(0.35) ? ['WF_vars(Next)'] : []]
  lines.push(`Spec == Init /\\ [][Next]_vars${fair.map(f => ` /\\ ${f}`).join('')}`)
  const settings = ['SPECIFICATION Spec'], ask = (kind, name, text) => { lines.push(`${name} == ${text}`); settings.push(`${kind} ${name}`) }
  if (chance(0.3)) ask('INVARIANT', 'Kinds', vars.map(x => `${x.v} \\in ${x.all}`).map(t => `/\\ ${t}`).join(' '))
  // one part for each variable, so it is seldom broken at the start
  if (chance(0.6)) ask('INVARIANT', 'Never', `~(${vars.map(x => is(x)).join(' /\\ ')}${chance(0.3) ? ` /\\ ${is()}` : ''})`)
  if (chance(0.25)) { const x = pick(vars); ask('PROPERTY', 'Each', `[][${x.grows(x.v)}]_${chance(0.5) ? x.v : 'vars'}`) }
  const act = () => pick(acts)
  if (chance(0.6)) ask('PROPERTY', 'Run', pick([
    () => `<>${P()}`, () => `<>${P()}`, () => `[]<>${P()}`, () => `[]<>${P()}`, () => `<>[]${P()}`, () => `${P()} ~> ${P()}`, () => `${P()} ~> ${P()}`, () => `${P()} ~> ${P()}`,
    () => `([]<>${P()}) => ([]<>${P()})`, () => `(<>[]${P()}) => (<>${P()})`, () => `[](${P()} => <>${P()})`, () => `[](${P()} => []${P()})`, () => `<>(${P()} /\\ <>${P()})`,
    () => `${pick(['WF', 'SF'])}_vars(${act()})`, () => `[]<><<${act()}>>_vars`, () => `<>[][${act()}]_vars`, () => `[]<>${P()} \\/ <>[]${P()}`,
  ])())
  if (chance(0.15)) ask('CONSTRAINT', 'Small', `${is()} \\/ ${is()}`)
  if (chance(0.7)) settings.push('CHECK_DEADLOCK FALSE')
  return { files: { G: `---- MODULE G ----\n${lines.join('\n')}\n====\n` }, root: 'G', settings: settings.join('\n') + '\n' }
}

/** Numbers from a million on grow machines, and the ones below grow every kind of expression. */
export const grow = seed => (seed < 1e6 ? growSpec : growDeep)(seed)
