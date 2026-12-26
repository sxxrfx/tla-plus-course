// Grows small random specs. The same number always grows the same spec.
export const dice = seed => {
  let a = seed * 2654435761 >>> 0
  const next = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const upto = n => Math.floor(next() * n)
  return { chance: p => next() < p, upto, pick: xs => xs[upto(xs.length)] }
}

const KINDS = ['num', 'num', 'bool', 'name', 'set', 'fn', 'seq', 'rec']

// writes expressions of a wanted kind. names: what can be used here, as [kind, text]
export class Writer {
  constructor(d, { loose = 0, wrong = 0, words = ['"a"', '"b"'], helpers = [] } = {}) { Object.assign(this, { d, loose, wrong, words, helpers, fresh: 0 }) }
  wrap(s) { return this.d.chance(this.loose) ? s : `(${s})` }
  letter() { return 'ijkmnpq'[this.fresh % 7] + (this.fresh++ >= 7 ? this.fresh : '') }
  known(names, kind) { return names.filter(n => n[0] === kind).map(n => n[1]) }

  make(kind, names, deep) {
    if (this.wrong && this.d.chance(this.wrong)) kind = this.d.pick(KINDS)
    const known = this.known(names, kind)
    if (known.length && this.d.chance(deep > 0 ? 0.3 : 0.75)) return this.d.pick(known)
    const same = (n = deep - 1) => this.make(kind, names, n)
    if (deep > 0 && this.d.chance(0.12)) return this.wrap(`IF ${this.make('bool', names, deep - 1)} THEN ${same()} ELSE ${same()}`)
    if (deep > 0 && this.d.chance(0.05)) { const v = this.letter(), k = this.d.pick(KINDS); return this.wrap(`LET ${v} == ${this.make(k, names, deep - 1)} IN ${this.make(kind, [...names, [k, v], [k, v]], deep - 1)}`) }
    if (deep > 0 && this.d.chance(0.04)) return this.wrap(`CASE ${this.make('bool', names, deep - 1)} -> ${same()} [] ${this.make('bool', names, deep - 1)} -> ${same()} [] OTHER -> ${same()}`)
    return this[kind](names, deep)
  }
  name(names, deep) { return deep > 0 && this.known(names, 'name').length && this.d.chance(0.5) ? this.d.pick(this.known(names, 'name')) : this.d.pick(this.words) }
  small(names, deep) { return `${this.wrap(this.make('num', names, deep))} % 3` }
  of(names, deep, kind = 'set') { const v = this.letter(); return [v, this.make(kind, names, deep - 1), [...names, ['num', v], ['num', v]]] }

