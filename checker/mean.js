// Syntax tree to something that can be run. Every node becomes a Code:
//   ev(e, s, t)     its value, with e the bound names, s the state now and t the state after the step
//   go(e, s, t, k)  every way to make it true by filling in the state that is still open; k is called for each
//   level           0 constant, 1 about one state, 2 about a step, 3 about a whole run
//   says            the same, counting also what is named in it and never used. TLC goes by this when it asks if a promise is constant
import { Unreadable, readExpression, readModule, readSettings } from './read.js'
import * as V from './value.js'
import { inLine } from './order.js'

const { Broken, equal, needBool, needSet, needNumber, needFunction, needRow, show } = V

export const PRIMED = 'primed'      // t, while the operand of a prime is worked out: s is then the open state
export const STARTING = 'starting'  // t, while the first states are made: s is then the open state

const stop = (message, at, unsupported = false) => { throw new Unreadable(message, at, unsupported) }
const broken = message => { throw new Broken(message) }

const push = (v, up) => ({ v, up })
const hop = (e, n) => { while (n-- > 0) e = e.up; return e }

// TLC works out every value of a function as soon as it meets the function, except inside the f of f[x]: there it
// works out only the value at x. So a function without a value in some place can still be looked up in the others.
let looking = false
const within = (late, f) => { const was = looking; looking = late; try { return f() } finally { looking = was } }

// the open state goes on changing, and something worked out later speaks about the state as it is now
const still = (s, t) => [typeof t === 'string' ? s.slice() : s, Array.isArray(t) ? t.slice() : t]

// what never changes is worked out once, unless it has no value everywhere
const once = (memo, work) => {
  if (memo.has) return memo.v
  if (looking && memo.failed) return work()
  try { memo.v = within(false, work) } catch (x) {
    if (!looking || !(x instanceof Broken)) throw x
    memo.failed = true
    return work()
  }
  memo.has = true
  return memo.v
}

// an argument, worked out where it is used, because x' of an argument means the argument in the next state
class Lazy {
  constructor(code, e, level) { this.code = code; this.e = e; this.level = level }
  get(s, t) {
    if (this.level === 0 && !(looking && typeof t === 'string')) {
      if (this.state === 1) return this.v
      if (this.state === 2) throw this.v
      try { this.v = this.code.ev(this.e, s, t); this.state = 1; return this.v } catch (x) { this.v = x; this.state = 2; throw x }
    }
    if (this.level !== 1 || t === PRIMED || t === STARTING) return this.code.ev(this.e, s, t)
    if (this.for !== s) { this.v = this.code.ev(this.e, s, t); this.for = s }
    return this.v
  }
}

// an operator handed over as an argument
class Op {
  constructor(code, e, level, arity) { this.code = code; this.e = e; this.level = level; this.arity = arity }
  env(slots) { let e = this.e; for (const s of slots) e = push(s, e); return e }
}

const levelNow = (code, e, depth) => {
  let n = code.level
  for (const r of code.refs) {
    const v = hop(e, depth - 1 - r).v
    if (v instanceof Lazy || v instanceof Op) n = Math.max(n, v.level)
  }
  return n
}

const NONE = new Set()
const union = codes => {
  let out = NONE
  for (const c of codes) if (c.refs.size) out = out.size ? new Set([...out, ...c.refs]) : c.refs
  return out
}

function code(node, kids, own, methods) {
  const c = {
    at: node.at, refs: union(kids), level: Math.max(own, ...kids.map(k => k.level)), says: Math.max(own, ...kids.map(k => k.says ?? k.level)),
    mapped: kids.some(k => k.mapped), primedMap: kids.some(k => k.primedMap), ...methods,
  }
  c.go ??= (e, s, t, k) => bool(c, e, s, t) ? k() : false
  return c
}
const primes = (c, ...of) => { if (of.some(k => k.mapped)) c.primedMap = true; return c }

const tag = (at, f) => (e, s, t) => {
  try { return f(e, s, t) } catch (x) { if (x instanceof Broken && !x.at) x.at = at; throw x }
}
const bool = (c, e, s, t) => {
  const v = c.ev(e, s, t)
  if (typeof v === 'boolean') return v
  try { return needBool(v) } catch (x) { x.at = c.at; throw x }
}

const blank = cx => Array(cx.scope.world.variables.length)

// Several things that must all be true. While a variable is still open, each can fill it in, in more than one way.
// Once all have a value, the rest is only read, as TLC does. Then TRUE \/ X is true whatever X is.
export function inTurn(items, s, t, k, go, read) {
  const from = i => {
    if (i === items.length) return k()
    if (!i || (t === STARTING ? s : t).includes(undefined)) return go(items[i], () => from(i + 1))
    for (; i < items.length; i++) if (!read(items[i])) return false
    return k()
  }
  return from(0)
}

const inRange = n => Number.isSafeInteger(n) && n >= -2147483648 && n <= 2147483647 ? n : broken('This number is too big for the checker, which stops at 2147483647.')
const two = f => (a, b) => f(needNumber(a), needNumber(b))
const lib = (arity, fn, more) => ({ kind: 'lib', arity, fn, level: 0, ...more })

