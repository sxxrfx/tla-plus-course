// The values a spec can talk about: numbers, true and false, text, named things, sets, and functions.
// Numbers, booleans and text are plain JavaScript values. Tuples, sequences and records are functions.

export class Broken extends Error {
  constructor(message, at = null) { super(message); this.at = at }
}
export class TooBig extends Error {}

export const LIMIT = { set: 200000 }

const table = new Map()
const intern = s => { let n = table.get(s); if (n === undefined) table.set(s, n = table.size); return n }

const places = new Map()
const place = word => { let n = places.get(word); if (n === undefined) places.set(word, n = places.size); return n }
export const begin = words => { table.clear(); places.clear(); words.forEach(place) }

export class Named {
  constructor(name) { this.name = name; this.kind = name[1] === '_' ? name[0] : ''; this.key = '~' + name }
}

export function key(v) {
  if (typeof v === 'number') return String(v)
  if (typeof v === 'boolean') return v ? 'T' : 'F'
  if (typeof v === 'string') return '"' + intern(v)
  return v.key ??= v.makeKey()
}

const what = v => typeof v === 'number' ? 'a number' : typeof v === 'boolean' ? 'TRUE or FALSE' : typeof v === 'string' ? 'text' : v instanceof Named ? 'a name from the settings'
  : v instanceof SetV ? 'a set' : v.shape() === 'row' ? 'a row' : v.shape() === 'record' ? 'a record' : 'a function'

const clash = (a, b) => { throw new Broken(`This compares ${show(a, 60)}, which is ${what(a)}, with ${show(b, 60)}, which is ${what(b)}. TLA+ doesn’t say whether such things are equal.`) }

// the order TLC keeps the elements of a set in, which decides what CHOOSE picks
export function compare(a, b) {
  if (a === b) { if (typeof a === 'object') settle(a); return 0 }
  if (a instanceof Named || b instanceof Named) {
    if (a instanceof Named && b instanceof Named) {
      if (a.kind !== b.kind && a.kind && b.kind) clash(a, b)
      return place(a.name) - place(b.name)
    }
    if ((a instanceof Named ? a : b).kind) clash(a, b)
    return a instanceof Named ? -1 : 1
  }
  const ta = typeof a, tb = typeof b
  if (ta !== tb) clash(a, b)
  if (ta === 'number') return a - b
  if (ta === 'boolean') return a ? 1 : -1
  if (ta === 'string') return place(a) - place(b)
  if (a.key !== undefined && a.key === b.key) return 0
  if (a instanceof SetV) {
    if (!(b instanceof SetV)) clash(a, b)
    if (a.like && a.constructor === b.constructor && !(a.finite() && b.finite())) return a.like(b)
    const x = a.list(), y = b.list()
    if (x.length !== y.length) return x.length - y.length
    for (let i = 0; i < x.length; i++) { const c = compare(x[i], y[i]); if (c) return c }
    return 0
  }
  if (b instanceof SetV) clash(a, b)
  const f = a.whole(), g = b.whole(), n = f.vals.length
  if (n === 0 || g.vals.length === 0) return n - g.vals.length
  if (f.shape() !== g.shape() && (f.shape() === 'row' || g.shape() === 'row' ? f.shape() === 'record' || g.shape() === 'record' : false)) clash(a, b)
  if (n !== g.vals.length) return n - g.vals.length
  if (f.keys || g.keys) for (let i = 0; i < n; i++) { const c = compare(f.name(i), g.name(i)); if (c) return c }
  for (let i = 0; i < n; i++) { const c = compare(f.vals[i], g.vals[i]); if (c) return c }
  return 0
}

export const equal = (a, b) => compare(a, b) === 0

// A thing is equal to itself only if it has a value everywhere, and a function works its values out late.
function settle(v) {
  if (v.settled || v.key !== undefined) return
  if (v instanceof LazyFn || v instanceof Fn) v.whole().vals.forEach(x => { if (typeof x === 'object') settle(x) })
  else if (!v.like && !(v instanceof Range)) v.list()
  v.settled = true
}
const inTurn = (xs, ys) => { for (let i = 0; i < xs.length; i++) { const c = compare(xs[i], ys[i]); if (c) return c } return 0 }

export class SetV {
  makeKey() { return '#' + intern('{' + this.list().map(key).join() + '}') }
  size() { return this.list().length }
  has(v) {
    if (this.sorted === false && this.items.length < 9) return this.items.some(x => equal(v, x))
    let xs
    try { xs = this.list() } catch (x) { if (this.sorted === false && x instanceof Broken) return this.items.some(x => equal(v, x)); throw x }
    let lo = 0, hi = xs.length - 1
    while (lo <= hi) {
      const mid = (lo + hi) >> 1, c = compare(v, xs[mid])
      if (c === 0) return true
      if (c < 0) hi = mid - 1; else lo = mid + 1
    }
    return false
  }
  finite() { return true }
}