  num(names, deep) {
    const d = this.d, n = () => this.make('num', names, deep - 1)
    if (deep <= 0) return String(d.upto(4))
    switch (d.upto(14)) {
      case 0: case 1: return this.wrap(`${n()} + ${n()}`)
      case 2: return this.wrap(`${n()} - ${n()}`)
      case 3: return this.wrap(`${n()} * ${n()}`)
      case 4: return this.wrap(`${n()} % ${d.pick([2, 3])}`)
      case 5: return this.wrap(`${n()} \\div ${d.pick([2, 3])}`)
      case 6: return `Cardinality(${this.make('set', names, deep - 1)})`
      case 7: return `Len(${this.make('seq', names, deep - 1)})`
      case 8: return `${this.make('fn', names, deep - 1)}[${d.chance(0.8) ? d.pick([1, 2]) : n()}]`
      case 9: return `${this.make('rec', names, deep - 1)}.n`
      case 10: { const [v, set, more] = this.of(names, deep); return this.wrap(`CHOOSE ${v} \\in ${set} \\cup {0} : ${this.make('bool', more, deep - 1)} \\/ ${v} = 0`) }
      case 11: { const [v, set, more] = this.of(names, deep); return this.wrap(`CHOOSE ${v} \\in ${set} : ${this.make('bool', more, deep - 1)}`) }
      case 12: { const h = this.helpers.filter(h => h.gives === 'num'); return h.length ? this.call(d.pick(h), names, deep) : this.wrap(`-${n()}`) }
      default: return d.chance(0.3) ? this.wrap(`${d.pick([1, 2, 3])}^${d.upto(3)}`) : String(d.upto(4))
    }
  }
  call(h, names, deep) { return h.takes.length ? `${h.name}(${h.takes.map(k => this.make(k, names, deep - 1)).join(', ')})` : h.name }
  bool(names, deep) {
    const d = this.d, b = () => this.make('bool', names, deep - 1), n = () => this.make('num', names, deep - 1), s = () => this.make('set', names, deep - 1)
    if (deep <= 0) { const xs = this.known(names, 'num'); return xs.length ? this.wrap(`${d.pick(xs)} ${d.pick(['=', '#', '<', '>', '<=', '>='])} ${d.upto(4)}`) : d.pick(['TRUE', 'FALSE']) }
    switch (d.upto(18)) {
      case 0: case 1: return this.wrap(`${b()} /\\ ${b()}`)
      case 2: case 3: return this.wrap(`${b()} \\/ ${b()}`)
      case 4: return this.wrap(`~${b()}`)
      case 5: return this.wrap(`${b()} => ${b()}`)
      case 6: return this.wrap(`${b()} <=> ${b()}`)
      case 7: case 8: return this.wrap(`${n()} ${d.pick(['=', '#', '<', '>', '<=', '>=', '/=', '=<', '\\leq', '\\geq'])} ${n()}`)
      case 9: return this.wrap(`${n()} ${d.pick(['\\in', '\\in', '\\notin'])} ${s()}`)
      case 10: return this.wrap(`${s()} \\subseteq ${s()}`)
      case 11: { const k = d.pick(KINDS); return this.wrap(`${this.make(k, names, deep - 1)} ${d.pick(['=', '#'])} ${this.make(k, names, deep - 1)}`) }
      case 12: case 13: { const [v, set, more] = this.of(names, deep); return this.wrap(`${d.pick(['\\A', '\\E'])} ${v} \\in ${set} : ${this.make('bool', more, deep - 1)}`) }
      case 14: { const [v, set, more] = this.of(names, deep), w = this.letter(); return this.wrap(`${d.pick(['\\A', '\\E'])} ${v}, ${w} \\in ${set} : ${this.make('bool', [...more, ['num', w]], deep - 1)}`) }
      case 15: return `${this.make('rec', names, deep - 1)}.on`
      case 16: { const h = this.helpers.filter(h => h.gives === 'bool'); return h.length ? this.call(d.pick(h), names, deep) : b() }
      default: return this.wrap(d.pick([`${this.make('fn', names, deep - 1)} \\in [1..2 -> 0..2]`, `${this.make('rec', names, deep - 1)} \\in [n: 0..2, on: BOOLEAN]`, `${n()} \\in Nat`, `${this.make('seq', names, deep - 1)} \\in Seq(0..2)`, `${s()} \\in SUBSET (0..2)`, `${this.make('name', names, deep - 1)} \\in {${this.words.join(', ')}}`]))
    }
  }
  set(names, deep) {
    const d = this.d, n = () => this.make('num', names, deep - 1), s = () => this.make('set', names, deep - 1)
    if (deep <= 0) return d.pick(['{}', '{0}', '{1, 2}', '(0..2)', '{2, 0}', '{1}'])
    switch (d.upto(11)) {
      case 0: return `{${n()}, ${n()}}`
      case 1: return this.wrap(`${d.upto(2)}..${n()}`)
      case 2: return this.wrap(`${s()} \\cup ${s()}`)
      case 3: return this.wrap(`${s()} \\cap ${s()}`)
      case 4: return this.wrap(`${s()} \\ ${s()}`)
      case 5: case 6: { const [v, set, more] = this.of(names, deep); return `{${v} \\in ${set} : ${this.make('bool', more, deep - 1)}}` }
      case 7: { const [v, set, more] = this.of(names, deep); return `{${this.make('num', more, deep - 1)} : ${v} \\in ${set}}` }
      case 8: return this.wrap(`DOMAIN ${this.make(d.pick(['fn', 'seq']), names, deep - 1)}`)
      case 9: return this.wrap(`UNION {${s()}, ${s()}}`)
      default: { const h = this.helpers.filter(h => h.gives === 'set'); return h.length ? this.call(d.pick(h), names, deep) : `{${n()}}` }
    }
  }
  fn(names, deep) {
    const d = this.d
    if (deep <= 0) return d.pick(['<<0, 1>>', '<<2, 2>>', '<<1, 0>>'])
    if (d.chance(0.5)) { const v = this.letter(), at = d.pick([1, 2, 1, 2, this.small(names, 0)]); return `[${this.make('fn', names, deep - 1)} EXCEPT ![${at}] = ${d.chance(0.4) ? `(@ + ${this.make('num', names, deep - 1)}) % 3` : this.small(names, deep - 1)}]` }
    const v = this.letter()
    return `[${v} \\in 1..2 |-> ${this.small([...names, ['num', v], ['num', v]], deep - 1)}]`
  }
  seq(names, deep) {
    const d = this.d, q = () => this.make('seq', names, deep - 1)
    if (deep <= 0) return d.pick(['<<>>', '<<1>>', '<<2, 0>>', '<<0, 1, 2>>'])
    switch (d.upto(7)) {
      case 0: return `Append(${q()}, ${this.small(names, deep - 1)})`
      case 1: return `Tail(${q()})`
      case 2: return this.wrap(`${q()} \\o ${q()}`)
      case 3: return `SubSeq(${q()}, 1, ${this.make('num', names, deep - 1)})`
      case 4: { const v = this.letter(); return `SelectSeq(${q()}, LAMBDA ${v} : ${this.make('bool', [...names, ['num', v], ['num', v]], deep - 1)})` }
      default: return `<<${this.small(names, deep - 1)}, ${this.small(names, deep - 1)}>>`
    }
  }
  rec(names, deep) {
    const d = this.d
    if (deep <= 0) return d.pick(['[n |-> 0, on |-> TRUE]', '[on |-> FALSE, n |-> 1]'])
    if (d.chance(0.5)) return `[${this.make('rec', names, deep - 1)} EXCEPT !.${d.chance(0.5) ? `n = ${this.small(names, deep - 1)}` : `on = ${d.chance(0.4) ? '~@' : this.make('bool', names, deep - 1)}`}]`
    return `[n |-> ${this.small(names, deep - 1)}, on |-> ${this.make('bool', names, deep - 1)}]`
  }
}

