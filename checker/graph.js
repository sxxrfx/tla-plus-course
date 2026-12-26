// Everything a small spec can do, as plain data for the drawings: its states, its steps, and why a step can't happen.
import * as V from './value.js'
import { phrase } from './mean.js'
import { explore, firstStates, nextStates, prepare, stateKey, trouble, whatever } from './run.js'

// a value the way a drawing wants it: sets and rows as lists, functions as objects
export function easy(v) {
  if (typeof v !== 'object') return v
  if (v instanceof V.Named) return v.name
  if (v instanceof V.SetV) return v.list().map(easy)
  const f = v.whole()
  return f.keys ? Object.fromEntries(f.keys.map((k, i) => [typeof k === 'object' ? V.show(k) : k, easy(f.vals[i])])) : f.vals.map(easy)
}

export const picture = (model, s) => ({
  see: Object.fromEntries(model.names.map((n, i) => [n, easy(s[i])])),
  say: Object.fromEntries(model.names.map((n, i) => [n, V.show(s[i])])),
})
// definitions a drawing asks for by name, worked out in one state
function extra(model, s, wants) {
  const out = {}
  for (const n of wants) {
    const d = model.scope.names.get(n)
    if (d?.kind === 'define' && !d.params.length && d.level < 2) try { out[n] = easy(d.code.ev(null, s, null)) } catch { }
  }
  return out
}
export const label = via => !via?.name ? 'Step' : via.args.length ? `${via.name}(${via.args.map(a => a.replace(/^"(.*)"$/, '$1')).join(', ')})` : via.name

// the first line of an action that says no in this state
function refusal(code, e, s) {
  if (code.level > 1) {
    for (const [c, x] of code.parts?.(e) ?? []) { const at = refusal(c, x, s); if (at) return at }
    return null
  }
  return code.ev(e, s, null) === false ? code.at : null
}

/** Gives { names, states: [{ see, say, bad }], starts, steps: [[{ label, name, at, to }]], actions, whole }. wants: definitions to work out in each state. */
export function graph(files, root, settings, { most = 3000, wants = [] } = {}) {
  const model = prepare(files, root, settings), found = new Map(), raw = [], states = [], steps = [], actions = new Map()
  const inside = s => model.constraints.every(c => c.code.ev(c.e, s, null) === true)
  const add = s => {
    const k = stateKey(s)
    if (!found.has(k)) {
      found.set(k, raw.length); raw.push(s)
      const broken = model.invariants.find(p => p.code.ev(p.e, s, null) !== true)
      const p = picture(model, s)
      states.push({ see: { ...p.see, ...extra(model, s, wants) }, say: p.say, bad: broken?.name ?? null })
    }
    return found.get(k)
  }
  const starts = firstStates(model).filter(inside).map(add)
  for (let i = 0; i < raw.length && raw.length <= most; i++) {
    const out = new Map()
    for (const { state, via } of nextStates(model, raw[i])) {
      if (!inside(state)) continue
      const to = add(state), l = label(via), k = l + ' ' + to
      if (!actions.has(l)) actions.set(l, { label: l, name: via.name, args: via.args, at: via.at, values: via.values })
      if (!out.has(k)) out.set(k, { label: l, name: via.name, at: via.at, to })
    }
    steps.push([...out.values()])
  }
  const refused = raw.map((s, i) => {
    const can = new Set(steps[i]?.map(x => x.label)), no = {}
    for (const a of actions.values()) if (!can.has(a.label)) {
      const entry = model.scope.names.get(a.name)
      let e = null, at = null
      for (const v of a.values ?? []) e = { v, up: e }
      try { at = entry && refusal(entry.code, e, s) } catch { at = null }
      no[a.label] = at
    }
    return no
  })
  return {
    names: model.names, states, starts, steps, refused, whole: raw.length <= most,
    actions: [...actions.values()].sort((a, b) => (a.at?.[0] ?? 0) - (b.at?.[0] ?? 0)).map(({ values, ...a }) => a),
    promises: [...model.invariants, ...model.starts, ...model.steps, ...model.runs].map((p, i) => ({ name: p.name, at: p.at, state: i < model.invariants.length })),
  }
}

/** What an expression is worth, on its own or in a state the spec can reach. */
export function worth(files, root, settings, text, at = null) {
  try {
    const model = prepare(files, root, settings), code = phrase(model.scope, text)
    if (code.level > 1) return { trouble: 'This speaks about a step or a run. I need something about one state.' }
    if (code.level === 1 && !at) return { trouble: 'This speaks about a variable, and there is no state here to look in.' }
    const s = at && firstStates(model)[0]
    return { value: V.show(code.ev(null, s, null), 200) }
  } catch (x) { return { trouble: trouble(x).message } }
}

/** The whole answer to a check, with every state of the failing run as plain data. */
export const answer = (files, root, settings, { wants, ...limits } = {}) => {
  let model
  const r = whatever(() => { model = prepare(files, root, settings); const work = explore(model, limits); for (;;) { const step = work.next(); if (step.done) return step.value } })
  return tidy(r, model, wants)
}
export const tidy = (r, model, wants = []) => ({ ...r, trace: r.trace.map(({ state, via }) => {
  const known = state.map(v => v !== undefined), only = (_, i) => known[i], p = picture({ names: r.names.filter(only) }, state.filter(only))
  return { see: { ...p.see, ...known.every(Boolean) && extra(model, state, wants) }, say: p.say, step: via ? via.still ? 'Nothing changes' : label(via) : null, name: via?.name ?? null, at: via?.at ?? null }
}) })
