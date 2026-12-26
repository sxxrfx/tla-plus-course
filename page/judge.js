// Decides whether an answer is right by running it. The page, the command line and the tests all ask here.
import { filesOf } from './text.js'
import { answer, graph } from '../checker/graph.js'
import { DRAWINGS } from './drawings.js'

const limits = x => ({ most: 40000, wants: DRAWINGS[x.draw]?.wants })
const plural = (n, one, many = one + 's') => `${n.toLocaleString('en')} ${n === 1 ? one : many}`

/** One plain sentence about how a check ended. */
export function tell(r) {
  if (r.verdict === 'holds') return r.states ? `It holds in every state. There ${r.states === 1 ? 'is' : 'are'} ${plural(r.states, 'state')}.` : 'It holds.'
  if (r.verdict === 'breaks') {
    if (r.kind === 'stuck') return `Stuck in state ${r.trace.length}. No step is possible there.`
    if (r.kind === 'assume') return 'What the spec takes for granted is false.'
    if (r.kind === 'run') return `${r.name} is broken by a run that never ends.`
    if (r.kind === 'step') return `The step to state ${r.trace.length} breaks ${r.name}.`
    if (!r.trace.length) return `${r.name} is false, whatever the state.`
    return `${r.name} is broken in state ${r.trace.length}.`
  }
  if (r.verdict === 'empty') return r.names?.length ? 'There is no first state, so there is nothing to check.' : 'This spec has no variables and no ASSUME, so there is nothing to check.'
  if (r.verdict === 'senseless') return r.message
  if (r.verdict === 'unfinished') return r.message ?? `Too many states. I stopped after ${plural(r.states, 'state')}, and nobody knows what comes later.`
  return r.message
}

// where a message points, counted in the reader's own lines
function ownLine(lesson, spec, r) {
  const s = lesson.specs[spec], at = r.at?.[0]
  if (!at) return null
  const owner = r.module && r.module !== s.module ? Object.values(lesson.specs).find(x => x.module === r.module) : s
  const gap = owner?.text.split('\n').findIndex(x => x.includes('%%'))
  return gap >= 0 ? at - 1 - gap : null
}

/** { ok, open, head, say, line, run: { spec, trace, loop, kind }, levels }. open: nothing is known yet. levels: how many new states each step reached. */
export function judge(lesson, x, text) {
  if (x.pick) { const o = x.pick[text]; return { ok: !!o?.right, head: o?.right ? 'Yes, that one' : 'No', say: o?.why } }
  if (!text.trim() || text.replace(/\s/g, '') === x.start.replace(/\s/g, '')) return { ok: false, open: true, head: 'Nothing is written yet', say: x.start.includes('==') ? 'Write your answer after the two equals signs.' : 'Write the missing lines.' }
  let good = null
  for (const c of x.cases) {
    const files = filesOf(lesson, c.spec, text), r = answer(...files, limits(x)), rows = text.split('\n').length
    let line = ownLine(lesson, c.spec, r)
    if (!(line >= 1 && line <= rows)) line = null
    if (r.verdict === c.verdict && (!c.kind || r.kind === c.kind || r.name === c.kind)) { if (r.verdict === 'holds') good ??= r; continue }
    const run = r.trace.length ? { spec: c.spec, trace: r.trace, loop: r.loop, kind: r.kind, names: r.names } : null
    if (r.verdict === 'unreadable') return { ok: false, open: true, head: 'This can’t be read yet', say: r.message, line }
    if (r.verdict === 'senseless') return { ok: false, open: true, head: r.trace.length > 1 ? `The checker stops at state ${r.trace.length}` : 'The checker can’t go on', say: r.message, line, run }
    if (r.verdict === 'breaks') return { ok: false, head: r.name === 'Right' ? 'That isn’t it yet' : tell(r), say: c.verdict === 'holds' ? c.say ?? '' : '', run, levels: r.levels }
    return { ok: false, head: r.verdict === 'holds' ? 'It misses a mistake' : tell(r), say: c.say ?? (c.verdict === 'breaks' ? 'This spec is broken on purpose, and your line doesn’t notice.' : '') }
  }
  if (x.same) {
    const d = difference(lesson, x, text)
    if (d) return { ok: false, head: d.head, say: x.same.say ?? 'Follow the run below to its last state.', run: d.run }
  }
  return { ok: true, head: 'It works', say: good?.states > 1 ? `${plural(good.states, 'state')}, and everything holds in each one.` : '', levels: good?.levels }
}

// Walks through our answer's machine and stops at the first state where the reader's machine moves in another way.
// Where the lesson says so, a step that changes nothing makes no difference.
function difference(lesson, x, text) {
  const spec = x.cases[0].spec, get = put => graph(...filesOf(lesson, spec, put), limits(x)), ours = get(x.answer), theirs = get(text)
  const vars = [...ours.names].sort(), name = s => vars.map(v => s.say[v]).join('\n'), at = new Map(theirs.states.map((s, i) => [name(s), i])), from = new Map(ours.starts.map(i => [i, null]))
  const path = i => { const out = []; for (; i !== undefined && i !== null; i = from.get(i)?.i) out.unshift({ ...ours.states[i], step: from.get(i)?.step ?? null }); return out }
  const moves = (g, i) => new Map(g.steps[i].filter(t => !x.stutter || t.to !== i).map(t => [name(g.states[t.to]), t]))
  for (const i of theirs.starts) if (!ours.starts.some(j => name(ours.states[j]) === name(theirs.states[i]))) return { head: 'Your machine can start in a wrong state', run: { spec, trace: [{ ...theirs.states[i], step: null }] } }
  for (const [i] of from) {
    const j = at.get(name(ours.states[i]))
    if (j === undefined) return { head: 'Your machine can’t start here', run: { spec, trace: path(i) } }
    const right = moves(ours, i), mine = moves(theirs, j)
    for (const [k, t] of mine) if (!right.has(k)) return { head: `${t.label} does something it should not`, run: { spec, trace: [...path(i), { ...theirs.states[t.to], step: t.label }] } }
    for (const [k, t] of right) if (!mine.has(k)) return { head: theirs.steps[j].some(s => s.label === t.label) ? `${t.label} should give another result here` : `${t.label} should be possible here, and it isn’t`, run: { spec, trace: path(i) } }
    for (const t of ours.steps[i]) if (!from.has(t.to)) from.set(t.to, { i, step: t.label })
  }
  return null
}