// more kinds of value, for testing values on their own
export class Wide extends Writer {
  make(kind, names, deep) {
    if (deep > 0 && this.d.chance(0.12) && this.sorts[kind]) return this.wrap(`CHOOSE c${++this.fresh} \\in ${this.make(this.sorts[kind], names, deep - 1)} : ${this.d.chance(0.6) ? 'TRUE' : this.make('bool', [...names, [kind, 'c' + this.fresh]], deep - 1)}`)
    return super.make(kind, names, deep)
  }
  get sorts() { return { name: 'words_', set: 'sets', book: 'books', pair: 'pairs', num: 'set', rec: 'recs', seq: 'rows' } }
  text(names, deep) { return this.make('name', names, deep) }
  words_(names, deep) {
    const d = this.d, w = () => this.make('words_', names, deep - 1)
    if (deep <= 0) return d.pick(['{"b", "a"}', '{"cat", "Bat", "ab", "a"}', '{}', '{"z9", "z10", "Z"}'])
    return d.pick([() => `{${this.text(names, deep - 1)}, ${this.text(names, deep - 1)}}`, () => this.wrap(`${w()} \\cup ${w()}`), () => this.wrap(`DOMAIN ${this.make('book', names, deep - 1)}`), () => this.wrap(`${w()} \\ ${w()}`), () => `{r.on2 : r \\in [on2: ${w()}, z: {1}]}`])()
  }
  sets(names, deep) {
    const d = this.d, s = () => this.make('set', names, deep - 1)
    if (deep <= 0) return d.pick(['{{}, {1}}', '(SUBSET {1, 2, 0})', '{{2}, {0, 1}, {1}}'])
    return d.pick([() => `{${s()}, ${s()}, ${s()}}`, () => this.wrap(`SUBSET (${s()} \\cap 0..3)`), () => this.wrap(`${this.make('sets', names, deep - 1)} \\cup ${this.make('sets', names, deep - 1)}`), () => `{u \\in ${this.make('sets', names, deep - 1)} : Cardinality(u) ${d.pick(['<', '>', '='])} ${d.upto(3)}}`])()
  }
  book(names, deep) {
    const d = this.d, n = () => this.make('num', names, deep - 1)
    if (deep <= 0) return d.pick(['("a" :> 1)', '("a" :> 1 @@ "b" :> 2)', '[w \\in {"b", "a"} |-> 0]'])
    return d.pick([() => `[w \\in ${this.make('words_', names, deep - 1)} |-> ${n()}]`, () => this.wrap(`${this.text(names, deep - 1)} :> ${n()} @@ ${this.make('book', names, deep - 1)}`), () => `[${this.make('book', names, deep - 1)} EXCEPT !["a"] = ${d.pick(['@ + 1', '7'])}]`])()
  }
  books(names, deep) { return `[${this.d.pick(['{"a", "b"}', '{"b"}', '{"x1", "a"}'])} -> ${this.d.pick(['0..1', '{2, 1}', '{1}'])}]` }
  recs(names, deep) { return `[${this.d.pick(['n: 0..2, on: BOOLEAN', 'on: BOOLEAN, n: {2, 0}'])}]` }
  rows(names, deep) { return this.d.pick(['({1, 2} \\X {0, 1})', '{<<1>>, <<0, 5>>, <<0>>, <<>>}', '[1..2 -> 0..2]', '{<<2, 1>>, <<1, 2>>}', '({0, 1} \\X {3} \\X {1, 0})']) }
  pair(names, deep) { return `<<${this.make('num', names, deep - 1)}, ${this.text(names, deep - 1)}>>` }
  pairs(names, deep) {
    const d = this.d
    return deep <= 0 ? '({2, 1} \\X {"b", "a"})' : d.pick([() => `(${this.make('set', names, deep - 1)} \\X ${this.make('words_', names, deep - 1)})`, () => `{${this.make('pair', names, deep - 1)}, ${this.make('pair', names, deep - 1)}}`])()
  }
}
export const WIDE = ['num', 'num', 'bool', 'bool', 'name', 'set', 'set', 'fn', 'seq', 'rec', 'words_', 'sets', 'book', 'pair', 'pairs']

