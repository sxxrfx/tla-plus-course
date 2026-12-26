// Promises about whole runs. The promise is turned round: is there a run, fair to every action that asks
// for fairness, that breaks it? Such a run is found as a walk into a loop.

// pushes every "not" down to the smallest parts, and turns fairness into always and in the end
function tidy(f, not = false) {
  switch (f.k) {
    case 'not': return tidy(f.f, !not)
    case 'atom': return { k: 'atom', test: f.test, step: f.step, not }
    case 'and': case 'or': return { k: (f.k === 'and') !== not ? 'and' : 'or', fs: f.fs.map(g => tidy(g, not)) }
    case 'always': case 'finally': return { k: (f.k === 'always') !== not ? 'always' : 'finally', f: tidy(f.f, not) }
    case 'fair': return tidy(spell(f), not)
  }
  throw new Error(`unknown formula ${f.k}`)
}
function spell(f) {
  const on = { k: 'atom', test: s => f.on(s), step: false }, took = { k: 'atom', test: f.took, step: true }
  const often = g => ({ k: 'always', f: { k: 'finally', f: g } })
  return f.strong ? { k: 'or', fs: [{ k: 'not', f: often(on) }, often(took)] } : often({ k: 'or', fs: [{ k: 'not', f: on }, took] })
}

const under = f => f.f ? [f.f] : f.fs ?? []
// "again and again" and "from some point on" ask nothing of the first state alone, and neither does fairness.
// Inside another promise about the run they do, because there TLC follows them state by state.
const flat = f => f.k === 'atom' || !!f.fs?.every(flat)
const patient = f => (f.k === 'always' || f.k === 'finally') && ['always', 'finally'].includes(f.f.k) && f.f.k !== f.k && flat(f.f.f)
const atStart = (f, top = true) => f.k === 'atom' ? f.step ? [] : [f] : top && patient(f) ? [] : under(f).flatMap(g => atStart(g, top && !!f.fs))

const atomsOf = (f, out = []) => { if (f.k === 'atom') out.push(f); f.fs?.forEach(g => atomsOf(g, out)); if (f.f) atomsOf(f.f, out); return out }

// Works out every small part of the promises while the states are being found, so a part without a value is
// noticed in the state where it happens. steps[i] lists i itself first, because standing still is always allowed.
export class Watch {
  constructor(formulas, fair) {
    this.states = []; this.steps = []
    this.fair = fair
    this.asks = fair.map(f => ({ on: { test: s => f.on(s), step: false }, took: { test: f.took, step: true }, strong: f.strong }))
    this.promises = formulas.map(formula => ({ formula, top: tidy({ k: 'not', f: formula }) }))
    this.atoms = [...this.asks.flatMap(f => [f.on, f.took]), ...this.promises.flatMap(p => atomsOf(p.top))]
    for (const a of this.atoms) a.seen = []
  }
  // a start must give every part of the promises a value before anything moves
  look(s) { for (const p of this.promises) for (const a of p.first ??= atStart(p.top)) a.test(s) }
  see(i, next) {
    const s = this.states[i], steps = this.steps[i] = [...new Set([i, ...next])]
    for (const a of this.atoms) a.seen[i] = a.step ? steps.map(j => a.test(s, this.states[j])) : a.test(s)
  }
}