const guard = n => { if (!(n <= LIMIT.set)) throw new TooBig(n < 1e15 ? `A set here has ${n} members, and that is more than I can go through.` : 'A set here has more members than I can go through.') }
/** A list or a text that keeps growing would fill the memory long before the search ends. */
export const room = (n, what = 'list', of = 'places') => { if (n > LIMIT.set) throw new TooBig(`A ${what} here has ${n} ${of}, and that is more than I can go through.`) }

export class Few extends SetV {
  constructor(items, sorted = false) { super(); this.items = items; this.sorted = sorted }
  list() {
    if (!this.sorted) {
      guard(this.items.length)
      const xs = [...this.items].sort(compare)
      this.items = xs.filter((x, i) => i === 0 || compare(xs[i - 1], x) !== 0)
      this.sorted = true
    }
    return this.items
  }
}

export class Range extends SetV {
  constructor(lo, hi) { super(); this.lo = lo; this.hi = hi }
  size() { return Math.max(0, this.hi - this.lo + 1) }
  list() {
    if (!this.items) { guard(this.size()); this.items = Array.from({ length: this.size() }, (_, i) => this.lo + i) }
    return this.items
  }
  has(v) {
    if (v instanceof Named && !v.kind) return false
    if (typeof v !== 'number') throw new Broken(`This asks whether ${show(v, 60)} is a number from ${this.lo} to ${this.hi}, and it is ${what(v)}.`)
    return v >= this.lo && v <= this.hi
  }
}

export class Endless extends SetV {
  constructor(name, test) { super(); this.label = name; this.has = test }
  list() { throw new Broken(`${this.label} has no end, so I can’t go through its members one by one.`) }
  size() { return this.list() }
  finite() { return false }
  makeKey() { return '#' + this.label }
  like(b) { return this.label === b.label ? 0 : this === Text || b === Text ? this.list() : this === Nat ? -1 : 1 }
}
const number = name => v => {
  if (typeof v === 'number') return name === 'Int' || v >= 0
  if (v instanceof Named && !v.kind) return false
  throw new Broken(`This asks whether ${show(v, 60)} is in ${name}, and it is ${what(v)}.`)
}
export const Nat = new Endless('Nat', number('Nat'))
export const Int = new Endless('Int', number('Int'))
export const Text = new Endless('STRING', v => {
  if (typeof v === 'string') return true
  if (v instanceof Named && !v.kind) return false
  throw new Broken(`This asks whether ${show(v, 60)} is text, and it is ${what(v)}.`)
})
export const Both = new Few([false, true], true)

const isSet = v => v instanceof SetV
export const needSet = v => isSet(v) ? v : fail(`I expected a set here, and ${show(v, 60)} is ${what(v)}.`)
export const needBool = v => typeof v === 'boolean' ? v : fail(`I expected TRUE or FALSE here, and ${show(v, 60)} is ${what(v)}.`)
export const needNumber = v => typeof v === 'number' ? v : fail(`I expected a number here, and ${show(v, 60)} is ${what(v)}.`)
export const needFunction = v => v instanceof Fn || v instanceof LazyFn ? v : fail(`I expected a function here, and ${show(v, 60)} is ${what(v)}.`)
const fail = message => { throw new Broken(message) }

const lazily = (test, all, finite) => {
  const s = new SetV()
  s.has = test
  let items
  s.list = () => items ??= all()
  s.finite = finite
  return s
}
export const countable = s => s.finite()

export class Pow extends SetV {
  constructor(base) { super(); this.base = base }
  size() { return 2 ** this.base.size() }
  finite() { return this.base.finite() }
  like(b) { return compare(this.base, b.base) }
  has(v) { return needSet(v).list().every(x => this.base.has(x)) }
  list() {
    if (this.items) return this.items
    const xs = this.base.list()
    guard(2 ** xs.length)
    const out = [[]]
    for (const x of xs) for (let i = 0, n = out.length; i < n; i++) out.push([...out[i], x])
    return this.items = out.map(a => new Few(a, true)).sort(compare)
  }
}

