// Mistakes somebody could make, spread over the whole course. Every one of them must be noticed by the tests.
//   node test/faults.mjs [WORDS or PART] [2/4]     plants them one after another and tells which check noticed. With 2/4 only the second quarter of them
import { execFile } from 'node:child_process'
import path from 'node:path'
import { promisify } from 'node:util'

const checker = (file, what, from, to) => ({ part: 'checker', file: 'checker/' + file, what, from, to })
const work = (what, from, to, file = 'page/core.js') => ({ part: 'work', file, what, from, to })
const command = (what, from, to) => work(what, from, to, 'tools/command.mjs')
const course = (file, what, from, to) => ({ part: 'course', file, what, from, to })
const app = (file, what, from, to) => ({ part: 'app', file, what, from, to })
export const FAULTS = [
  checker('run.js', 'the first states are not tested', "for (const p of model.invariants) if (!yes(p, s)) return fail('invariant', p, where)", ''),
  checker('run.js', 'later states are not tested', 'if (fresh) for (const p of model.invariants)', 'if (false) for (const p of model.invariants)'),
  checker('run.js', 'being stuck is not noticed', 'if (!steps && model.settings.deadlock)', 'if (false)'),
  checker('run.js', 'a promise about steps is tested only on steps to new states', 'for (const p of model.steps) if', 'if (fresh) for (const p of model.steps) if'),
  checker('run.js', 'a promise about steps is never tested', 'for (const p of model.steps) if (!yes(p, s, t))', 'for (const p of model.steps) if (false)'),
  checker('run.js', 'the limit is ignored', 'if (fresh && inside(t))', 'if (fresh)'),
  checker('run.js', 'a state just outside the limit is not tested', 'if (fresh) for (const p of model.invariants)', 'if (fresh && j !== undefined) for (const p of model.invariants)'),
  checker('run.js', 'the failing run is not the shortest', 'j = add(t, k, i, v)', 'j = add(t, k, states.length - 1, v)'),
  checker('run.js', 'the search ends one state early', 'for (let i = 0; i < states.length; i++) {\n      if (i % every', 'for (let i = 0; i < Math.max(1, states.length - 1); i++) {\n      if (i % every'),
  checker('run.js', 'an ASSUME is not tested', 'if (!yes(a)) return', 'if (false) return'),
  checker('run.js', 'a forgotten next value is let through', "if (open.length) throw", 'if (false) throw'),
  checker('run.js', 'too deep for the page counts as a fault of the spec', "x.name === 'InternalError') return { verdict: 'unfinished'", "x.name === 'InternalError') return { verdict: 'senseless'"),
  checker('run.js', 'a promise that names a variable and never uses it counts as constant', 'constant: !p.code.says })), constraints', 'constant: !p.code.level })), constraints'),
  checker('run.js', 'of two broken promises the first is told, not the shorter one', 'if (run && (!bad || run.lead.length + run.round.length < bad.lead.length + bad.round.length))', 'if (run && !bad)'),
  checker('live.js', 'the first loop is taken, not the shortest', '  if (asked.length + strong.length > 12) return null', '  return null'),
  checker('mean.js', 'every way is tried, also when all variables have a value', 'if (!i || (t === STARTING ? s : t).includes(undefined))', 'if (true)'),
  checker('live.js', 'weak fairness is forgotten', 'weak = asks.filter(f => !f.strong)', 'weak = []'),
  checker('live.js', 'strong fairness counts as weak', 'weak = asks.filter(f => !f.strong), strong = asks.filter(f => f.strong)', 'weak = asks, strong = []'),
  checker('live.js', 'standing still is not allowed', '[...new Set([i, ...next])]', '[...new Set(next.length ? next : [i])]'),
  checker('live.js', 'waiting for ever counts as arriving', 'for (const id of waits) {', 'for (const id of []) {'),
  checker('live.js', 'only the first start is followed', 'for (const i of starts) node(i, start, -1)', 'for (const i of starts.slice(0, 1)) node(i, start, -1)'),
  checker('live.js', 'only one way to keep a promise is tried', "else if (f.k === 'or') for (const g of f.fs) go", "else if (f.k === 'or') for (const g of f.fs.slice(0, 1)) go"),
  checker('value.js', 'a set keeps the same member twice', 'xs.filter((x, i) => i === 0 || compare(xs[i - 1], x) !== 0)', 'xs'),
  checker('value.js', 'two sets of the same size are equal', 'if (x.length !== y.length) return x.length - y.length', 'return x.length - y.length'),
  checker('value.js', 'a range leaves out its last number', 'return v >= this.lo && v <= this.hi', 'return v >= this.lo && v < this.hi'),
  checker('mean.js', 'CHOOSE takes the last one that fits', 'of needSet(b.sets[0].ev(e, s, t)).list()) if', 'of [...needSet(b.sets[0].ev(e, s, t)).list()].reverse()) if'),
  checker('mean.js', 'the rest after dividing can be negative', '((a % b) + b) % b', 'a % b'),
  checker('mean.js', 'SubSeq starts one place late', 'xs.slice(m - 1, n)', 'xs.slice(m, n)'),
  checker('mean.js', 'an IF in a step always goes one way', 'go: (e, s, t, k) => (bool(c, e, s, t) ? a : b).go(e, s, t, k)', 'go: (e, s, t, k) => a.go(e, s, t, k)'),
  checker('mean.js', 'only the last change of an EXCEPT is made', 'changes.reduce(', 'changes.slice(-1).reduce('),
  checker('mean.js', 'definitions that call each other are read only once', 'while (defs.map(again => again()).some(Boolean));', ''),
  checker('mean.js', 'UNCHANGED can’t take apart a list it is handed', 'keep: (e, s, t, k) => { const v = lazy(e); return v instanceof Lazy ? keep(v.code, v.e, s, t, k) : k() },', ''),
  checker('mean.js', 'names marked LOCAL can be seen from outside', 'return this.local.has(name) ? undefined : this.names.get(name)', 'return this.names.get(name)'),
  checker('order.js', 'names are not put in the order TLC meets them', 'return [...line, ...text]', 'return [...text, ...line]'),
  checker('live.js', 'a run that never ends is longer than it has to be', 'return shortest(starts, steps, short.lead.length + short.round.length, breaks) ?? short', 'return run'),
  checker('mean.js', 'a function without a value somewhere is let through', 'if (!looking && !n.self && sets.every(V.listed))', 'if (false)'),
  checker('mean.js', 'a function is worked out everywhere, also where only one place is asked for', 'looking = true\n      try', 'looking = false\n      try'),
  checker('mean.js', 'a constant without a value is let through', 'if (world.bare)', 'if (false)'),
  checker('value.js', 'a function without a value somewhere is equal to itself', "if (a === b) { if (typeof a === 'object') settle(a); return 0 }", 'if (a === b) return 0'),
  checker('value.js', 'members of two sets put together are never compared', 's.list(); return s }', 'return s }'),
  checker('mean.js', 'a list may grow until the memory is full', '    V.room(x.length + y.length)\n', ''),

  work('a tab saves on top of what it read long ago', 'const next = structuredClone(read())', 'const next = structuredClone(now)'),
  work('damaged work is written over', "try { aside(raw) } catch { held = 'full' }", ''),
  work('damaged work that can’t be put aside is written over', "try { aside(raw) } catch { held = 'full' }", 'try { aside(raw) } catch { }'),
  work('a change that found no room is forgotten', 'for (const f of unsaved) f(next)', ''),
  work('a mark can’t be taken away', 's.marks.includes(m) ? s.marks.filter(x => x !== m) : [...s.marks, m]', '[...s.marks, m]'),
  work('our own answer counts as solved', 'if (r.ok && !ours) s.solved', 'if (r.ok) s.solved'),
  work('Start again forgets the reader’s own specs', 'look: s.look, specs: s.specs, notes: s.notes', 'look: s.look, notes: s.notes'),
  work('taking something back twice loses it', 'const b = before; before = structuredClone(S.now)', 'const b = before; before = null'),
  work('a lesson is ready when only one of the lessons it needs is solved', 'head(n).needs.every(solvedOne)', 'head(n).needs.some(solvedOne)'),
  work('old notes are written over newer ones', 'notes: { ...notes, ...S.now.notes }', 'notes: { ...S.now.notes, ...notes }'),
  work('a changed spec keeps its old verdict', "'text' in more || 'set' in more ? { result: null } : {}", '{}'),
  work('a verdict is given to a text that was changed meanwhile', 'if (now && now.text === s.text && now.set === s.set) now.result', 'if (now) now.result'),
  work('a found paragraph leads to another one', "if (b.k !== 'p') return []; p++;", "p++; if (b.k !== 'p') return [];"),
  work('a spec without a name points one line too far', 'at: [r.at[0] - 1, ...r.at.slice(1)]', 'at: r.at'),
  command('work is not on the disk yet when the old work is replaced', 'disk.writeFileSync(h, t); disk.fsyncSync(h)', 'disk.writeFileSync(h, t)'),
  command('the new work is written into the old file', 'const fresh = `${f}.${pid}.new`', 'const fresh = f'),
  command('two commands at once don’t take turns', "disk.openSync(lock, 'wx')", "disk.openSync(lock, 'w')"),
  command('a lock that a crash left behind stays for ever', 'mtimeMs > 30000', 'mtimeMs > 3e12'),
  command('a spec that was taken away can’t be taken back', 'keep(); C.does.remove(id)', 'C.does.remove(id)'),
  command('a wrong answer ends like a right one', 'r?.ok === false ? 1 : 0', '0'),
  command('the other specs in the folder are not found', ': settings(f), beside(f))', ': settings(f), {})'),

  course('course/lessons/07.txt', 'an exercise takes a wrong answer', '@in every holds: Look at this lift. Is somebody in danger? Your promise says something else.\n', ''),
  course('course/lessons/23.txt', 'an exercise no longer tries a broken clock', '@in leaps breaks step: This clock goes from 3 to 7. Your rule doesn’t notice.\n', ''),
  course('course/words.txt', 'a word names a lesson that doesn’t use it', 'x without the mark is the value before.\nlesson: 4', 'x without the mark is the value before.\nlesson: 6'),
  course('course/lessons/25.txt', 'our own answer to an exercise is wrong', ': SF_swing(GetOn(p)) /\\ WF_swing(GetOff(p))\n@hint', ': WF_swing(GetOn(p)) /\\ WF_swing(GetOff(p))\n@hint'),
  course('course/lessons/25.txt', 'a lesson needs one that comes later', '\nneeds 24\n', '\nneeds 26\n'),
  course('course/words.txt', 'a word says that it comes first in a lesson that isn’t there', 'means: One kind of step, with a name. It says when the step may happen and what it changes.\nlesson: 4', 'means: One kind of step, with a name. It says when the step may happen and what it changes.\nlesson: 44'),
  course('page/judge.js', 'another machine than ours is taken as the same', 'if (x.same) {', 'if (false) {'),
  course('page/judge.js', 'an answer that can’t be read points at the wrong line', 'at - 1 - gap', 'at - gap'),
  course('page/bench.js', 'a drawing is asked for something it doesn’t know', "p.draw(g.states[i].see, '', g.states[i].bad, { small: true })", "p.draw(g.states[0].see, '', g.states[i].bad, { small: true })"),

  app('page/bench.js', 'the wrong line is named when a step can’t happen', 'l.n === at[0] - 1', 'l.n === at[0]'),
  app('page/bench.js', 'the drawing shows the state before', 'picture?.draw(now.see, now.step', 'picture?.draw(hist[Math.max(0, i - 1)].see, now.step'),
  app('page/bench.js', 'Play stands still', 'if (i + 1 >= hist.length - 1) pause(); to(i + 1) }', 'if (i + 1 >= hist.length - 1) pause(); to(i) }'),
  app('page/bench.js', 'a run that goes round names the wrong state', '`back to state ${loop + 1}`}</span>', '`back to state ${loop}`}</span>'),
  app('page/bench.js', 'the state that breaks the promise isn’t marked', "wrongAt(k) && !wanted ? 'bad' : ''", "false ? 'bad' : ''"),
  app('page/lesson.js', 'a solved exercise doesn’t say what it opens up', "next.classList.toggle('fresh', !next.innerHTML); next.innerHTML = nextRows(C, n)", ''),
  app('page/lesson.js', 'an answer is lost when the reader leaves', 'for (const t of typed) C.does.draft', 'for (const t of []) C.does.draft'),
  app('page/lesson.js', 'a wrong choice looks right', "o === b ? r.right ? 'Right' : 'No' : ''", "o === b ? 'Right' : ''"),
  app('page/app.js', 'the page forgets the settings', "root.style.setProperty('--size', l.size + 'px')", ''),
  app('page/app.js', 'signs are never shown as typed', 'look.maths = l.maths', ''),
  app('page/app.js', 'the menu on a phone stays open', "if (!t.closest('.menu')) $('.sheetnav')?.remove()", ''),
  app('page/app.js', 'the arrows in the search go nowhere', "(e.key === 'ArrowDown' ? 1 : -1)", '0'),
  app('page/app.js', 'a copy has no date in its name', "new Date().toLocaleDateString('sv-SE')", "''"),
  app('page/app.js', 'the page doesn’t say that nothing can be saved', "$('.bar').innerHTML = b ?", "$('.bar').innerHTML = false ?"),
  app('page/app.js', 'an old link opens the wrong text', "`#longer/${was.length > 1 ? was[1] + '/' : ''}${id}`", '`#longer/${was[1] ?? id}`'),
  app('page/app.js', 'an older problem opens at the top of its page', "(route[0] === 'lesson' || route[0] === 'longer')", "route[0] === 'lesson'"),
  app('page/app.js', 'a tab doesn’t hear of the others', "if (e.key === KEY || e.key === null) news()", ''),
  app('page/map.js', 'the map doesn’t light the whole way', 'on.add(`${k}-${n}`); back(k)', 'on.add(`${k}-${n}`)'),
  app('page/screens.js', 'the list of words can’t be narrowed', ".toLowerCase().includes(q))\n  const cur", ".toLowerCase().includes(''))\n  const cur"),
  app('page/screens.js', 'a marked paragraph leads to the start of its lesson', '`lesson/${m.n}/${m.p}`, short', '`lesson/${m.n}`, short'),
  app('page/practice.js', 'the line in the answer selects the line below', 'rows.slice(0, d.line - 1).join', 'rows.slice(0, d.line).join'),
  app('page/practice.js', 'Undo brings back the first deleted spec, and not the last', 'gone.pop()', 'gone.shift()'),
  app('page/practice.js', 'a tab writes over the spec of another tab', 'if (s && same(s)) C.does.write(id, mine)', 'if (s) C.does.write(id, mine)'),
  app('page/practice.js', 'Stop doesn’t stop the checker', "d.do === 'halt') { work?.stop(); work = null; $", "d.do === 'halt') { $"),
  app('page/tiles.js', 'the chart marks the wrong step', 'trace.length - 1 : -1, all', 'trace.length - 2 : -1, all'),
  app('page/tiles.js', 'the chart gives a wrong number', '.reduce((a, b) => a + b) })', '.length })'),
  app('page/longer.js', 'a right answer in an older quiz is called wrong', 'mine === q.dataset.answer', 'mine !== q.dataset.answer'),
  app('page/longer.js', 'the older texts have no figures', 'figures[n] ? `<figure', 'false ? `<figure'),
  app('page/drawings.js', 'a name leaves its drawing', "say('t2', 336, 284, 'right', 'name')", "say('t2', 456, 284, 'right', 'name')"),
  app('page/look.css', 'long lines are cut off on a phone', 'minmax(0,1fr);white-space:pre-wrap;overflow-wrap:anywhere}.codebox', 'minmax(max-content,1fr);white-space:pre}.codebox'),
  app('page/look.css', 'large words are wider than their tile', 'max(var(--n),var(--least,1))/.56', 'max(var(--n),var(--least,1))/.3'),
]