const NATURALS = {
  '+': lib(2, two((a, b) => inRange(a + b))), '-': lib(2, two((a, b) => inRange(a - b))), '*': lib(2, two((a, b) => inRange(a * b))),
  '^': lib(2, two((a, b) => b < 0 ? broken('I can’t raise a number to a negative power.') : a === 0 && b === 0 ? broken('0^0 has no value.') : inRange(a ** b))),
  '<': lib(2, two((a, b) => a < b)), '>': lib(2, two((a, b) => a > b)), '<=': lib(2, two((a, b) => a <= b)), '>=': lib(2, two((a, b) => a >= b)),
  '..': lib(2, two((a, b) => new V.Range(a, b))),
  '%': lib(2, two((a, b) => b > 0 ? ((a % b) + b) % b : broken('The number after % must be more than 0.'))),
  '\\div': lib(2, two((a, b) => b === 0 ? broken('This divides by 0.') : inRange(Math.floor(a / b)))),
  Nat: lib(0, () => V.Nat),
}
const INTEGERS = { ...NATURALS, Int: lib(0, () => V.Int), '-.': lib(1, a => inRange(-needNumber(a))) }
const textOr = (v, text, other) => typeof v === 'string' ? text(v) : other(needRow(v))
const SEQUENCES = {
  Seq: lib(1, s => new V.Rows(needSet(s))),
  Len: lib(1, v => textOr(v, a => a.length, a => a.vals.length)),
  Head: lib(1, v => needRow(v).vals.length ? needRow(v).vals[0] : broken('This takes the Head of an empty row.')),
  Tail: lib(1, v => needRow(v).vals.length ? V.row(needRow(v).vals.slice(1)) : broken('This takes the Tail of an empty row.')),
  Append: lib(2, (a, x) => V.row([...needRow(a).vals, x])),
  '\\o': lib(2, (a, b) => {
    if (typeof a === 'string' && typeof b === 'string') { V.room(a.length + b.length, 'text', 'letters'); return a + b }
    const x = needRow(a).vals, y = needRow(b).vals
    V.room(x.length + y.length)
    return V.row([...x, ...y])
  }),
  SubSeq: lib(3, (a, m, n) => {
    const xs = needRow(a).vals
    needNumber(m); needNumber(n)
    if (m > n) return V.row([])
    if (m < 1 || m > xs.length || n > xs.length) broken(`This row has places 1 to ${xs.length}, and SubSeq asks for ${m} to ${n}.`)
    return V.row(xs.slice(m - 1, n))
  }),
  SelectSeq: lib(2, (a, f) => V.row(needRow(a).vals.filter(x => needBool(f(x)))), { ops: [0, 1] }),
}
const FINITESETS = {
  IsFiniteSet: lib(1, s => needSet(s).finite()),
  Cardinality: lib(1, s => needSet(s).finite() ? inRange(s.size()) : broken('This set has no end, so it has no size.')),
}
const refused = name => ({ kind: 'refused', why: `I can’t run ${name}.` })
const TLC = {
  Print: lib(2, (a, b) => b), PrintT: lib(1, () => true), TLCEval: lib(1, a => a),
  Assert: lib(2, (a, b) => needBool(a) || broken(`An Assert failed: ${show(b, 200)}`)),
  ':>': lib(2, (a, b) => V.record([[a, b]])),
  '@@': lib(2, (a, b) => {
    const f = needFunction(a).whole(), g = needFunction(b).whole(), pairs = f.vals.map((v, i) => [f.name(i), v])
    g.vals.forEach((v, i) => { if (f.find(g.name(i)) < 0) pairs.push([g.name(i), v]) })
    return V.record(pairs)
  }),
  Permutations: lib(1, s => {
    const xs = needSet(s).list(), out = []
    if (xs.length > 7) throw new V.TooBig('Permutations of more than 7 things are too many.')
    const grow = p => { if (p.length === xs.length) out.push(V.Fn.of(xs, p)); else for (const x of xs) if (!p.includes(x)) grow([...p, x]) }
    grow([])
    return new V.Few(out)
  }),
  ToString: refused('ToString'), JavaTime: refused('JavaTime'), RandomElement: refused('RandomElement'), TLCGet: refused('TLCGet'), TLCSet: refused('TLCSet'),
  SortSeq: refused('SortSeq'), Any: refused('Any'),
}
const LIBRARY = { Naturals: NATURALS, Integers: INTEGERS, Sequences: SEQUENCES, FiniteSets: FINITESETS, TLC }

const SIGNS = {
  '\\in': (a, b) => needSet(b).has(a), '\\notin': (a, b) => !needSet(b).has(a),
  '\\subseteq': (a, b) => needSet(a).list().every(x => needSet(b).has(x)),  // nothing is asked of b when a is empty
  '\\cup': (a, b) => V.cup(needSet(a), needSet(b)), '\\cap': (a, b) => V.cap(needSet(a), needSet(b)), '\\': (a, b) => V.minus(needSet(a), needSet(b)),
}

class Scope {
  constructor(world, module) { this.world = world; this.module = module; this.names = new Map(); this.local = new Set() }
  add(name, entry, at, local = false) {
    const old = this.names.get(name)
    if (!local) this.local.delete(name)
    else if (!old) this.local.add(name)
    if (old && old !== entry) {
      if (old.kind === 'recursive' && entry.kind === 'define') return
      stop(`${name} already has a meaning.`, at, old.kind === 'variable' && entry.kind === 'variable')
    }
    this.names.set(name, entry)
  }
  shown(name) { return this.local.has(name) ? undefined : this.names.get(name) }
}

// cx: the scope, how many names are bound around this node, and those names
const bindName = (cx, name, kind, at, arity = 0) => {
  if (name !== '@' && (lookup(cx, name))) stop(`${name} already has a meaning, so it can’t be used as a new name here.`, at)
  return { ...cx, depth: cx.depth + 1, bound: { name, slot: cx.depth, kind, arity, up: cx.bound } }
}
function lookup(cx, name) {
  for (let b = cx.bound; b; b = b.up) if (b.name === name) return b
  return cx.scope.names.get(name)
}