export class Functions extends SetV {
  constructor(from, to) { super(); this.from = from; this.to = to }
  size() { return this.to.size() ** this.from.size() }
  finite() { return this.from.finite() && this.to.finite() }
  like(b) { return inTurn([this.from, this.to], [b.from, b.to]) }
  has(v) {
    if (v instanceof Named && !v.kind) return false
    const f = needFunction(v).whole()
    return equal(f.domain(), this.from) && f.vals.every(x => this.to.has(x))
  }
  list() {
    if (this.items) return this.items
    const d = this.from.list(), r = d.length ? this.to.list() : []
    guard(r.length ** d.length)
    let rows = [[]]
    for (let i = 0; i < d.length; i++) rows = rows.flatMap(a => r.map(x => [...a, x]))
    return this.items = rows.map(vals => Fn.of(d, vals)).sort(compare)
  }
}

export class Records extends SetV {
  constructor(names, sets) { super(); this.names = names; this.sets = sets }
  size() { return this.sets.reduce((n, s) => n * s.size(), 1) }
  finite() { return this.sets.every(countable) }
  has(v) {
    if (v instanceof Named && !v.kind) return false
    const f = needFunction(v).whole()
    if (f.vals.length && f.shape() !== 'record') fail(`This asks whether ${show(v, 60)} is one of a set of records, and it is ${what(v)}.`)
    return f.vals.length === this.names.length && this.names.every((n, i) => f.name(i) === n) && this.sets.every((s, i) => s.has(f.vals[i]))
  }
  list() {
    if (this.items) return this.items
    guard(this.size())
    let rows = [[]]
    for (const s of this.sets) rows = rows.flatMap(a => s.list().map(x => [...a, x]))
    return this.items = rows.map(vals => new Fn(this.names, vals)).sort(compare)
  }
}

export class Product extends SetV {
  constructor(sets) { super(); this.sets = sets }
  size() { return this.sets.reduce((n, s) => n * s.size(), 1) }
  finite() { return this.sets.every(countable) }
  has(v) {
    if (v instanceof Named && !v.kind) return false
    const f = needFunction(v).whole()
    if (f.vals.length && f.shape() !== 'row') fail(`This asks whether ${show(v, 60)} is one of a set of rows, and it is ${what(v)}.`)
    return f.vals.length === this.sets.length && this.sets.every((s, i) => s.has(f.vals[i]))
  }
  list() {
    if (this.items) return this.items
    guard(this.size())
    let rows = [[]]
    for (const s of this.sets) rows = rows.flatMap(a => s.list().map(x => [...a, x]))
    return this.items = rows.map(vals => new Fn(null, vals)).sort(compare)
  }
}

export class Rows extends Endless {
  constructor(base) {
    super('Seq', v => {
      if (v instanceof Named && !v.kind) return false
      const f = needFunction(v).whole()
      if (f.shape() !== 'row' && f.vals.length) fail(`This asks whether ${show(v, 60)} is a row, and it is ${what(v)}.`)
      return f.vals.every(x => base.has(x))
    })
    this.base = base
  }
  makeKey() { return '#Seq' + key(this.base) }
  like(b) { return compare(this.base, b.base) }
}

// TLC writes these sets out at once when their members already are, and works out any other set where it is asked for
export const listed = s => s instanceof Few || s instanceof Range
const some = (s, test) => s instanceof Few ? new Few(s.items.filter(test), s.sorted) : new Few(s.list().filter(test), true)
const together = items => { const s = new Few(items); s.list(); return s }
export const cup = (a, b) => {
  if (listed(a) && !(a.items ?? a.list()).length) return b
  if (listed(a) && listed(b)) return b.size() ? together([...a.items ?? a.list(), ...b.list()]) : a
  const [c, d] = listed(b) ? [b, a] : [a, b]  // the written out one is asked first
  return lazily(v => c.has(v) || d.has(v), () => together([...a.list(), ...b.list()]).list(), () => countable(a) && countable(b))
}
export const cap = (a, b) => {
  if (listed(a)) return some(a, x => b.has(x))
  if (listed(b)) return some(b, x => a.has(x))
  const [c, d] = countable(a) || !countable(b) ? [a, b] : [b, a]
  return lazily(v => a.has(v) && b.has(v), () => c.list().filter(x => d.has(x)), () => countable(c))
}
export const minus = (a, b) => listed(a) ? some(a, x => !b.has(x)) : lazily(v => a.has(v) && !b.has(v), () => a.list().filter(x => !b.has(x)), () => countable(a))
export const filter = (a, test) => listed(a) ? new Few(a.list().filter(test), true) : lazily(v => a.has(v) && test(v), () => a.list().filter(test), () => countable(a))
export const union = s => {
  if (s instanceof Few && s.items.every(x => x instanceof Few)) return together(s.items.flatMap(x => x.items))
  return lazily(v => s.list().some(x => needSet(x).has(v)), () => together(s.list().flatMap(x => needSet(x).list())).list(), () => s.list().every(x => countable(needSet(x))))
}