const ROOT = path.resolve(import.meta.dirname, '..'), start = promisify(execFile)
/** Gives the name of the check that noticed this mistake, or null. */
export async function notice(fault, runAll) {
  if (fault.part === 'app') {
    const to = path.join(ROOT, 'work/fault'), env = { ...process.env, FAULT: JSON.stringify(fault) }
    try { await start(process.execPath, ['--import', './test/plant.mjs', 'tools/build.mjs', '--to', to], { cwd: ROOT, env }) } catch (x) { return `the build: ${x.stderr.trim().split('\n').at(-1)}` }
    try { await start('in-front', ['--', 'work/windows', path.join(to, 'index.html'), 'test/app/features.js', '--stop'], { cwd: ROOT, timeout: 60000 }); return null } catch (x) { return /^WRONG {2}(.*\n.*)/m.exec(x.stdout)?.[1].replace(/\n */, ': ') ?? `the program: ${x.message}` }
  }
  // the part it belongs to comes first, and then all the others
  const others = ['work', 'course', 'checker'].filter(p => p !== fault.part)
  for (const p of [fault.part, ...others]) { const { bad } = await runAll({ parts: [p], fault, patience: 30 }); if (bad.length) return bad[0].split('\n')[0] }
  return null
}

if (process.argv[1] === import.meta.filename) {
  const { runAll } = await import('./run.mjs'), words = process.argv.slice(2), [piece, of] = /^\d+\/\d+$/.test(words.at(-1)) ? words.pop().split('/') : [1, 1], only = words.join(' ')
  const some = FAULTS.filter(f => f.what.includes(only) || f.part === only).filter((_, i) => i % of === piece - 1)
  let missed = 0
  for (const f of some) {
    const t = performance.now(), by = await notice(f, runAll)
    if (!by) missed++
    console.log(`${by ? 'noticed' : 'MISSED '}  ${f.part.padEnd(7)}  ${f.what}${by ? `\n           ${by.slice(0, 170)}` : ''}  (${((performance.now() - t) / 1000).toFixed(1)} s)`)
  }
  console.log(`${some.length} mistakes planted, ${some.length - missed} noticed`)
  process.exitCode = missed || !some.length ? 1 : 0
}