const COMPILE = {
  number: n => code(n, [], 0, { ev: () => n.v }),
  string: n => code(n, [], 0, { ev: () => n.v }),
  bool: n => code(n, [], 0, { ev: () => n.v }),
  builtin: n => { const v = n.name === 'BOOLEAN' ? V.Both : V.Text; return code(n, [], 0, { ev: () => v }) },
  paren: (n, cx) => compile(n.a, cx),
  at: (n, cx) => {
    const b = lookup(cx, '@')
    if (!b) stop('@ only has a meaning inside EXCEPT.', n.at)
    const h = cx.depth - 1 - b.slot
    return code(n, [], b.level, { ev: e => hop(e, h).v, refs: b.refs })
  },
  tuple: (n, cx) => {
    const items = n.items.map(a => compile(a, cx))
    return code(n, items, 0, {
      ev: (e, s, t) => V.row(items.map(c => c.ev(e, s, t))),
      keep: (e, s, t, k) => { const from = i => i === items.length ? k() : keep(items[i], e, s, t, () => from(i + 1)); return from(0) },
      vars: e => { const all = items.map(c => c.vars?.(e)); return all.every(Boolean) ? all.flat() : null },
    })
  },
  set: (n, cx) => { const items = n.items.map(a => compile(a, cx)); return code(n, items, 0, { ev: (e, s, t) => new V.Few(items.map(c => c.ev(e, s, t))) }) },
  product: (n, cx) => { const p = n.parts.map(a => compile(a, cx)); return code(n, p, 0, { ev: tag(n.at, (e, s, t) => new V.Product(p.map(c => needSet(c.ev(e, s, t))))) }) },
  records: (n, cx) => {
    const fields = inOrder(n.fields), names = fields.map(f => f.name), sets = fields.map(f => compile(f.a, cx))
    return code(n, sets, 0, { ev: tag(n.at, (e, s, t) => new V.Records(names, sets.map(c => needSet(c.ev(e, s, t))))) })
  },
  record: (n, cx) => {
    const fields = inOrder(n.fields), names = fields.map(f => f.name), vals = fields.map(f => compile(f.a, cx))
    return code(n, vals, 0, { ev: (e, s, t) => new V.Fn(names, vals.map(c => c.ev(e, s, t))) })
  },
  functions: (n, cx) => { const a = compile(n.a, cx), b = compile(n.b, cx); return code(n, [a, b], 0, { ev: tag(n.at, (e, s, t) => new V.Functions(needSet(a.ev(e, s, t)), needSet(b.ev(e, s, t)))) }) },
  field: (n, cx) => { const f = compile(n.f, cx); return code(n, [f], 0, { ev: tag(n.at, (e, s, t) => needFunction(f.ev(e, s, t)).whole().get(n.name)) }) },
  apply: (n, cx) => {
    const f = compile(n.f, cx), args = n.args.map(a => compile(a, cx))
    const arg = args.length === 1 ? args[0].ev : (e, s, t) => V.row(args.map(c => c.ev(e, s, t)))
    return code(n, [f, ...args], 0, { ev: tag(n.at, (e, s, t) => {
      const was = looking
      let g
      looking = true
      try { g = needFunction(f.ev(e, s, t)) } finally { looking = was }
      return g.get(arg(e, s, t), was)
    }) })
  },
  function: (n, cx) => {
    const b = bounds(n.bounds, cx, n.self), body = compile(n.a, b.cx), free = body.refs.size ? new Set([...body.refs].filter(r => r < cx.depth)) : NONE
    return code(n, [...b.sets, { ...body, refs: free }], 0, {
      ev: tag(n.at, (e, s, t) => {
        const sets = b.sets.map(x => needSet(x.ev(e, s, t)))
        const domain = sets.length === 1 ? sets[0] : new V.Product(sets)
        if (!looking && !n.self && sets.every(V.listed)) { const keys = domain.list(); return V.Fn.of(keys, keys.map(k => body.ev(b.fill(e, k), s, t))) }
        const [now, then] = still(s, t)
        const f = new V.LazyFn(domain, (k, late) => {
          const was = looking
          looking = late
          try { return body.ev(b.fill(n.self ? push(f, e) : e, k), now, then) } finally { looking = was }
        }, looking || !!n.self)
        return f
      }),
    })
  },
  filter: (n, cx) => {
    const b = bounds([n.bound], cx), body = compile(n.a, b.cx)
    return code(n, [b.sets[0], inner(body, cx)], 0, { ev: tag(n.at, (e, s, t) => {
      const set = needSet(b.sets[0].ev(e, s, t)), late = looking
      if (V.listed(set)) return V.filter(set, v => bool(body, b.fill(e, v), s, t))
      const [now, then] = still(s, t)
      return V.filter(set, v => within(late, () => bool(body, b.fill(e, v), now, then)))
    }) })
  },
  map: (n, cx) => {
    const b = bounds(n.bounds, cx), body = compile(n.a, b.cx)
    return code(n, [...b.sets, inner(body, cx)], 0, { ev: tag(n.at, (e, s, t) => {
      const out = []
      b.each(e, s, t, x => { out.push(body.ev(x, s, t)); return false })
      return new V.Few(out)
    }) })
  },
  choose: (n, cx) => {
    const b = bounds([n.bound], cx), body = compile(n.a, b.cx)
    return code(n, [b.sets[0], inner(body, cx)], 0, { ev: tag(n.at, (e, s, t) => {
      for (const v of needSet(b.sets[0].ev(e, s, t)).list()) if (bool(body, b.fill(e, v), s, t)) return v
      return broken('CHOOSE found nothing that fits.')
    }) })
  },
  quant: (n, cx) => {
    const b = bounds(n.bounds, cx), body = compile(n.a, b.cx), kids = [...b.sets, inner(body, cx)]
    if (body.level === 3 && b.sets.some(c => c.level)) stop('Around a promise about whole runs, this set must stay the same all the time.', n.at, true)
    const rows = (e, s, t) => { const out = []; b.each(e, s, t, x => { out.push(x); return false }); return out }
    return code(n, kids, 0, {
      choice: !n.all,
      ev: tag(n.at, n.all ? (e, s, t) => !b.each(e, s, t, x => !bool(body, x, s, t)) : (e, s, t) => b.each(e, s, t, x => bool(body, x, s, t))),
      go: n.all
        ? (e, s, t, k) => inTurn(rows(e, s, t), s, t, k, (x, k) => body.go(x, s, t, k), x => bool(body, x, s, t))
        : (e, s, t, k) => rows(e, s, t).some(x => body.go(x, s, t, k)),
      parts: n.all ? e => rows(e, null, null).map(x => [body, x]) : null,
      tem: e => ({ k: n.all ? 'and' : 'or', fs: rows(e, null, null).map(x => tem(body, x)) }),
    })
  },
  if: (n, cx) => {
    const c = compile(n.c, cx), a = compile(n.a, cx), b = compile(n.b, cx)
    if (c.level === 3) stop('IF can’t ask about a whole run.', n.c.at, true)
    return code(n, [c, a, b], 0, {
      ev: (e, s, t) => (bool(c, e, s, t) ? a : b).ev(e, s, t),
      go: (e, s, t, k) => (bool(c, e, s, t) ? a : b).go(e, s, t, k),
      tem: e => c.level ? stop('Inside a promise about whole runs, IF must ask about something that never changes.', n.at, true) : tem(bool(c, e, null, null) ? a : b, e),
    })
  },
  case: (n, cx) => {
    const arms = n.arms.map(x => [compile(x.c, cx), compile(x.a, cx)]), other = n.other && compile(n.other, cx)
    const pick = tag(n.at, (e, s, t) => (arms.find(x => bool(x[0], e, s, t)) ?? [, other ?? broken('No arm of this CASE fits, and it has no OTHER.')])[1])
    return code(n, [...arms.flat(), ...other ? [other] : []], 0, { ev: (e, s, t) => pick(e, s, t).ev(e, s, t), go: (e, s, t, k) => pick(e, s, t).go(e, s, t, k) })
  },
  let: (n, cx) => {
    const scope = Object.assign(new Scope(cx.scope.world, cx.scope.module), { names: new Map(cx.scope.names) }), slots = [], more = []
    let c = { ...cx, scope }
    for (const d of n.defs) {
      if (d.kind === 'instance') stop('I can’t read INSTANCE inside a LET.', d.at, true)
      if (d.kind === 'define' && !d.params.length && !scope.open) {
        const body = compile(d.body, c)
        c = bindName(c, d.name, 'lazy', d.at)
        Object.assign(c.bound, { level: body.level, refs: body.refs, mapped: body.mapped, primedMap: body.primedMap })
        slots.push(body)
      } else { define(d, c); more.push(scope.names.get(d.name)) }
    }
    const a = compile(n.a, c)
    const fill = e => { slots.forEach((b, i) => { e = push(new Lazy(b, e, levelNow(b, e, cx.depth + i)), e) }); return e }
    const whole = code(n, [inner(a, cx), ...slots.map(b => inner({ ...b, level: 0 }, cx))], 0, {
      ev: (e, s, t) => a.ev(fill(e), s, t), go: (e, s, t, k) => a.go(fill(e), s, t, k),
      parts: e => [[a, fill(e)]], tem: e => tem(a, fill(e)),
    })
    for (const d of more) whole.says = Math.max(whole.says, d.says)
    return whole
  },
  lambda: n => stop('LAMBDA can only stand where an operator is handed over.', n.at),
  except: (n, cx) => {
    const f = compile(n.f, cx), changes = n.changes.map(c => {
      const path = c.path.map(p => {
        if (p.field) return () => p.field
        const args = p.args.map(a => compile(a, cx))
        return Object.assign(args.length === 1 ? args[0].ev : (e, s, t) => V.row(args.map(x => x.ev(e, s, t))), { args })
      })
      const inside = bindName(cx, '@', 'slot', c.at)
      inside.bound.level = f.level; inside.bound.refs = f.refs
      return { path, a: compile(c.a, inside), at: c.at }
    })
    const kids = [f, ...changes.flatMap(c => [...c.path.flatMap(p => p.args ?? []), inner(c.a, cx)])]
    const change = (g, c, i, e, s, t) => {
      if (i === c.path.length) return c.a.ev(push(g, e), s, t)
      return needFunction(g).swap(c.path[i](e, s, t), old => change(old, c, i + 1, e, s, t))
    }
    return code(n, kids, 0, { ev: tag(n.at, (e, s, t) => changes.reduce((g, c) => change(g, c, 0, e, s, t), needFunction(f.ev(e, s, t)))) })
  },
  prime: (n, cx) => {
    const a = compile(n.a, cx)
    if (a.level > 1) stop('This is primed twice. A step has only one next state.', n.at)
    return primes(code(n, [a], 2, {
      ev: tag(n.at, (e, s, t) => typeof t === 'string' ? stop(t === PRIMED ? 'This is primed twice. A step has only one next state.' : 'The start can’t speak about the next state.', n.at) : a.ev(e, t, PRIMED)),
      next: e => a.slot?.(e) ?? -1,
    }), a)
  },
  and: (n, cx) => both(n, n.items.map(a => compile(a, cx))),
  or: (n, cx) => either(n, n.items.map(a => compile(a, cx))),
  infix: (n, cx) => {
    const a = compile(n.a, cx), b = compile(n.b, cx), op = n.op
    if (op === '/\\') return both(n, [a, b])
    if (op === '\\/') return either(n, [a, b])
    if (op === '~>') {
      if (a.level === 2 || b.level === 2) stop('~> speaks about states, and one side here is a step.', n.at)
      return temporal(n, [a, b], e => ({ k: 'always', f: { k: 'or', fs: [{ k: 'not', f: tem(a, e) }, { k: 'finally', f: tem(b, e) }] } }))
    }
    if (op === '=>') return code(n, [a, b], 0, {
      ev: (e, s, t) => !bool(a, e, s, t) || bool(b, e, s, t),
      go: (e, s, t, k) => bool(a, e, s, t) ? b.go(e, s, t, k) : k(),
      tem: e => ({ k: 'or', fs: [{ k: 'not', f: tem(a, e) }, tem(b, e)] }),
    })
    if (op === '<=>') return code(n, [a, b], 0, {
      ev: (e, s, t) => { const x = bool(a, e, s, t); return bool(b, e, s, t) === x },
      tem: e => { const f = tem(a, e), g = tem(b, e), not = f => ({ k: 'not', f }); return { k: 'or', fs: [{ k: 'and', fs: [f, g] }, { k: 'and', fs: [not(f), not(g)] }] } },
    })
    if (op === '=' || op === '#') {
      const same = op === '=', ev = tag(n.at, (e, s, t) => { const x = a.ev(e, s, t); return equal(x, b.ev(e, s, t)) === same })
      return code(n, [a, b], 0, { ev, go: same ? fillIn(n, a, ev, (e, s, t, put) => put(b.ev(e, s, t))) : undefined })
    }
    if (SIGNS[op]) {
      const f = SIGNS[op], ev = tag(n.at, (e, s, t) => { const x = a.ev(e, s, t); return f(x, b.ev(e, s, t)) })
      return code(n, [a, b], 0, { ev, go: op === '\\in' ? fillIn(n, a, ev, (e, s, t, put) => { let xs; try { xs = needSet(b.ev(e, s, t)).list() } catch (x) { if (x instanceof Broken) x.at ??= n.b.at; throw x } return xs.some(put) }) : undefined })
    }
    return use(n, op, n.sign, [a, b], cx)
  },
  prefix: (n, cx) => {
    const a = compile(n.a, cx), op = n.op
    if (op === '~') return code(n, [a], 0, { ev: (e, s, t) => !bool(a, e, s, t), tem: e => ({ k: 'not', f: tem(a, e) }) })
    if (op === '-') return use(n, '-.', n.at, [a], cx)
    if (op === 'SUBSET') return code(n, [a], 0, { ev: tag(n.at, (e, s, t) => new V.Pow(needSet(a.ev(e, s, t)))) })
    if (op === 'UNION') return code(n, [a], 0, { ev: tag(n.at, (e, s, t) => V.union(needSet(a.ev(e, s, t)))) })
    if (op === 'DOMAIN') return code(n, [a], 0, { ev: tag(n.at, (e, s, t) => needFunction(a.ev(e, s, t)).domain()) })
    if (op === 'UNCHANGED') {
      if (a.level > 1) stop('UNCHANGED already speaks about the next state, so nothing in it can be primed.', n.at)
      return primes(code(n, [a], 2, {
        ev: tag(n.at, (e, s, t) => typeof t === 'string' ? stop('UNCHANGED can only stand in a step.', n.at) : equal(a.ev(e, t, PRIMED), a.ev(e, s, t))),
        go: (e, s, t, k) => t === STARTING ? stop('UNCHANGED can only stand in a step.', n.at) : keep(a, e, s, t, k),
      }), a)
    }
    if (op === 'ENABLED') {
      if (a.level > 2) stop('ENABLED speaks about a step, and this is about a whole run.', n.at)
      const c = code(n, [a], 0, { ev: (e, s, t) => {
        if (a.primedMap) stop('I can’t work out ENABLED through a translation between two specs.', n.at, true)
        const from = t === PRIMED ? s.slice() : s; return a.go(e, from, blank(cx), () => true) }, go: undefined })
      c.level = 1
      return c
    }
    const always = op === '[]'
    if (a.level === 2 && !(always ? a.box : a.angle)) stop(always ? 'After [] TLA+ wants a state, or a step written as [A]_vars.' : 'After <> TLA+ wants a state, or a step written as <<A>>_vars.', n.at)
    return temporal(n, [a], e => ({ k: always ? 'always' : 'finally', f: tem(a, e) }), always ? { always: a } : {})
  },
  box: (n, cx) => {
    const a = compile(n.a, cx), v = compile(n.v, cx)
    return primes(code(n, [a, v], 2, {
      ev: (e, s, t) => bool(a, e, s, t) || equal(v.ev(e, t, PRIMED), v.ev(e, s, t)),
      go: (e, s, t, k) => a.go(e, s, t, k) || keep(v, e, s, t, k),
      box: { a, v },
    }), v)
  },
  angle: (n, cx) => {
    const a = compile(n.a, cx), v = compile(n.v, cx)
    const moved = (e, s, t) => !equal(v.ev(e, t, PRIMED), v.ev(e, s, t))
    return primes(code(n, [a, v], 2, { ev: (e, s, t) => bool(a, e, s, t) && moved(e, s, t), go: (e, s, t, k) => a.go(e, s, t, () => moved(e, s, t) ? k() : false), angle: true }), v)
  },
  fair: (n, cx) => {
    const step = COMPILE.angle({ t: 'angle', a: n.a, v: n.v, at: n.at }, cx)
    if (step.level > 2) stop('Fairness speaks about a step, and this is about a whole run.', n.at)
    const mapped = () => stop('I can’t work out fairness through a translation between two specs.', n.at, true)
    return temporal(n, [step], e => step.primedMap ? mapped() : ({ k: 'fair', strong: n.strong, on: s => step.go(e, s, blank(cx), () => true), took: (s, t) => step.ev(e, s, t), at: n.at }), { fair: true })
  },
  name: (n, cx) => {
    let scope = cx, e = x => x, entry
    const first = n.path[0]
    if (n.path.length === 1) {
      entry = lookup(cx, first.name)
      if (!entry) stop(`I don’t know the name ${first.name}.`, n.at)
      return use(n, first.name, n.at, (first.args ?? []).map(a => argument(a, cx)), cx, entry)
    }
    entry = lookup(cx, first.name)
    if (n.path.length > 2) stop('I can read M!Name, but not a longer chain of !.', n.at, true)
    if (!entry) stop(`I don’t know the name ${first.name}.`, n.at)
    if (entry.kind !== 'instance') stop(`${first.name} isn’t an INSTANCE of a module, so ! can’t look inside it.`, n.at)
    const inside = entry.scope.shown(n.path[1].name)
    if (!inside) stop(`The module ${entry.scope.module} has no ${n.path[1].name}.`, n.at)
    const given = (first.args ?? []).map(a => argument(a, cx))
    if (given.length !== entry.params.length) stop(`${first.name} needs ${entry.params.length} arguments here.`, n.at)
    const args = (n.path[1].args ?? []).map(a => argument(a, cx))
    if (!entry.params.length) return use(n, n.path[1].name, n.at, args, cx, inside)
    return use(n, n.path[1].name, n.at, args, cx, inside, { given, entry })
  },
}