// The walk into a loop that breaks this promise, or null when there is none.
export function* liveness(watch, { formula, top }, starts) {
  const { states, steps, asks, fair } = watch, weak = asks.filter(f => !f.strong), strong = asks.filter(f => f.strong)
  // number every part of the formula, so a set of duties is a sorted list of numbers
  const parts = [], number = f => { f.id = parts.push(f) - 1; f.fs?.forEach(number); if (f.f) number(f.f); return f }
  number(top)
  const waits = parts.filter(f => f.k === 'finally').map(f => f.id)

  const duties = [], dutyIds = new Map()
  const duty = ids => {
    const sorted = [...new Set(ids)].sort((a, b) => a - b), k = sorted.join()
    if (!dutyIds.has(k)) dutyIds.set(k, duties.push({ ids: sorted, ways: null }) - 1)
    return dutyIds.get(k)
  }
  // all the ways to meet a set of duties now, and what each way leaves for the next state
  const ways = d => d.ways ??= (() => {
    const out = []
    const go = (todo, done, tests, next, late) => {
      if (!todo.length) { out.push({ now: tests.filter(f => !f.step), then: tests.filter(f => f.step), next: duty(next), late }); return }
      const [id, ...rest] = todo
      if (done.has(id)) return go(rest, done, tests, next, late)
      const f = parts[id], seen = new Set(done).add(id)
      if (f.k === 'atom') go(rest, seen, [...tests, f], next, late)
      else if (f.k === 'and') go([...f.fs.map(g => g.id), ...rest], seen, tests, next, late)
      else if (f.k === 'or') for (const g of f.fs) go([g.id, ...rest], seen, tests, next, late)
      else if (f.k === 'always') go([f.f.id, ...rest], seen, tests, [...next, id], late)
      else { go([f.f.id, ...rest], seen, tests, next, late); go(rest, seen, tests, [...next, id], [...late, id]) }
    }
    go(d.ids, new Set(), [], [], [])
    return out
  })()

  const nodes = [], ids = new Map(), out = [], from = []
  const node = (i, d, parent) => {
    const k = i + d * states.length
    let n = ids.get(k)
    if (n === undefined) { ids.set(k, n = nodes.push({ i, d }) - 1); out.push(null); from.push(parent) }
    return n
  }
  const start = duty([top.id])
  for (const i of starts) node(i, start, -1)
  for (let n = 0; n < nodes.length; n++) {
    if (n % 500 === 499) yield { states: states.length, waiting: nodes.length - n }
    const { i, d } = nodes[n], list = out[n] = [], next = steps[i]
    for (const w of ways(duties[d])) {
      if (!w.now.every(f => f.seen[i] !== f.not)) continue
      for (let e = 0; e < next.length; e++) if (w.then.every(f => f.seen[i][e] !== f.not)) list.push({ to: node(next[e], w.next, n), e, late: w.late })
    }
  }

  const on = (f, n) => f.on.seen[nodes[n].i], took = (f, n, e) => f.took.seen[nodes[n].i][e.e]
  const good = members => {
    const inside = new Set(members), wanted = []
    const edge = pick => {
      for (const n of members) for (const e of out[n]) if (inside.has(e.to) && pick(n, e)) return [n, e.to]
      return null
    }
    if (!edge(() => true)) return null
    for (const id of waits) { const x = edge((n, e) => !e.late.includes(id)); if (!x) return null; wanted.push(x) }
    for (const f of weak) { const x = edge((n, e) => !on(f, n) || took(f, n, e)); if (!x) return null; wanted.push(x) }
    for (const f of strong) {
      const x = edge((n, e) => took(f, n, e))
      if (x) { wanted.push(x); continue }
      const off = members.filter(n => !on(f, n))
      if (off.length === members.length) continue
      for (const part of components(off, out)) { const found = good(part); if (found) return found }
      return null
    }
    if (!wanted.length) wanted.push(edge(() => true))
    return { members, wanted }
  }

  let best = null
  for (const part of components(nodes.map((_, n) => n), out)) {
    const found = good(part)
    if (!found) continue
    const entry = Math.min(...found.members)
    if (!best || entry < best.entry) best = { ...found, entry }
  }
  if (!best) return null

  const lead = []
  for (let n = best.entry; n >= 0; n = from[n]) lead.unshift(n)
  const inside = new Set(best.members), round = []
  const walk = (a, b) => {
    if (a === b) return
    const prev = new Map([[a, -1]]), queue = [a]
    for (const n of queue) {
      if (n === b) break
      for (const e of out[n]) if (inside.has(e.to) && !prev.has(e.to)) { prev.set(e.to, n); queue.push(e.to) }
    }
    const steps = []
    for (let n = b; n !== a; n = prev.get(n)) steps.unshift(n)
    round.push(...steps)
  }
  let at = best.entry
  for (const [a, b] of best.wanted) { walk(at, a); round.push(b); at = b }
  walk(at, best.entry)
  round.pop()
  const run = { lead: lead.slice(0, -1).map(n => nodes[n].i), round: [best.entry, ...round].map(n => nodes[n].i) }
  const breaks = confirm(formula, fair, states)
  if (!breaks(run)) throw new Error('the checker found a run and then could not confirm it')
  const asked = [...waits.map(id => (n, e) => !e.late.includes(id)), ...weak.map(f => (n, e) => !on(f, n) || took(f, n, e))]
  const short = shorten(tightest({ nodes, out, from, strong, on, took, asked, breaks }, run.lead.length + run.round.length) ?? run, breaks)
  return shortest(starts, steps, short.lead.length + short.round.length, breaks) ?? short
}

// The shortest walk into a loop that meets everything asked for. From every place, the near ones first, it goes out
// until it is back in the same state, and remembers what has been met on the way. A strongly fair action is met by
// taking it, or by a loop in which it is never possible. After too many steps it is content with the best one so far.
function tightest({ nodes, out, from, strong, on, took, asked, breaks }, most) {
  const deep = []
  from.forEach((p, n) => deep.push(p < 0 ? 0 : deep[p] + 1))
  let best = null, steps = 3e6, reads = 3000
  if (asked.length + strong.length > 12) return null
  for (let never = 0; never < 1 << strong.length; never++) {
    const shut = strong.filter((_, i) => never >> i & 1), wants = [...asked, ...strong.filter((_, i) => !(never >> i & 1)).map(f => (n, e) => took(f, n, e))]
    const bits = wants.length, full = (1 << bits) - 1, inside = nodes.map((_, n) => !shut.some(f => on(f, n)))
    if (nodes.length << bits > 4e6) continue
    const edges = [], seen = new Int32Array(nodes.length << bits)
    const edgesOf = n => edges[n] ??= out[n].filter(e => inside[e.to]).map(e => ({ to: e.to, met: wants.reduce((m, want, i) => want(n, e) ? m | 1 << i : m, 0) }))
    for (let v = 0; v < nodes.length && deep[v] + 1 < most && steps > 0 && reads > 0; v++) {
      if (!inside[v]) continue
      const at = [v << bits], back = [-1], lead = []
      for (let n = from[v]; n >= 0; n = from[n]) lead.unshift(nodes[n].i)
      let more = true
      for (let q = 0, far = 1, edge = 1; more && q < at.length && deep[v] + far < most && steps > 0; q++) {
        for (const e of edgesOf(at[q] >> bits)) {
          steps--
          const met = at[q] & full | e.met, k = e.to << bits | met
          if (met === full && nodes[e.to].i === nodes[v].i && reads-- > 0) {
            const round = []
            for (let p = q; p >= 0; p = back[p]) round.unshift(nodes[at[p] >> bits].i)
            if (breaks({ lead, round })) { best = { lead, round }; most = lead.length + round.length; more = false; break }
          }
          if (seen[k] !== v + 1) { seen[k] = v + 1; at.push(k); back.push(q) }
        }
        if (q + 1 === edge) { far++; edge = at.length }
      }
    }
  }
  return best
}

