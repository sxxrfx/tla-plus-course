// Runs a spec: visits every state it can reach, in order of distance from the start, and tests every promise.
import { Unreadable } from './read.js'
import { load, trail, tem, inTurn, STARTING } from './mean.js'
import * as V from './value.js'
import { liveness, Watch } from './live.js'

const { Broken, TooBig } = V

export const stateKey = s => { let k = ''; for (const v of s) k += V.key(v) + ','; return k }

const need = (found, set, what) => { if (!found) throw new Unreadable(`The settings ask for ${set.name}, and the spec has no ${what} with that name.`, set.at); return found }

// everything the settings ask for, ready to run
export function prepare(files, root, settingsText) {
  try { return build(files, root, settingsText) } catch (x) {
    // a PlusCal program defines nothing until it is translated, so that is the thing to say, and not which name is missing
    const text = files[root] ?? '', i = text.search(/--(fair\s+)?algorithm\b/)
    if (!(x instanceof Unreadable) || i < 0 || text.includes('BEGIN TRANSLATION')) throw x
    throw new Unreadable('This is a PlusCal program, and I can’t translate those. Let the full TLA+ tools write the translation into the file, and I can check that.', [text.slice(0, i).split('\n').length, 1], true)
  }
}
function build(files, root, settingsText) {
  const { world, scope, settings } = load(files, root, settingsText), top = Object.assign([1, 1, 1, 1], { settings: true })
  const names = world.variables, n = names.length
  const find = (set, what, most) => {
    const entry = need(scope.names.get(set.name), set, what)
    if (entry.kind !== 'define' || entry.params.length) throw new Unreadable(`${set.name} can’t be used here.`, set.at)
    if (entry.level > most) throw new Unreadable(`${set.name} speaks about ${entry.level === 3 ? 'a whole run' : 'a step'}, and this setting needs something about ${most === 1 ? 'one state' : 'one step'}.`, set.at)
    return { code: entry.code, e: null, name: set.name, at: entry.at, module: entry.module }
  }
  const inside = (p, f) => { try { return f() } catch (x) { if (x instanceof Unreadable) x.module ??= p.module; throw x } }
  const model = {
    world, scope, settings, names, notes: new Set(world.notes), init: [], next: [], fair: [],
    invariants: settings.invariants.map(x => find(x, 'definition', 1)).map(p => ({ ...p, constant: !p.code.says })), constraints: settings.constraints.map(x => find(x, 'definition', 1)),
    starts: [], steps: [], runs: [],
  }
  if (settings.spec) {
    if (settings.init || settings.next) throw new Unreadable('Give either SPECIFICATION, or INIT and NEXT.', settings.spec.at)
    const spec = find(settings.spec, 'definition', 3)
    inside(spec, () => takeApart(spec.code, null, (code, e) => {
      if (code.level < 2) return model.init.push({ code, e })
      if (code.always?.level === 2) return takeStep(code.always, e, (a, v, x) => { covers(v, x, names, code.at); model.next.push({ code: a, e: x }) })
      if (code.fair) return model.fair.push(tem(code, e))
      throw new Unreadable('I can read Init, [][Next]_vars and fairness in a spec, but not this part.', code.at, true)
    }))
    if (model.next.length !== 1) inside(spec, () => { throw new Unreadable(model.next.length ? 'This spec has more than one [][Next]_vars. I can only follow one.' : 'This spec never says what a step is. It needs [][Next]_vars.', spec.at, model.next.length > 1) })
  } else if (!settings.init && !settings.next && !n) {
    model.still = true
    return model
  } else {
    if (!settings.init || !settings.next) throw new Unreadable('The settings need SPECIFICATION, or both INIT and NEXT.', top)
    model.init.push(find(settings.init, 'definition', 1))
    model.next.push(find(settings.next, 'definition', 2))
    model.top = settings.next.name
  }
  if (!n) throw new Unreadable('This spec has no variables, so it has no states.', [1, 1, 1, 1])
  for (const set of settings.properties) {
    const p = find(set, 'definition', 3)
    inside(p, () => takeApart(p.code, null, (code, e) => {
      const named = { code, e, name: p.name, at: p.at, module: p.module }
      if (!p.code.says) return model.invariants.push({ ...named, constant: true })
      if (code.says < 2) return model.starts.push(named)
      if (code.says === 2) throw new Unreadable(`${p.name} speaks about one step. As a promise it needs [][…]_vars around it.`, p.at)
      if (code.always && code.always.level < 2) return model.invariants.push({ ...named, code: code.always })
      if (code.always?.level === 2) return model.steps.push({ ...named, code: code.always })
      return model.runs.push({ ...named, formula: tem(code, e) })
    }))
  }
  return model
}