const inOrder = fields => [...fields].sort((a, b) => V.compare(a.name, b.name))
const inner = (c, cx) => c.refs.size ? { ...c, refs: new Set([...c.refs].filter(r => r < cx.depth)) } : c
const temporal = (n, kids, f, more) => code(n, kids, 3, { ev: tag(n.at, () => stop('This speaks about a whole run, and here I need something about one state or one step.', n.at)), tem: f, ...more })

export function tem(c, e) {
  if (c.level === 3) return c.tem ? c.tem(e) : stop('I can’t read this use of a promise about whole runs.', c.at, true)
  if (c.level === 2) {
    if (!c.box && !c.angle && !c.tem) stop('A promise about whole runs can only speak about a step as [A]_vars or <<A>>_vars.', c.at)
    return c.box || c.angle ? { k: 'atom', test: (s, t) => bool(c, e, s, t), step: true } : c.tem(e)
  }
  return { k: 'atom', test: s => bool(c, e, s, null), step: false }
}

const both = (n, items) => code(n, items, 0, {
  ev: (e, s, t) => { for (const c of items) if (!bool(c, e, s, t)) return false; return true },
  go: (e, s, t, k) => inTurn(items, s, t, k, (c, k) => c.go(e, s, t, k), c => bool(c, e, s, t)),
  parts: e => items.map(c => [c, e]),
  tem: e => ({ k: 'and', fs: items.map(c => tem(c, e)) }),
})