// Tries every run up to this length, the short ones first, and gives up when there are too many.
function shortest(starts, steps, most, breaks) {
  let tries = 3000
  const longer = (path, n) => {
    const last = path.at(-1)
    if (path.length < n) { for (const j of steps[last]) if (j !== last && tries > 0) { const found = longer([...path, j], n); if (found) return found } return null }
    for (let k = n - 1; k >= 0; k--) if ((k === n - 1 || steps[last].includes(path[k])) && tries-- > 0) { const run = { lead: path.slice(0, k), round: path.slice(k) }; if (breaks(run)) return run }
    return null
  }
  for (let n = 1; n <= most && tries > 0; n++) for (const i of starts) { const found = longer([i], n); if (found) return found }
  return null
}

// Leaves out standing still, detours and turns that the run doesn't need. After each cut the run is read again.
function shorten(run, breaks) {
  for (let tries = 2000; ;) {
    const { lead, round } = run, all = [...lead, ...round], n = all.length, at = lead.length, cuts = []
    for (let p = at; p < n; p++) if (round.length > 1) cuts.push({ lead: all.slice(0, p), round: [all[p]] })
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (all[p] !== all[q]) continue
      if (q < at) cuts.push({ lead: [...all.slice(0, p), ...all.slice(q, at)], round })
      else if (p < at) cuts.push({ lead: all.slice(0, p), round: [...all.slice(q), ...all.slice(at, q)] })
      else cuts.push({ lead, round: [...all.slice(at, p), ...all.slice(q)] }, { lead: all.slice(0, p), round: all.slice(p, q) })
    }
    const size = r => r.lead.length + r.round.length
    const better = cuts.filter(r => size(r) < n).sort((a, b) => size(a) - size(b)).find(r => tries-- > 0 && breaks(r))
    if (!better) return run
    run = better
  }
}

function components(members, out) {
  const inside = new Set(members), index = new Map(), low = new Map(), on = new Set(), stack = [], found = []
  let count = 0
  for (const root of members) {
    if (index.has(root)) continue
    const work = [[root, 0]]
    while (work.length) {
      const top = work.at(-1), [n] = top
      if (top[1] === 0) { index.set(n, count); low.set(n, count++); stack.push(n); on.add(n) }
      const next = out[n]
      let deeper = false
      while (top[1] < next.length) {
        const m = next[top[1]++].to
        if (!inside.has(m)) continue
        if (!index.has(m)) { work.push([m, 0]); deeper = true; break }
        if (on.has(m)) low.set(n, Math.min(low.get(n), index.get(m)))
      }
      if (deeper) continue
      if (low.get(n) === index.get(n)) {
        const part = []
        let m
        do { m = stack.pop(); on.delete(m); part.push(m) } while (m !== n)
        found.push(part)
      }
      work.pop()
      if (work.length) { const up = work.at(-1)[0]; low.set(up, Math.min(low.get(up), low.get(n))) }
    }
  }
  return found
}

// reads the promise again on a run, straight from its meaning, before anyone is told about it
const confirm = (formula, fair, states) => ({ lead, round }) => {
  const all = [...lead, ...round], n = all.length, next = p => p + 1 < n ? p + 1 : lead.length
  const value = f => {
    switch (f.k) {
      case 'atom': return all.map((i, p) => f.test(states[i], states[all[next(p)]]))
      case 'not': return value(f.f).map(x => !x)
      case 'and': { const xs = f.fs.map(value); return all.map((_, p) => xs.every(x => x[p])) }
      case 'or': { const xs = f.fs.map(value); return all.map((_, p) => xs.some(x => x[p])) }
      case 'fair': return value(spell(f))
      case 'always': case 'finally': {
        const x = value(f.f), some = f.k === 'finally', later = p => some ? x.slice(p).some(Boolean) : x.slice(p).every(Boolean)
        return all.map((_, p) => p < lead.length ? later(p) : later(lead.length))
      }
    }
  }
  return !value(formula)[0] && fair.every(f => value(f)[0])
}