// splits a formula at its ands, looking through names and brackets
function takeApart(code, e, leaf) {
  if (code.level > 1 && code.parts && !code.box && !code.angle) for (const [c, x] of code.parts(e)) takeApart(c, x, leaf)
  else leaf(code, e)
}
function takeStep(code, e, found) {
  while (code.box === true) [[code, e]] = code.parts(e)
  if (!code.box) throw new Unreadable('I expected [Next]_vars after [].', code.at, true)
  found(code.box.a, code.box.v, e)
}
function covers(v, e, names, at) {
  const has = v.vars?.(e)
  if (!has) throw new Unreadable('After the underscore I can only read a list of variables.', at, true)
  const missing = names.filter((_, i) => !has.includes(i))
  if (missing.length) throw new Unreadable(`The list after the underscore leaves out ${missing.join(' and ')}. A step could then change ${missing.length > 1 ? 'them' : 'it'} to anything at all, and I can’t follow that.`, at, true)
}

const yes = ({ code, e }, s, t = null) => {
  const v = code.ev(e, s, t)
  if (typeof v === 'boolean') return v
  throw new Broken(`I expected TRUE or FALSE here, and found ${V.show(v, 60)}.`, code.at)
}

const known = p => { try { return yes(p, null) } catch (x) { if (x instanceof Broken) return null; throw x } }

// found is told each state as soon as it is made, as in TLC: a promise broken by one state comes before trouble in a later one.
// When found gives something back, the search ends there and gives it back too.
function eachFirst(model, found) {
  const s = Array(model.names.length).fill(undefined)
  let end = null
  trail.length = 0
  inTurn(model.init, s, STARTING, () => {
    whole(s, model, 'The start gives no value to')
    return !!(end = found(s.slice()) ?? null)
  }, (p, k) => p.code.go(p.e, s, STARTING, k), p => yes(p, s, STARTING))
  return end
}
export const firstStates = model => { const out = []; eachFirst(model, s => { out.push(s) }); return out }

function whole(s, model, message) {
  const open = model.names.filter((_, i) => s[i] === undefined)
  if (open.length) throw Object.assign(new Broken(`${message} ${open.join(' and ')}.`, trail.at(-1)?.at ?? model.next[0].code.at), { missing: open })
}

// what the reader is told about the step just made: its action, or the line of the choice.
// A definition that only offers a choice of other actions isn't the action itself. TLC names steps the same way.
function via(top = null) {
  const steps = trail.filter(x => x.step), named = steps.find(x => !x.choice()) ?? steps.at(-1), last = trail.at(-1)
  if (!named) return { name: top, args: [], at: last?.at ?? null }
  let values = []
  try { values = named.slots().map(v => v.get ? v.get(named.s, null) : v).filter(v => !v?.env) } catch { values = [] }
  return { name: named.name, args: values.map(v => V.show(v, 40)), values, at: named.at, module: named.module }
}

function eachNext(model, s, found) {
  const t = Array(model.names.length).fill(undefined), { code, e } = model.next[0]
  let end = null
  trail.length = 0
  code.go(e, s, t, () => {
    whole(t, model, 'This step gives no next value to')
    return !!(end = found(t.slice(), via(model.top)) ?? null)
  })
  return end
}
export const nextStates = (model, s) => { const out = []; eachNext(model, s, (state, via) => { out.push({ state, via }) }); return out }