// which definition and which line of the spec the step being built came through
export const trail = []
const either = (n, items) => code(n, items, 0, {
  choice: true,
  ev: (e, s, t) => { for (const c of items) if (bool(c, e, s, t)) return true; return false },
  go: (e, s, t, k) => {
    for (const c of items) {
      trail.push({ at: c.at })
      const done = c.go(e, s, t, k)
      trail.pop()
      if (done) return true
    }
    return false
  },
  tem: e => ({ k: 'or', fs: items.map(c => tem(c, e)) }),
})

// x' = 3 gives x its next value when it has none yet, and compares when it has
function fillIn(n, a, ev, values) {
  return (e, s, t, k) => {
    const open = t === STARTING ? s : t, i = (t === STARTING ? a.slot : a.next)?.(e) ?? -1
    if (i < 0 || open[i] !== undefined) return needBool(ev(e, s, t)) ? k() : false
    try {
      return values(e, s, t, v => {
        try { V.key(v) } catch (x) { if (x instanceof Broken) x.at = n.at; throw x }
        open[i] = v
        const done = k()
        open[i] = undefined
        return done
      })
    } finally { open[i] = undefined }
  }
}

function keep(c, e, s, t, k) {
  if (c.keep) return c.keep(e, s, t, k)
  const i = c.slot?.(e) ?? -1
  if (i < 0) return equal(c.ev(e, t, PRIMED), c.ev(e, s, t)) ? k() : false
  if (t[i] !== undefined) return equal(t[i], s[i]) ? k() : false
  t[i] = s[i]
  try { return k() } finally { t[i] = undefined }
}

function bounds(list, cx, self) {
  const sets = [], groups = []
  for (const b of list) {
    const set = compile(b.set, cx)
    if (set.level === 3) stop('This set speaks about a whole run.', b.set.at)
    sets.push(set)
  }
  let c = cx
  if (self) c = bindName(c, self, 'slot', list[0].set.at)
  list.forEach((b, i) => {
    const names = b.tuple ?? [b.name]
    for (const name of names) c = bindName(c, name, 'slot', b.set.at)
    groups.push(b.tuple ? names.length : 0)
  })
  const add = (e, group, v) => {
    if (!group) return push(v, e)
    const f = needRow(v)
    if (f.vals.length !== group) broken(`I expected a row of ${group} here, and found ${show(v, 60)}.`)
    for (const x of f.vals) e = push(x, e)
    return e
  }
  return {
    sets, cx: c,
    fill: (e, v) => groups.length === 1 ? add(e, groups[0], v) : groups.reduce((x, g, i) => add(x, g, needRow(v).vals[i]), e),
    each(e, s, t, f) {
      const lists = sets.map(x => needSet(x.ev(e, s, t)).list())
      if (lists.length === 1) return lists[0].some(v => f(add(e, groups[0], v)))
      if (lists.some(l => !l.length)) return false
      const from = (i, x) => i === lists.length ? f(x) : lists[i].some(v => from(i + 1, add(x, groups[i], v)))
      return from(0, e)
    },
  }
}

// an argument is an expression, or an operator without its own arguments
function argument(a, cx) {
  if (a.t === 'lambda') return { lambda: a, at: a.at, level: 0, refs: NONE }
  if (a.t === 'name' && a.path.length === 1 && !a.path[0].args) {
    const entry = lookup(cx, a.path[0].name)
    const arity = entry?.arity || entry?.params?.length || 0
    if (entry && arity) return { operator: entry, name: a.path[0].name, arity, at: a.at, level: entry.level ?? 0, refs: NONE }
  }
  return compile(a, cx)
}

