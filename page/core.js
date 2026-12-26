// The course without a screen: its texts, what the reader has done, and every command. The page and the command line both use it.
import { filesOf, readHead, readLesson } from './text.js'
import { judge, tell } from './judge.js'
import { answer, tidy } from '../checker/graph.js'
import { explore, prepare, whatever } from '../checker/run.js'
import { plainProse } from './show.js'

export const KEY = 'tla-course-2'
const FIRST = { name: 'My first spec', text: `---- MODULE Counter ----
EXTENDS Integers
VARIABLE n

Init == n = 0

Add == n < 5 /\\ n' = n + 1
Clear == n = 5 /\\ n' = 0

Next == Add \\/ Clear

Promise == n <= 5
====`, set: 'INIT Init\nNEXT Next\nINVARIANT Promise' }
const EMPTY = { name: 'New spec', text: `---- MODULE New ----
EXTENDS Integers
VARIABLE x

Init == x = 0

Next == x' = x

Promise == x = 0
====`, set: 'INIT Init\nNEXT Next\nINVARIANT Promise' }
const LOOK = { theme: ['auto', 'light', 'dark'], size: [16.5, 18.5, 21], motion: [true, false], maths: [true, false] }

const text = (x, most = 200000) => typeof x === 'string' ? x.slice(0, most) : null
const table = (x, keep) => Object.fromEntries(Object.entries(x && typeof x === 'object' && !Array.isArray(x) ? x : {}).map(([k, v]) => [k, keep(v)]).filter(([, v]) => v !== null && v !== undefined))
const list = x => Array.isArray(x) ? x : []
/** A keyboard that means well writes curly quotes, and TLA+ knows only the straight ones. */
const straight = t => t.replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
const whole = n => Number.isInteger(n) && n >= 0 ? n : null

/** Takes what was saved, by this version or by hand, and keeps only what makes sense. */
export function clean(x = {}) {
  const at = list(x.at).map(whole), look = x.look ?? {}
  return {
    v: 2,
    solved: table(x.solved, v => Number.isFinite(v) ? v : null),
    answers: table(x.answers, v => text(v)),
    asked: table(x.asked, whole),
    marks: list(x.marks).filter(m => /^\d+\.\d+$/.test(m)),
    at: at.length === 2 && !at.includes(null) ? at : null,
    read: list(x.read).filter(r => /^[\w-]+$/.test(r)),
    specs: Array.isArray(x.specs) ? x.specs.filter(s => text(s?.id) && text(s.text) !== null).map(s => ({ id: s.id, name: text(s.name, 80) ?? 'Spec', text: text(s.text), set: text(s.set, 5000) ?? '', result: s.result?.head ? { head: String(s.result.head), ok: !!s.result.ok } : null })) : [{ id: 'first', ...FIRST, result: null }],
    look: Object.fromEntries(Object.entries(LOOK).map(([k, all]) => [k, all.includes(look[k]) ? look[k] : k === 'size' ? 18.5 : all[0]])),
    notes: table(x.notes, v => text(v) || null),
  }
}

/** Progress and notes from the course before this one. Its data stays where it was. */
function fromOld(raw) {
  try {
    const x = JSON.parse(raw)
    return { read: Object.keys(x.done).filter(k => x.done[k]), notes: x.notes, look: { theme: x.theme } }
  } catch { return null }
}

function store(box, say) {
  let now, last, held = null // why nothing may be written just now
  let unsaved = [] // changes that found no room; they are made again on top of whatever another tab saves
  const aside = raw => { const had = box.getItem(KEY + '.broken'); box.setItem(KEY + '.broken', had ? `${had}\n${raw}` : raw); box.removeItem(KEY) }
  const read = () => {
    let raw = null
    try { raw = box.getItem(KEY); held = null } catch { say(held = 'off'); return now ?? clean() }
    if (raw === null) return now ?? clean(fromOld(box.getItem('tla-course-v1')) ?? {})
    if (raw === last) return now
    try {
      const x = JSON.parse(raw)
      if (x?.v !== 2) throw 0
      last = raw
      const next = clean(x)
      for (const f of unsaved) f(next)
      return next
    } catch {
      // until the damaged text is safe under another name, nothing is written over it
      try { aside(raw) } catch { held = 'full' }
      say('broken')
      return now ?? clean()
    }
  }
  now = read()
  return {
    get now() { return now },
    /** Another tab may have written since, so the change is made to what is saved now. */
    change(f) {
      const next = structuredClone(read())
      f(next)
      now = next
      const raw = JSON.stringify(next)
      try { if (held) throw 0; box.setItem(KEY, raw); last = raw; unsaved = []; say(null) } catch { unsaved.push(f); say(held ?? 'full') }
    },
    /** Reads what another tab has saved. Gives back true when there was something new. */
    again() { const was = now; now = read(); return now !== was },
  }
}