// A generator, so the page can draw between slices of work. It gives back the finished result.
export function* explore(model, { most = Infinity, every = 200 } = {}) {
  // a promise with no variable in it is settled before anything moves
  for (const p of model.invariants) if (p.constant) {
    let v = true
    try { v = p.code.ev(p.e, null, null) } catch (x) { if (!(x instanceof Broken)) throw x }
    if (v === false) return { verdict: 'breaks', kind: 'invariant', name: p.name, at: p.at, module: p.module, states: 0, trace: [] }
    if (v !== true) return { verdict: 'senseless', message: `${p.name} is ${V.show(v, 60)}. A promise must be TRUE or FALSE.`, at: p.at, module: p.module, states: 0, trace: [] }
  }
  for (const c of model.constraints) if (!c.code.level && known(c) === false) return { verdict: 'senseless', message: `${c.name} is never true, so this limit shuts out every state.`, at: c.at, states: 0, trace: [] }
  for (const a of model.world.assumes) {
    if (!yes(a)) return { verdict: 'breaks', kind: 'assume', name: a.name, at: a.at, states: 0, trace: [] }
  }
  if (model.still) return { verdict: model.world.assumes.length || model.invariants.length ? 'holds' : 'empty', states: 0, trace: [] }
  const states = [], parents = [], vias = [], depth = [], seen = new Map()
  const watch = model.runs.length ? new Watch(model.runs.map(p => p.formula), model.fair) : null
  if (watch) watch.states = states
  let made = 0
  const path = i => { const out = []; for (; i >= 0; i = parents[i]) out.unshift({ state: states[i], via: vias[i] }); return out }
  // how many of the states are how many steps from the start
  const levels = () => { const n = []; for (const d of depth) n[d] = (n[d] ?? 0) + 1; return n }
  const result = more => ({ names: model.names, states: states.length, made, depth: depth.length ? depth.at(-1) + 1 : 0, levels: levels(), ...more })
  const fail = (kind, p, trace) => result({ verdict: 'breaks', kind, name: p?.name ?? null, at: p?.at ?? null, module: p?.module, trace })
  const inside = s => model.constraints.every(c => yes(c, s))
  const add = (s, k, parent, v) => {
    const i = states.push(s) - 1
    seen.set(k, i); parents.push(parent); vias.push(v); depth.push(parent < 0 ? 0 : depth[parent] + 1)
    return i
  }
  let where = []
  try {
    const early = eachFirst(model, s => {
      made++
      const k = stateKey(s)
      if (seen.has(k)) return
      where = [{ state: s, via: null }]
      const kept = inside(s)
      if (kept) add(s, k, -1, null)
      for (const p of model.invariants) if (!yes(p, s)) return fail('invariant', p, where)
      for (const p of model.starts) if (!yes(p, s)) return fail('start', p, where)
      if (kept) watch?.look(s)
      where = []
    })
    if (early) return early
    const starts = states.map((_, i) => i)
    if (!made) return result({ verdict: 'empty', trace: [] })
    for (let i = 0; i < states.length; i++) {
      if (i % every === every - 1) yield { states: states.length, waiting: states.length - i }
      if (states.length > most) return result({ verdict: 'unfinished', trace: [] })
      where = i
      const s = states[i], next = []
      let steps = 0
      const end = eachNext(model, s, (t, v) => {
        made++; steps++
        const k = stateKey(t)
        let j = seen.get(k)
        where = [i, t, v]
        const fresh = j === undefined
        if (fresh && inside(t)) j = add(t, k, i, v)
        if (fresh) for (const p of model.invariants) if (!yes(p, t)) return fail('invariant', p, [...path(i), { state: t, via: v }])
        for (const p of model.steps) if (!yes(p, s, t)) return fail('step', p, [...path(i), { state: t, via: v }])
        if (j !== undefined) next.push(j)
        where = i
      })
      if (end) return end
      if (!steps && model.settings.deadlock) return fail('stuck', null, path(i))
      watch?.see(i, next)
    }
    where = null
    let bad = null, broken = null
    for (const [n, p] of model.runs.entries()) {
      const run = yield* liveness(watch, watch.promises[n], starts)
      if (run && (!bad || run.lead.length + run.round.length < bad.lead.length + bad.round.length)) { bad = run; broken = p }
    }
    if (bad) {
      const trace = [...bad.lead, ...bad.round].map(j => ({ state: states[j], via: null }))
      for (let j = 1; j < trace.length; j++) trace[j].via = nameStep(model, trace[j - 1].state, trace[j].state)
      return result({ verdict: 'breaks', kind: 'run', name: broken.name, at: broken.at, module: broken.module, trace, loop: bad.lead.length })
    }
  } catch (x) {
    if (!(x instanceof Broken)) throw x
    const trace = Array.isArray(where) ? typeof where[0] === 'number' ? [...path(where[0]), { state: where[1], via: where[2] }] : where : typeof where === 'number' ? path(where) : []
    return result({ verdict: 'senseless', message: x.message, at: x.at, module: x.module, trace })
  }
  return result({ verdict: 'holds', trace: [] })
}

function nameStep(model, s, t) {
  const k = stateKey(t)
  return nextStates(model, s).find(x => stateKey(x.state) === k)?.via ?? { name: null, args: [], at: null, still: true }
}

// Run to the end in one go. Every answer is one of:
//   holds, breaks, empty (no first state), senseless (a line has no value), unreadable, unfinished (too big, or too deep)
export function check(files, root, settings, options) {
  return whatever(() => {
    const work = explore(prepare(files, root, settings), options)
    for (;;) { const step = work.next(); if (step.done) return step.value }
  })
}

/** Stands where the name of a module does, for trouble in the settings. No module can have this name. */
export const SETTINGS = '.cfg'
export function whatever(f) {
  try { return f() } catch (x) { return trouble(x) }
}
export function trouble(x) {
  const module = x.at?.settings ? SETTINGS : x.module
  if (x instanceof Unreadable) return { verdict: 'unreadable', message: x.message, at: x.at, module, unsupported: x.unsupported, states: 0, trace: [] }
  if (x instanceof Broken) return { verdict: 'senseless', message: x.message, at: x.at, module, states: 0, trace: [] }
  if (x instanceof TooBig) return { verdict: 'unfinished', message: x.message, states: 0, trace: [] }
  // No room for more calls. TLC may have some left, so this says nothing about the spec. Firefox has a name of its own for it.
  if (x instanceof RangeError || x.name === 'InternalError') return { verdict: 'unfinished', message: 'Something here gets too deep or too big for me, so I can’t say if it holds. Maybe a definition calls itself without end, or a value keeps growing.', states: 0, trace: [] }
  throw x
}