function handOver(arg, want, cx, at) {
  if (!want.arity) {
    if (arg.lambda || arg.operator) stop('I expected a value here, and found an operator.', at)
    return e => new Lazy(arg, e, levelNow(arg, e, cx.depth))
  }
  if (arg.lambda) {
    const { params, a } = arg.lambda
    if (params.length !== want.arity) stop(`I expected an operator with ${want.arity} arguments here.`, at)
    let c = cx
    for (const p of params) c = bindName(c, p.name, 'lazy', arg.at)
    const body = compile(a, c), refs = inner(body, cx)
    arg.level = body.level; arg.says = body.says
    return e => new Op(body, e, levelNow(refs, e, cx.depth), want.arity)
  }
  if (!arg.operator) stop(`I expected an operator with ${want.arity} arguments here.`, at)
  if (arg.arity !== want.arity) stop(`I expected an operator with ${want.arity} arguments here.`, at)
  const o = arg.operator
  if (o.kind === 'op') return e => hop(e, cx.depth - 1 - o.slot).v
  if (o.kind === 'lib') return () => new Op({ ev: (e, s, t) => { const xs = []; for (let i = 0; i < want.arity; i++, e = e.up) xs.unshift(value(e.v, s, t)); return o.fn(...xs) }, level: 0, refs: NONE }, null, 0, want.arity)
  if (o.kind !== 'define' && o.kind !== 'recursive') stop('I can’t hand this over as an operator.', at, true)
  return e => new Op(o.code, hop(e, cx.depth - o.depth), Math.max(o.level, 1), want.arity)
}
const value = (v, s, t) => v instanceof Lazy ? v.get(s, t) : v
const noValue = name => `The constant ${name} has no value. Give it one in the settings.`

// a name, used with its arguments
function use(n, name, at, args, cx, entry = lookup(cx, name), instance = null) {
  if (!entry) {
    const home = Object.entries(LIBRARY).find(([, names]) => name in names)
    stop(home ? `${name === '-.' ? 'A minus sign in front of a number' : name} needs EXTENDS ${home[0]} at the top.` : `I don’t know the sign ${name}.`, at, !home)
  }
  if (entry.kind === 'refused') stop(entry.why, at, true)
  const wants = entry.params ?? Array.from({ length: entry.arity ?? 0 }, (_, i) => ({ arity: entry.ops?.[i] ?? 0 }))
  if (entry.kind === 'instance') stop(`${name} is a whole module. Write ${name}!Something.`, at)
  if (args.length !== wants.length) stop(wants.length ? `${name} needs ${wants.length} ${wants.length === 1 ? 'argument' : 'arguments'}, and has ${args.length} here.` : `${name} takes no arguments.`, at)
  const depth = cx.depth
  switch (entry.kind) {
    case 'value': return code(n, [], 0, { ev: () => entry.v })
    case 'variable': {
      const i = entry.i
      return code(n, [], 1, {
        ev: (e, s) => s[i] !== undefined ? s[i] : unset(entry.name, n.at),
        slot: () => i, vars: () => [i],
      })
    }
    case 'later': {
      if (!args.length) return code(n, [], 0, { ev: () => once(entry, () => entry.by.code.ev(null, null, null)) })
      const put = args.map((a, i) => handOver(a, wants[i], cx, at))
      return code(n, args, 0, { ev: (e, s, t) => entry.by.code.ev(put.reduce((x, p) => push(p(e), x), null), s, t) })
    }
    case 'constant': return stop(noValue(entry.name), entry.at)
    case 'lib': {
      const kids = args.map((a, i) => wants[i].arity ? null : a), fn = entry.fn
      if (!args.length) { const v = fn(); return code(n, [], 0, { ev: () => v }) }
      if (kids.includes(null)) {
        const ops = args.map((a, i) => wants[i].arity ? handOver(a, wants[i], cx, at) : null)
        return code(n, args, 0, { ev: tag(n.at, (e, s, t) => fn(...args.map((a, i) => {
          if (!ops[i]) return a.ev(e, s, t)
          const op = ops[i](e)
          return (...xs) => op.code.ev(op.env(xs), s, t)
        }))) })
      }
      if (args.length === 1) { const [a] = args; return code(n, args, 0, { ev: tag(n.at, (e, s, t) => fn(a.ev(e, s, t))) }) }
      if (args.length === 2) { const [a, b] = args; return code(n, args, 0, { ev: tag(n.at, (e, s, t) => { const x = a.ev(e, s, t); return fn(x, b.ev(e, s, t)) }) }) }
      return code(n, args, 0, { ev: tag(n.at, (e, s, t) => fn(...args.map(a => a.ev(e, s, t)))) })
    }
    case 'map': {
      const h = depth - entry.depth, c = entry.code
      if (h < 0) stop('I can’t read this use of a module.', at, true)
      return code(n, [{ ...c }], 0, {
        mapped: c.level > 0, ev: (e, s, t) => c.ev(hop(e, h), s, t), slot: c.slot && (e => c.slot(hop(e, h))), go: (e, s, t, k) => c.go(hop(e, h), s, t, k),
        keep: c.keep && ((e, s, t, k) => c.keep(hop(e, h), s, t, k)),
        vars: c.vars && (e => c.vars(hop(e, h))),
      })
    }
    case 'slot': case 'lazy': case 'op': {
      const h = depth - 1 - entry.slot
      if (entry.kind === 'op') {
        const put = args.map((a, i) => handOver(a, wants[i], cx, at))
        const inside = (e, f) => { const op = hop(e, h).v; return f(op.code, op.env(put.map(p => p(e)))) }
        return code(n, args, 0, {
          refs: new Set([...union(args), entry.slot]),
          ev: (e, s, t) => inside(e, (c, x) => c.ev(x, s, t)), go: (e, s, t, k) => inside(e, (c, x) => c.go ? c.go(x, s, t, k) : c.ev(x, s, t) ? k() : false),
        })
      }
      if (entry.kind === 'slot') return code(n, [], 0, { ev: e => hop(e, h).v })
      const lazy = e => hop(e, h).v
      return code(n, [], entry.level ?? 0, {
        refs: new Set([entry.slot, ...entry.refs ?? []]), mapped: !!entry.mapped, primedMap: !!entry.primedMap,
        ev: (e, s, t) => value(lazy(e), s, t),
        go: (e, s, t, k) => { const v = lazy(e); return v instanceof Lazy ? v.code.go(v.e, s, t, k) : needBool(v) ? k() : false },
        slot: e => { const v = lazy(e); return v instanceof Lazy ? v.code.slot?.(v.e) ?? -1 : -1 },
        next: e => { const v = lazy(e); return v instanceof Lazy ? v.code.next?.(v.e) ?? -1 : -1 },
        keep: (e, s, t, k) => { const v = lazy(e); return v instanceof Lazy ? keep(v.code, v.e, s, t, k) : k() },
        tem: e => { const v = lazy(e); return tem(v.code, v.e) },
      })
    }
    case 'recursive': case 'define': {
      const put = args.map((a, i) => handOver(a, wants[i], cx, at)), h = depth - entry.depth
      if (h < 0 && !instance) stop('I can’t read this use of a module.', at, true)
      let given = []
      if (instance) given = instance.given.map((a, i) => handOver(a, instance.entry.params[i], cx, at))
      const base = instance ? e => { let x = hop(e, depth - instance.entry.depth); for (const g of given) x = push(g(e), x); return x } : e => hop(e, h)
      const env = e => { let x = base(e); for (const p of put) x = push(p(e), x); return x }
      const body = () => entry.code
      const free = !entry.refs ? NONE : instance ? new Set([...entry.refs].filter(r => r < instance.entry.depth)) : entry.refs
      const about = { name, at: entry.at, module: entry.module, step: entry.level === 2, choice: () => body().choice }
      const c = code(n, [...args, ...instance ? instance.given : []], entry.level, {
        ev: (e, s, t) => body().ev(env(e), s, t),
        go: (e, s, t, k) => {
          const x = env(e)
          trail.push({ ...about, slots: () => { const out = []; let y = x; for (let i = 0; i < put.length; i++, y = y.up) out.unshift(y.v); return out }, s })
          try { return body().go(x, s, t, k) } finally { trail.pop() }
        },
        parts: entry.level === 3 || !args.length ? e => [[body(), env(e)]] : null,
        tem: e => tem(body(), env(e)),
        slot: e => body().slot?.(env(e)) ?? -1, next: e => body().next?.(env(e)) ?? -1, vars: e => body().vars?.(env(e)) ?? null,
        through: true, choice: true,
      })
      if (entry.code?.keep) c.keep = (e, s, t, k) => entry.code.keep(env(e), s, t, k)
      c.says = Math.max(c.says, entry.says ?? 0)
      if (entry.code?.box) c.box = true
      if (entry.code?.angle) c.angle = true
      if (free.size) c.refs = new Set([...c.refs, ...free])
      c.mapped ||= !!entry.code?.mapped
      c.primedMap ||= !!entry.code?.primedMap || (entry.level > 1 && [...args, ...instance ? instance.given : []].some(a => a.mapped))
      if (!args.length && !instance && !free.size && entry.depth === 0 && entry.kind === 'define' && c.level < 2) {
        const memo = entry.memo ??= {}
        c.ev = (e, s, t) => {
          if (c.level === 0) return once(memo, () => entry.code.ev(null, s, t))
          if (typeof t === 'string') return entry.code.ev(null, s, t)
          if (memo.for !== s || memo.late && !looking) { memo.v = entry.code.ev(null, s, t); memo.for = s; memo.late = looking }
          return memo.v
        }
      }
      return c
    }
  }
  return stop(`I can’t read ${name} here.`, at, true)
}
const unset = (name, at) => { const x = new Broken(`This needs the value of ${name}, and no line has given it one yet.`, at); throw x }