// keys is null for a row, whose names are 1, 2, 3 and so on
export class Fn {
  constructor(keys, vals) { this.keys = keys; this.vals = vals }
  static of(keys, vals) {
    for (let i = 0; i < keys.length; i++) if (keys[i] !== i + 1) return new Fn(keys, vals)
    return new Fn(null, vals)
  }
  whole() { return this }
  name(i) { return this.keys ? this.keys[i] : i + 1 }
  shape() {
    if (!this.keys) return 'row'
    return this.form ??= this.keys.every(k => typeof k === 'string') ? 'record' : 'function'
  }
  domain() { return this.keys ? this.dom ??= new Few(this.keys, true) : new Range(1, this.vals.length) }
  // -1 when nothing has this name. A name of another kind, like text for a row, has no meaning at all.
  find(k) {
    const want = typeof k === 'object' ? key(k) : k
    const i = !this.keys ? typeof k === 'number' && k >= 1 && k <= this.vals.length ? k - 1 : -1
      : typeof k === 'object' ? this.keys.findIndex(x => key(x) === want) : this.keys.indexOf(k)
    if (i < 0 && this.vals.length) equal(this.name(0), k)
    return i
  }
  get(k) {
    const i = this.find(k)
    if (i < 0) throw new Broken(this.shape() === 'record' && typeof k === 'string' ? `${show(this, 80)} has no field called ${k}.` : `${show(this, 80)} has nothing at ${show(k, 40)}.`)
    return this.vals[i]
  }
  swap(k, change) { const i = this.find(k); return i < 0 ? this : this.put(i, change(this.vals[i])) }
  put(i, v) { const vals = this.vals.slice(); vals[i] = v; const f = new Fn(this.keys, vals); f.dom = this.dom; f.form = this.form; return f }
  makeKey() {
    const v = this.vals.map(key).join()
    return '#' + intern(this.keys ? '(' + this.keys.map(key).join() + '>' + v : '<' + v)
  }
}

// A function that works out its values only when somebody asks. "late" says that functions inside its values may wait too.
export class LazyFn {
  constructor(set, rule, late) { this.set = set; this.rule = rule; this.late = late; this.memo = new Map() }
  domain() { return this.set }
  shape() { return this.whole().shape() }
  get(k, late = this.late) {
    if (this.done) return this.done.get(k)
    const id = (late ? '?' : '') + key(k)
    if (this.memo.has(id)) return this.memo.get(id)
    if (!this.set.has(k)) throw new Broken(`This function has nothing at ${show(k, 40)}.`)
    const v = this.rule(k, late)
    this.memo.set(id, v)
    return v
  }
  whole() {
    if (!this.done) { const keys = this.set.list(); this.done = Fn.of(keys, keys.map(k => this.get(k))) }
    return this.done
  }
  /** The same function with one place changed. The other places are still worked out only when somebody asks. */
  swap(k, change) {
    if (this.done) return this.done.swap(k, change)
    if (!this.set.has(k)) return this
    const v = change(this.get(k)), want = key(k)
    return new LazyFn(this.set, (x, late) => key(x) === want ? v : this.get(x, late), this.late)
  }
  get keys() { return this.whole().keys }
  get vals() { return this.whole().vals }
  name(i) { return this.whole().name(i) }
  makeKey() { return this.whole().makeKey() }
}

export const row = vals => new Fn(null, vals)
export function record(pairs) {
  const xs = [...pairs].sort((a, b) => compare(a[0], b[0]))
  return Fn.of(xs.map(x => x[0]), xs.map(x => x[1]))
}
export const needRow = v => {
  const f = needFunction(v).whole()
  return f.keys && f.vals.length ? fail(`I expected a row here, and ${show(v, 60)} is ${what(v)}.`) : f
}

export function show(v, most = Infinity) {
  const s = write(v)
  return s.length > most ? s.slice(0, most) + '…' : s
}
function write(v) {
  if (typeof v === 'number') return String(v)
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'
  if (typeof v === 'string') return JSON.stringify(v)
  if (v instanceof Named) return v.name
  if (v instanceof Endless) return v.label
  if (v instanceof SetV) { try { return '{' + v.list().map(write).join(', ') + '}' } catch { return 'a set' } }
  let f
  try { f = v.whole() } catch { return 'a function' }
  if (!f.keys || !f.vals.length) return '<<' + f.vals.map(write).join(', ') + '>>'
  if (f.shape() === 'record') return '[' + f.keys.map((k, i) => k + ' |-> ' + write(f.vals[i])).join(', ') + ']'
  return '(' + f.keys.map((k, i) => write(k) + ' :> ' + write(f.vals[i])).join(' @@ ') + ')'
}