// values that keep a variable inside a small range, whatever the expression inside comes to
const START = {
  num: d => d.pick(['= 0', '= 1', '\\in 0..2', '\\in {0, 2}']), bool: d => d.pick(['= FALSE', '= TRUE', '\\in BOOLEAN']), name: (d, w) => d.pick([`= ${w[0]}`, `\\in {${w.join(', ')}}`]),
  set: d => d.pick(['= {}', '= {1}', '\\in SUBSET {0, 1}']), fn: d => d.pick(['= [z \\in 1..2 |-> 0]', '= <<1, 0>>', '\\in [1..2 -> 0..1]']),
  seq: d => d.pick(['= <<>>', '= <<1>>', '\\in {<<>>, <<2>>}']), rec: d => d.pick(['= [n |-> 0, on |-> FALSE]', '\\in [n: 0..1, on: BOOLEAN]']),
}
const TYPES = { num: '0..2', bool: 'BOOLEAN', set: 'SUBSET (0..2)', fn: '[1..2 -> 0..2]', rec: '[n: 0..2, on: BOOLEAN]' }
const bullets = (sign, items, pad) => items.map((x, i) => `${i ? pad : ''}${sign} ${x}`).join('\n')

export function growSpec(seed) {
  const d = dice(seed), pick = d.pick, chance = d.chance
  const models = chance(0.35), words = models ? ['ma', 'mb'] : ['"a"', '"b"', '"cc"'].slice(0, 2 + d.upto(2))
  const wide = chance(0.4), w = new (wide ? Wide : Writer)(d, { loose: chance(0.3) ? 0.4 : 0, wrong: chance(0.15) ? 0.02 : 0, words })
  const vars = Array.from({ length: 1 + d.upto(3) }, (_, i) => [pick(KINDS), 'xyz'[i]])
  const lines = [], settings = []
  lines.push(`EXTENDS ${pick(['Integers', 'Naturals, Integers'])}, Sequences, FiniteSets${wide || chance(0.2) ? ', TLC' : ''}`)
  if (models) { lines.push('CONSTANTS ma, mb'); settings.push('CONSTANTS ma = ma', '          mb = mb') }
  const hasN = chance(0.4)
  if (hasN) { lines.push('CONSTANT N'); settings.push(`CONSTANT N = ${1 + d.upto(3)}`); if (chance(0.3)) lines.push(`ASSUME ${pick(['N > 0', 'N \\in Nat', 'N < 3'])}`) }
  lines.push(`VARIABLES ${vars.map(v => v[1]).join(', ')}`, `vars == <<${vars.map(v => v[1]).join(', ')}>>`)
  const base = hasN ? [['num', 'N']] : [], names = [...vars, ...base]
  if (chance(0.5)) {
    const h = { name: 'Twice', gives: 'num', takes: ['num'] }
    lines.push(`Twice(a) == ${w.make('num', [['num', 'a'], ['num', 'a'], ...base], 2)}`); w.helpers.push(h)
  }
  if (chance(0.4)) { lines.push(`Ok(a, b) == ${w.make('bool', [['num', 'a'], ['set', 'b'], ...names], 2)}`); w.helpers.push({ name: 'Ok', gives: 'bool', takes: ['num', 'set'] }) }
  if (chance(0.3)) { lines.push('RECURSIVE Sum(_)', 'Sum(S) == IF S = {} THEN 0 ELSE LET e == CHOOSE e \\in S : TRUE IN e + Sum(S \\ {e})'); w.helpers.push({ name: 'Sum', gives: 'num', takes: ['set'] }) }
  if (chance(0.3)) { lines.push(`Some == ${w.make('set', names, 2)}`); w.helpers.push({ name: 'Some', gives: 'set', takes: [] }) }
  if (chance(0.2)) { lines.push('Fact[k \\in 0..4] == IF k = 0 THEN 1 ELSE k * Fact[k - 1]'); w.helpers.push({ name: 'Fact[2]', gives: 'num', takes: [] }) }

  const start = vars.map(([k, v]) => `${v} ${START[k](d, words)}`)
  if (vars.length > 1 && chance(0.15)) start.push(w.make('bool', names, 2))
  if (chance(0.01)) start.pop()
  lines.push(chance(0.7) ? `Init == ${bullets('/\\', start, '        ')}` : `Init == ${start.join(' /\\ ')}`)

  // one variable's next value
  const change = ([k, v], ns) => {
    if (chance(0.03)) return `${v}' = ${w.make(k, ns, 2)}`
    switch (k) {
      case 'num': return chance(0.3) ? `${v}' = (${v} + 1) % ${pick([2, 3, 4])}` : chance(0.2) ? `${v}' \\in ${pick(['0..2', '{0, 1}', `{(${v} + 1) % 3, ${v}}`])}` : `${v}' = ${w.small(ns, 2)}`
      case 'set': return chance(0.2) ? `${v}' \\in SUBSET {0, 1}` : `${v}' = ${w.make('set', ns, 2)} \\cap 0..2`
      case 'seq': return pick([`${v}' = IF Len(${v}) < 2 THEN Append(${v}, ${w.small(ns, 1)}) ELSE Tail(${v})`, `Len(${v}) < 2 /\\ ${v}' = <<${w.small(ns, 1)}>> \\o ${v}`, `${v} # <<>> /\\ ${v}' = Tail(${v})`])
      case 'name': return chance(0.4) ? `${v}' \\in {${words.join(', ')}}` : `${v}' = ${w.make('name', ns, 1)}`
      default: return `${v}' = ${w.make(k, ns, 2)}`
    }
  }
  const action = ns => {
    const parts = []
    if (chance(0.7)) parts.push(w.make('bool', ns, 1 + d.upto(2)))
    const still = []
    for (const v of vars) {
      if (chance(0.008)) continue
      if (chance(0.35)) still.push(v[1])
      else if (chance(0.1)) parts.push(`IF ${w.make('bool', ns, 1)} THEN ${change(v, ns)} ELSE ${change(v, ns)}`)
      else if (chance(0.08)) { const l = w.letter(); parts.push(`\\E ${l} \\in ${w.make('set', ns, 1)} : ${change(v, [...ns, ['num', l]])}`) }
      else parts.push(change(v, ns))
    }
    if (still.length) parts.push(still.length === 1 && chance(0.5) ? `${still[0]}' = ${still[0]}` : `UNCHANGED ${still.length === 1 ? still[0] : `<<${still.join(', ')}>>`}`)
    if (parts.length > 1 && chance(0.1)) parts.splice(d.upto(parts.length), 0, `(${w.make('bool', ns, 1)} \\/ ${w.make('bool', ns, 1)})`)
    if (chance(0.06) && vars.length) { const v = pick(vars); parts.push(`${v[1]}' ${pick(['=', '#'])} ${v[1]}`) }
    if (!parts.length) parts.push('TRUE')
    return parts
  }
  const acts = [], count = 1 + d.upto(3)
  for (let i = 0; i < count; i++) {
    const takes = chance(0.35), name = 'ABC'[i], ns = takes ? [...names, ['num', 'p'], ['num', 'p']] : names, parts = action(ns), head = `${name}${takes ? '(p)' : ''} == `
    lines.push(head + (chance(0.75) ? bullets('/\\', parts, ' '.repeat(head.length)) : parts.map(p => `(${p})`).join(' /\\ ')))
    acts.push({ takes, name, use: takes ? `\\E p \\in 1..2 : ${name}(p)` : name })
  }
  lines.push(chance(0.7) ? `Next == ${bullets('\\/', acts.map(a => a.use), '        ')}` : `Next == ${acts.map(a => a.takes ? `(${a.use})` : a.use).join(' \\/ ')}`)

  const sub = () => chance(0.85) ? 'vars' : pick(vars)[1]
  const fairOne = () => { const a = pick(acts), f = pick(['WF', 'WF', 'SF']); return a.takes ? (chance(0.5) ? `\\A p \\in 1..2 : ${f}_${sub()}(${a.name}(p))` : `${f}_${sub()}(${a.name}(${1 + d.upto(2)}))`) : `${f}_${sub()}(${a.name})` }
  const fairness = []
  if (chance(0.55)) fairness.push(chance(0.4) ? `WF_vars(Next)` : fairOne())
  if (chance(0.25)) fairness.push(fairOne())
  const always = pick(['[][Next]_vars', '[][Next]_<<' + vars.map(v => v[1]).join(', ') + '>>'])
  const bySpec = fairness.length > 0 || chance(0.4)
  if (bySpec) { lines.push(`Spec == ${bullets('/\\', ['Init', always, ...fairness], '        ')}`); settings.push('SPECIFICATION Spec') } else settings.push('INIT Init', 'NEXT Next')

  const typed = vars.filter(([k]) => TYPES[k])
  if (typed.length && chance(0.5)) { lines.push(`TypeOK == ${typed.map(([k, v]) => `${v} \\in ${TYPES[k]}`).join(' /\\ ')}`); settings.push('INVARIANT TypeOK') }
  const state = (deep = 2) => w.make('bool', names, deep)
  // most random claims are false in the first state, so weaken many of them
  const claim = () => chance(0.5) ? state(2) : `${state(1)} \\/ ${state(2)}`
  for (let i = 0, n = d.upto(3); i < n; i++) { lines.push(`Inv${i} == ${claim()}`); settings.push(`INVARIANT Inv${i}`) }
  const step = () => { const primed = w.make('bool', vars.map(([k, v]) => [k, chance(0.5) ? v : v + "'"]), 2); return primed }
  // TLC 1.7.4 answers wrongly when a part of a promise about runs mentions no variable (SLIPS in test/checker.mjs), so each part mentions one
  // TLC takes a promise apart and works out each constant piece before it starts, so a random claim is wrapped to stay in one piece
  const plain = () => { const [k, v] = pick(vars); return `${v} ${pick(['=', '#'])} ${w.make(k, [], 0)}` }
  const P = () => chance(0.4) ? `(${pick([plain, plain, () => `${plain()} /\\ ${plain()}`, () => `${plain()} \\/ ${plain()}`, () => `~(${plain()})`, () => `(${plain()}) => (${plain()})`])()})`
    : `((${claim()}) = (${pick(vars.map(v => `${v[1]} = ${v[1]}`))}))`, box = () => `[][${step()}]_${sub()}`
  w.wrong = w.loose = 0
  const runs = [
    () => box(), () => box(), () => `[]${P()}`, () => `<>${P()}`, () => `<>${P()}`, () => `[]<>${P()}`, () => `[]<>${P()}`, () => `<>[]${P()}`, () => `<>[]${P()}`,
    () => `${P()} ~> ${P()}`, () => `${P()} ~> ${P()}`, () => `${P()} ~> ${P()}`, () => `[](${P()} => <>${P()})`, () => `([]<>${P()}) => ([]<>${P()})`, () => `(<>[]${P()}) => (<>${P()})`,
    () => `[](${P()} => []${P()})`, () => `<>(${P()} /\\ <>${P()})`, () => fairOne(), () => `${P()} /\\ ${box()}`, () => `[]<><<${pick(acts).use}>>_vars`, () => `<>[][${pick(acts).use}]_vars`,
    () => numbers(vars).length ? `\\A c \\in 0..1 : (${pick(numbers(vars))} = c) ~> ${P()}` : box(), () => `~<>${P()}`, () => `(${P()}) ~> (${P()} /\\ <>${P()})`, () => `[](${P()} \\/ <>[]${P()})`, () => P(),
    () => `[]<>${P()} \\/ <>[]${P()}`,
  ]
  for (let i = 0, n = chance(0.65) ? 1 + d.upto(2) : 0; i < n; i++) { lines.push(`Run${i} == ${pick(runs)()}`); settings.push(`PROPERTY Run${i}`) }
  const files = {}
  if (chance(0.15)) {
    const v = pick(vars), k = v[0], abs = new Writer(d, { words: ['"a"', '"b"'] })
    const go = abs.make('bool', [[k, 'h'], [k, "h'"]], 2)
    files.High = `---- MODULE High ----\nEXTENDS Integers, Sequences, FiniteSets\nVARIABLE h\nHInit == ${abs.make('bool', [[k, 'h']], 1)} \\/ ${chance(0.7) ? 'TRUE' : 'FALSE'}\nHNext == ${go}${chance(0.5) ? ` \\/ ${abs.make('bool', [[k, 'h'], [k, "h'"]], 2)}` : ''}\nHSpec == HInit /\\ [][HNext]_h${chance(0.3) ? ' /\\ WF_h(HNext)' : ''}\nHLive == ${pick(['<>', '[]<>', '<>[]'])}((${abs.make('bool', [[k, 'h']], 2)}) = (h = h))\n====\n`
    lines.push(`Up == INSTANCE High WITH h <- ${chance(0.5) ? v[1] : w.make(k, names, 2)}`, 'UpSpec == Up!HSpec', 'UpLive == Up!HLive')
    settings.push(`PROPERTY ${pick(['UpSpec', 'UpSpec', 'UpLive'])}`)
  }
  if (chance(0.12)) { lines.push(`Small == ${claim()}`); settings.push('CONSTRAINT Small') }
  if (chance(0.55)) settings.push('CHECK_DEADLOCK FALSE')
  files.G = `---- MODULE G ----\n${lines.join('\n')}\n====\n`
  return { files, root: 'G', settings: settings.join('\n') + '\n' }
}
const numbers = vars => vars.filter(v => v[0] === 'num').map(v => v[1])