function compile(n, cx) {
  const make = COMPILE[n.t]
  if (!make) stop('I can’t read this.', n.at, true)
  return make(n, cx)
}

function define(d, cx) {
  const { scope } = cx
  const everything = new Set(Array.from({ length: cx.depth }, (_, i) => i))
  if (d.kind === 'recursive') {
    (scope.open ??= { waiting: 0, defs: [] }).waiting++
    scope.add(d.name, { kind: 'recursive', name: d.name, arity: d.arity, level: 0, refs: everything, depth: cx.depth, at: d.at }, d.at)
    return
  }
  const old = scope.names.get(d.name)
  if (old?.kind === 'recursive' && old.arity !== d.params.length) stop(`${d.name} was announced with ${old.arity} arguments.`, d.at)
  const entry = old?.kind === 'recursive' && !old.code ? old : { name: d.name }
  if (entry !== old && lookup(cx, d.name)) stop(`${d.name} already has a meaning.`, d.head ?? d.at)
  Object.assign(entry, { params: d.params, arity: d.params.length, depth: cx.depth, at: d.at, module: scope.module })
  let c = cx
  for (const p of d.params) { c = bindName(c, p.name, p.arity ? 'op' : 'lazy', d.at, p.arity); if (p.arity) c.bound.params = Array.from({ length: p.arity }, () => ({ arity: 0 })) }
  const read = () => {
    const { level, says, mapped, primedMap } = entry.code ?? {}
    entry.code = compile(d.body, c)
    entry.level = entry.code.level; entry.says = entry.code.says
    entry.refs = entry === old ? everything : new Set([...entry.code.refs].filter(r => r < cx.depth))
    return level !== entry.level || says !== entry.says || mapped !== entry.code.mapped || primedMap !== entry.code.primedMap
  }
  read()
  entry.kind = 'define'
  if (entry !== old) scope.names.set(d.name, entry)
  if (d.local) scope.local.add(d.name)
  if (!scope.open) return
  // what an announced definition speaks about is known only when all of them are there, so they are read again until nothing changes
  scope.open.defs.push(read)
  if (entry === old && !--scope.open.waiting) {
    const { defs } = scope.open
    scope.open = null
    while (defs.map(again => again()).some(Boolean));
  }
}

class World {
  constructor(files, settings) { this.files = files; this.settings = settings; this.variables = []; this.loaded = new Map(); this.asts = new Map(); this.assumes = []; this.notes = []; this.busy = [] }

  ast(name, at) {
    if (!this.asts.has(name)) {
      const text = this.files[name]
      if (text === undefined) stop(`I don’t have a module called ${name}.`, at, true)
      try { this.asts.set(name, readModule(text)) } catch (x) { if (x instanceof Unreadable) x.module ??= name; throw x }
      const own = this.asts.get(name)
      if (own.name !== name) stop(`This file is called ${name}, and the module in it is called ${own.name}.`, at)
      if (own.proofs) this.notes.push('proofs')
    }
    return this.asts.get(name)
  }

  // instance: null for the main module and what it extends; otherwise how to replace the names a module declares
  load(name, at, instance = null) {
    if (this.busy.includes(name)) stop(`The module ${name} uses itself.`, at)
    this.busy.push(name)
    const ast = this.ast(name, at), scope = new Scope(this, name)
    try {
      for (const x of ast.extend) this.include(scope, x.name, x.at, instance)
      for (const u of ast.units) this.unit(scope, u, instance)
    } catch (x) { if (x instanceof Unreadable || x instanceof Broken) x.module ??= name; throw x } finally { this.busy.pop() }
    return scope
  }

  include(scope, name, at, instance) {
    if (!(name in this.files)) {
      if (!LIBRARY[name]) stop(`I don’t have a module called ${name}.`, at, true)
      for (const [n, entry] of Object.entries(LIBRARY[name])) scope.add(n, this.library(scope, n, entry), at)
      return
    }
    const cache = instance ? instance.loaded : this.loaded
    if (!cache.has(name)) cache.set(name, this.load(name, at, instance))
    const from = cache.get(name)
    for (const n of from.names.keys()) if (from.shown(n)) scope.add(n, from.shown(n), at)
  }

  library(scope, name, entry) {
    const same = LIBRARY.Naturals[name] ?? entry, shelf = this.shelf ??= new Map()
    if (!shelf.has(same)) shelf.set(same, this.replaced(scope, name, same) ?? { ...same, name })
    return shelf.get(same)
  }

  // a common way to give Nat an end: Nat <- Few in the settings
  replaced(scope, name, entry) {
    const set = this.settings.constants.find(c => c.name === name)
    if (!set) return null
    if (entry.kind !== 'lib' || entry.ops) stop(`I can’t replace ${name} from the settings.`, set.at, true)
    return this.constant(scope, { name, arity: entry.arity, at: set.at })
  }