export function openCourse({ lessons: texts, words, films, chapters }, box) {
  let trouble = null, told = () => { }, before = null, job = null, shown = new Set()
  const heads = texts.map((t, i) => ({ ...readHead(t), id: i + 1 })), full = []
  for (const l of heads) l.opens = heads.filter(o => o.needs.includes(l.id)).map(o => o.id)
  const S = store(box, t => { if (t === null && trouble !== 'full') return; trouble = t })
  const lesson = n => heads[n - 1] && (full[n] ??= { ...readLesson(texts[n - 1], n), opens: heads[n - 1].opens })
  const head = n => { const l = heads[n - 1]; if (!l) throw new Error(`There is no lesson ${n}.`); return l }
  const solvedOne = n => head(n).exercises.every(x => S.now.solved[`${n}/${x}`])
  const solved = () => heads.filter(l => solvedOne(l.id)).map(l => l.id)
  const ready = n => !solvedOne(n) && head(n).needs.every(solvedOne)
  const change = f => { S.change(f); told() }
  const exercise = (n, id) => { const x = (head(n), lesson(n)).blocks.find(b => b.k === 'ex' && b.id === id); if (!x) throw new Error(`Lesson ${n} has no exercise called ${id}.`); return x }
  const spec = id => { const s = S.now.specs.find(s => s.id === id); if (!s) throw new Error(`There is no spec called ${id}.`); return s }
  const missed = () => Object.entries(S.now.asked).flatMap(([k, i]) => { const [n, id] = k.split('/'), q = heads[n - 1] && lesson(+n).blocks.find(b => b.k === 'ask' && b.id === id); return q && !q.options[i]?.right ? [{ lesson: +n, id, ask: plainProse(q.ask) }] : [] })
  const name = t => /-{4,} *MODULE +(\w+)/.exec(t)?.[1]

  // the reader's spec under its own name, and the others next to it so that one can use another
  const filesFor = ({ text, set }) => {
    const s = { text: straight(text), set }, root = name(s.text) ?? 'Spec', files = {}
    for (const o of S.now.specs) if (name(o.text)) files[name(o.text)] ??= straight(o.text)
    files[root] = name(s.text) ? s.text : `---- MODULE Spec ----\n${s.text}\n====`
    return [files, root, s.set]
  }
  const fix = (s, r) => name(s.text) || !r.at || r.module === '.cfg' ? r : { ...r, at: [r.at[0] - 1, ...r.at.slice(1)] }
  const verdict = r => ({ head: { holds: 'It holds', empty: 'Nothing to check', senseless: 'The checker can’t go on', unreadable: 'This can’t be read', unfinished: r.message ? 'Too much to check' : 'Too many states' }[r.verdict] ?? (r.kind === 'stuck' ? 'Stuck' : 'Promise broken'), say: tell(r), ok: r.verdict === 'holds' })

  const does = {
    state: () => ({ lessons: heads.length, solved: solved(), ready: heads.filter(l => ready(l.id)).map(l => l.id), at: S.now.at, marks: S.now.marks, missed: missed(), exercises: Object.keys(S.now.solved), read: S.now.read, specs: S.now.specs.map(({ id, name, result }) => ({ id, name, result })), look: S.now.look, trouble }),
    lessons: () => heads.map(({ id, chapter, title, needs, opens, can, exercises }) => ({ id, chapter: chapters[chapter], title, needs, opens, can, exercises, solved: solvedOne(id), ready: ready(id) })),
    lesson: n => { const { id, title, can, blocks } = (head(n), lesson(+n)); return { id, title, can, exercises: blocks.filter(b => b.k === 'ex').map(x => ({ id: x.id, title: x.title, ask: x.ask.map(plainProse), given: x.given, start: x.start, options: x.pick?.map(o => o.text) })), questions: blocks.filter(b => b.k === 'ask').map(q => ({ id: q.id, ask: plainProse(q.ask), options: q.options.map(o => plainProse(o.text)) })) } },
    answer(n, id, t) {
      t = String(t)
      const x = exercise(+n, id), k = `${n}/${id}`, r = judge(lesson(+n), x, x.pick ? Number(t) : straight(t))
      const ours = r.ok && !x.pick && shown.has(k) && t.replace(/\s/g, '') === x.answer.replace(/\s/g, '')
      change(s => { if (!x.pick) s.answers[k] = t; if (r.ok && !ours) s.solved[k] ??= Date.now() })
      return { ...r, ours, solved: solvedOne(+n) }
    },
    /** Keeps what stands in the box, checked or not. */
    draft(n, id, t) { const { start } = exercise(+n, id), k = `${n}/${id}`; change(s => { if (t === start) delete s.answers[k]; else s.answers[k] = String(t) }) },
    show(n, id) { shown.add(`${n}/${id}`); return exercise(+n, id).answer },
    ask(n, id, i) {
      const q = (head(n), lesson(+n)).blocks.find(b => b.k === 'ask' && b.id === id), o = q?.options[i]
      if (!o) throw new Error(`Lesson ${n} has no answer ${i} to a question called ${id}.`)
      change(s => { s.asked[`${n}/${id}`] = +i })
      return { right: o.right, why: o.why }
    },
    mark(n, p) { head(n); const m = `${n}.${p}`; change(s => { s.marks = s.marks.includes(m) ? s.marks.filter(x => x !== m) : [...s.marks, m] }); return { marks: S.now.marks } },
    stand(n, p) { if (String(S.now.at) !== `${n},${p}`) S.change(s => { s.at = [+n, +p] }) },
    longer(id, on = true) { change(s => { s.read = s.read.filter(x => x !== id).concat(on ? id : []) }); return { read: S.now.read } },
    look(k, v) { if (!LOOK[k]?.includes(v)) throw new Error(`${k} can be ${LOOK[k]?.join(', ') ?? 'nothing'}.`); change(s => { s.look[k] = v }); return S.now.look },
    newSpec(more = {}) { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), names = new Set(S.now.specs.map(s => s.name)); let n = more.name ?? EMPTY.name; for (let i = 2; names.has(n); i++) n = `${more.name ?? EMPTY.name} ${i}`; change(s => { s.specs.push({ id, ...EMPTY, ...more, name: n, result: null }) }); return { id } },
    write(id, more) { spec(id); change(s => { const x = s.specs.find(x => x.id === id); if (x) Object.assign(x, more, 'text' in more || 'set' in more ? { result: null } : {}) }) },
    remove(id) { const x = spec(id), i = S.now.specs.indexOf(x); change(s => { s.specs = s.specs.filter(x => x.id !== id) }); return { spec: x, i } },
    putBack({ spec: x, i }) { change(s => { if (!s.specs.some(y => y.id === x.id)) s.specs.splice(i, 0, x) }) },
    check(t, set = EMPTY.set, more = {}) { const s = { text: t, set }, [files, ...rest] = filesFor(s), r = fix(s, answer({ ...more, ...files }, ...rest, { most: 200000 })); return { ...verdict(r), ...r } },
    search(q) {
      const k = q.toLowerCase().trim(), hit = t => t.toLowerCase().includes(k)
      if (!k) return { lessons: [], words: [], places: [] }
      return {
        lessons: heads.filter(l => hit(l.title) || String(l.id) === k || hit(l.can)).map(l => ({ to: `lesson/${l.id}`, text: `${l.id} ${l.title}` })),
        words: words.filter(w => hit(w.word) || hit(w.also ?? '')).map(w => ({ to: `words/${w.word}`, text: w.word, also: hit(w.word) ? '' : w.also })),
        places: heads.flatMap(l => { let p = 0; return lesson(l.id).blocks.flatMap(b => { if (b.k !== 'p') return []; p++; const t = plainProse(b.text); return hit(t) ? [{ to: `lesson/${l.id}/${p}`, text: cut(t, k), at: `${l.id}.${p}` }] : [] }) }),
      }
    },
    backup: () => JSON.stringify({ course: 'tla-course', saved: new Date().toISOString(), state: S.now }, null, 1),
    /** Says what is in a copy, and changes nothing. The file that the old app kept is added to the work that is here. */
    look_at(raw) {
      const old = fromOld(raw)
      if (old) {
        const { read, notes } = clean(old)
        return { old: true, read: read.length, notes: Object.keys(notes).length, state: { ...S.now, read: [...new Set([...S.now.read, ...read])], notes: { ...notes, ...S.now.notes } } }
      }
      let x = null
      try { x = JSON.parse(raw) } catch { }
      if (x?.course !== 'tla-course' || x.state?.v !== 2) throw new Error('This file is not a copy of this course.')
      const s = clean(x.state)
      return { saved: x.saved, exercises: Object.keys(s.solved).length, specs: s.specs.length, marks: s.marks.length, state: s }
    },
    restore(raw) { const { state, ...found } = does.look_at(raw); before = structuredClone(S.now); change(s => { Object.assign(s, state) }); return found },
    /** Changes places with what was there before, so taking it back twice loses nothing either. */
    undo() { if (!before) return false; const b = before; before = structuredClone(S.now); change(s => { Object.assign(s, b) }); return true },
    forget() { before = structuredClone(S.now); change(s => { Object.assign(s, clean({ look: s.look, specs: s.specs, notes: s.notes })) }) },
  }

  return {
    heads, lesson, chapters, films, words, does, solvedOne, ready, solved, missed,
    word: w => words.find(x => x.word === w),
    get now() { return S.now }, get trouble() { return trouble }, get canUndo() { return !!before },
    calm() { trouble = null }, onchange(f) { told = f }, again: () => S.again(),
    /** Checks a spec in short turns, so the page stays alive. on({ states }) is told how far it is. */
    run(id, on) {
      job?.stop()
      const s = { ...spec(id) }, me = job = { on: true, stop() { me.on = false; if (job === me) job = null } }
      const end = r => {
        me.stop(); r = fix(s, r)
        const v = verdict(r)
        change(x => { const now = x.specs.find(y => y.id === id); if (now && now.text === s.text && now.set === s.set) now.result = { head: v.head, ok: v.ok } })
        on({ done: true, ...v, ...r })
      }
      const model = whatever(() => ({ model: prepare(...filesFor(s)) }))
      if (!model.model) { end(tidy(model)); return me }
      const work = explore(model.model, { most: 2e6, every: 50 })
      const turn = () => {
        if (!me.on) return
        const until = performance.now() + 14
        let step
        const r = whatever(() => { do step = work.next(); while (!step.done && performance.now() < until); return step.done ? step.value : null })
        if (r) return end(tidy(r))
        on({ states: step.value.states }); setTimeout(turn)
      }
      setTimeout(turn)
      return me
    },
  }
}

function cut(t, k) {
  const i = t.toLowerCase().indexOf(k), a = i > 40 ? t.indexOf(' ', i - 36) + 1 : 0
  return (a ? '… ' : '') + (t.length > a + 110 ? t.slice(a, t.lastIndexOf(' ', a + 110)) + ' …' : t.slice(a))
}

/** words.txt and films.txt as data */
export const readWords = t => t.trim().split('\n\n').map(b => { const [word, ...rest] = b.split('\n'); return { word, ...Object.fromEntries(rest.map(x => { const i = x.indexOf(': '); return [x.slice(0, i), x.slice(i + 2)] })) } })
export const readFilms = t => Object.fromEntries(t.trim().split('\n').map(x => { const [id, yt, title, long] = x.split(' | '); return [id, { yt, title, long }] }))