  unit(scope, u, instance) {
    const cx = instance ? { scope, depth: instance.depth, bound: null } : { scope, depth: 0, bound: null }
    if (u.kind === 'variable' || u.kind === 'constant') {
      if (instance) { scope.add(u.name, instance.swap(u), u.at); return }
      if (u.kind === 'variable') { scope.add(u.name, { kind: 'variable', name: u.name, i: this.variables.push(u.name) - 1, at: u.at }, u.at); return }
      scope.add(u.name, this.constant(scope, u), u.at)
      return
    }
    if (scope.open && ['assume', 'instance'].includes(u.kind)) stop('Something is announced with RECURSIVE and not written yet. Put its definition before this line.', u.at, true)
    if (u.kind === 'assume') {
      const c = compile(u.a, cx)
      if (c.level) stop('ASSUME can only speak about things that never change, and this names a variable.', u.at, true)
      if (!instance) this.assumes.push({ code: c, at: u.at, name: u.name, module: scope.module })
      if (u.name) scope.add(u.name, { kind: 'define', name: u.name, params: [], arity: 0, depth: 0, level: 0, code: c, refs: NONE, at: u.at, module: scope.module }, u.at)
      return
    }
    if (u.kind === 'instance') return this.instance(scope, u, cx)
    define(u, cx)
    if (u.kind === 'define' && !instance) this.override(scope, u)
  }

  constant(scope, u) {
    const set = this.settings.constants.filter(c => c.name === u.name)
    if (set.length > 1) stop(`The settings give ${u.name} two values.`, set[1].at, true)
    if (!set.length) { this.bare ??= { name: u.name, at: u.at, module: scope.module }; return { kind: 'constant', name: u.name, at: u.at, arity: u.arity } }
    set[0].used = true
    if (set[0].by) { const entry = { kind: 'later', name: u.name, at: u.at, arity: u.arity }; (this.later ??= []).push([entry, set[0], scope]); return entry }
    if (u.arity) stop(`${u.name} takes arguments, so a single value can’t stand for it.`, set[0].at, true)
    return { kind: 'value', name: u.name, v: this.given(set[0].value), at: u.at }
  }

  given(x) {
    if (x.set) return new V.Few(x.set.map(y => this.given(y)))
    if ('model' in x) return this.models(x.model)
    return x.v
  }
  models(name) { this.named ??= new Map(); if (!this.named.has(name)) this.named.set(name, new V.Named(name)); return this.named.get(name) }

  // the settings may replace a definition, which is how an endless set is cut down to a few members
  override(scope, u) {
    const set = this.settings.constants.find(c => c.name === u.name), entry = scope.names.get(u.name)
    if (!set) return
    if (entry.level || entry.params.length) stop(`I can only replace ${u.name} from the settings if it is a constant.`, set.at, true)
    scope.names.set(u.name, this.constant(scope, { ...u, arity: 0 }))
  }

  instance(scope, u, cx) {
    let c = cx
    for (const p of u.params) c = bindName(c, p.name, p.arity ? 'op' : 'lazy', u.at, p.arity)
    if (!(u.module in this.files)) {
      if (!LIBRARY[u.module]) stop(`I don’t have a module called ${u.module}.`, u.where, true)
      const box = new Scope(this, u.module)
      for (const [n, entry] of Object.entries(LIBRARY[u.module])) box.add(n, this.library(scope, n, entry), u.at)
      if (!u.name) for (const [n, entry] of box.names) scope.add(n, entry, u.at, u.local)
      else scope.add(u.name, { kind: 'instance', scope: box, params: [], depth: cx.depth }, u.at, u.local)
      return
    }
    const withs = new Map(u.withs.map(w => [w.name, w])), taken = new Set()
    let moving = null, varies = false
    const replace = d => {
      varies ||= d.kind === 'variable'
      const w = withs.get(d.name)
      withs.delete(d.name)
      if (d.kind === 'constant' && d.arity) stop('I can’t replace an operator in INSTANCE.', u.at, true)
      const node = w ? w.a : { t: 'name', path: [{ name: d.name, args: null }], at: u.where }
      if (!w && !lookup(c, d.name)) stop(`The module ${u.module} needs a value for ${d.name}. Add WITH ${d.name} <- something.`, u.where)
      let bare = node
      while (bare.t === 'paren') bare = bare.a
      const plain = bare.t === 'name' && bare.path.length === 1 && !bare.path[0].args ? lookup(c, bare.path[0].name) : null
      const code = compile(node, c)
      if (d.kind === 'constant' && code.level) moving = { name: d.name, at: node.at }
      if (code.level > 1) stop(`${d.name} must be replaced by something about one state.`, node.at)
      if (plain?.kind === 'variable' && !taken.has(plain)) { taken.add(plain); return plain }
      if (plain?.kind === 'value') return plain
      return { kind: 'map', name: d.name, code, depth: c.depth, params: [], at: u.at }
    }
    const swap = d => { try { return replace(d) } catch (x) { if (x instanceof Unreadable) x.module ??= scope.module; throw x } }
    const inside = this.load(u.module, u.where, { depth: c.depth, swap, loaded: new Map() })
    if (moving && varies) stop(`${moving.name} never changes in ${u.module}, so it can’t be replaced by something that does.`, moving.at)
    for (const w of withs.values()) stop(`The module ${u.module} has nothing called ${w.name} to replace.`, w.a.at)
    if (u.name) scope.add(u.name, { kind: 'instance', scope: inside, params: u.params, depth: cx.depth }, u.at, u.local)
    else for (const n of inside.names.keys()) {
      const entry = inside.shown(n)
      if (entry && !['variable', 'map', 'value'].includes(entry.kind)) scope.add(n, entry, u.at, u.local)
    }
  }
}

export function load(files, root, settingsText) {
  const settings = typeof settingsText === 'string' ? readSettings(settingsText) : settingsText
  const world = new World(files, settings)
  V.begin(inLine(name => name in files ? world.ast(name) : null, root, settings))
  const scope = world.load(root)
  for (const [entry, set, home] of world.later ?? []) {
    const by = scope.names.get(set.by) ?? home.names.get(set.by)
    if (!by) stop(`The settings use ${set.by}, and the spec has no such definition.`, set.at)
    if ((by.arity ?? 0) !== (entry.arity ?? 0)) stop(`${set.by} and ${entry.name} take different numbers of arguments.`, set.at)
    if (by.kind !== 'define' || by.level || by.depth) stop(`I can’t use ${set.by} to stand for the constant ${entry.name}.`, set.at, true)
    entry.by = by
  }
  for (const entry of scope.names.values()) if (entry.kind === 'recursive') stop(`${entry.name} is announced with RECURSIVE and never defined.`, entry.at)
  for (const c of settings.constants) if (!c.used) stop(`The settings give a value to ${c.name}, and the spec has no constant with that name.${c.by ? '' : ' The TLA+ tools step over a line like that.'}`, c.at, !c.by)
  if (world.bare) throw Object.assign(new Unreadable(noValue(world.bare.name), world.bare.at), { module: world.bare.module })
  return { world, scope, settings }
}

// one more expression, read with everything a loaded spec has defined
export const phrase = (scope, text) => compile(readExpression(text), { scope, depth: 0, bound: null })
