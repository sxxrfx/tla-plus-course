// The lessons: everything they claim is so, every exercise takes right answers and refuses wrong ones, and nothing they point at is missing.
import fs from 'node:fs'
import path from 'node:path'
import { answer, graph, worth } from '../checker/graph.js'
import { openCourse, readFilms, readWords } from '../page/core.js'
import { DRAWINGS } from '../page/drawings.js'
import { judge } from '../page/judge.js'
import { homePage, placePage, settingsPage, wordsPage } from '../page/screens.js'
import { mapPage } from '../page/map.js'
import { filesOf, places } from '../page/text.js'
import { lessons } from './specs.mjs'
import { texts } from '../tools/texts.mjs'

const COURSE = path.resolve(import.meta.dirname, '../course'), T = texts(), dictionary = readWords(T.words), words = new Set(dictionary.map(w => w.word)), films = readFilms(T.films), old = fs.readdirSync(path.join(COURSE, 'words')).filter(f => f.endsWith('.html')).map(f => f.slice(0, -5))
const problems = old.filter(f => f.startsWith('ps-')).flatMap(f => [...fs.readFileSync(path.join(COURSE, 'words', f + '.html'), 'utf8').matchAll(/id="(ps-[a-z0-9]+-[a-z0-9-]+)"/g)].map(m => m[1]))
const all = list => { const bad = list.filter(Boolean); if (bad.length) throw new Error(bad.join('\n    ')) }

const points = l => () => {
  const prose = JSON.stringify(l.blocks, (k, v) => ['code', 'given', 'start', 'answer', 'right', 'wrong'].includes(k) ? undefined : typeof v === 'string' ? v.replace(/`[^`]*`/g, '') : v), found = re => [...prose.matchAll(re)].map(m => m[1])
  all([
    ...found(/\{(?!line |lesson )([a-z][^}|"\\]*)(?:\|[^}]*)?\}/g).map(w => !words.has(w) && `there is no word “${w}” in words.txt`), ...found(/\{lesson (\d+)\}/g).map(n => !(n >= 1 && n <= lessons().length) && `there is no lesson ${n}`),
    ...(l.film ?? []).map(f => !films[f] && `there is no film ${f}`), ...l.needs.map(n => !(n < l.id) && `it needs lesson ${n}, which comes later`), ...l.longer.map(id => !old.includes(id) && `there is no longer text ${id}`), ...l.problems.map(p => !problems.includes(p) && `there is no old problem ${p}`),
    ...l.blocks.flatMap(b => [
      b.draw && b.draw !== 'none' && !DRAWINGS[b.draw] && `there is no drawing ${b.draw}`, ...(b.specs ?? (b.spec ? [b.spec, b.swap ?? b.spec] : [])).map(s => !l.specs[s] && `there is no spec ${s}`),
      ...['bench', 'all', 'runs'].includes(b.k) && b.code ? b.code.split(',').map(n => n !== 'none' && !places(l.specs[b.spec].text)[n] && `${b.spec} has no ${n} to show`) : [],
      b.k === 'ask' && b.options.filter(o => o.right).length !== 1 && `the question “${b.ask}” needs one right answer`, b.pick && b.pick.filter(o => o.right).length !== 1 && `${b.id} needs one right choice`,
      (b.k === 'ask' ? b.options : b.pick ?? []).some(o => !o.why) && `a choice of ${b.id} has no reason`,
    ]),
  ])
}
const claims = l => () => all(Object.values(l.specs).filter(s => !(s.text + s.set).includes('%%') && s.set.trim()).map(s => {
  if (!s.expect) return `${s.name} doesn’t say what to expect`
  const r = answer(...filesOf(l, s.name), { most: 100000 }), [verdict, a, b] = s.expect.split(' '), is = verdict === 'holds' ? [verdict, a && r.states] : [r.verdict, a && r.kind, b && r.trace.length]
  return (r.verdict !== verdict || String(is.filter(Boolean)) !== String(s.expect.split(' '))) && `${s.name} should be “${s.expect}”, and is ${r.verdict} ${r.kind ?? ''} ${r.states} states, ${r.trace.length} long ${r.message ?? ''}`
}))
const sums = l => () => all(l.blocks.filter(b => b.k === 'calc').flatMap(b => b.sums.map(x => { const w = worth(...b.spec ? filesOf(l, b.spec) : [{ Sum: '---- MODULE Sum ----\nEXTENDS Integers\n====' }, 'Sum', ''], x.text); return w.trouble && `${x.text}: ${w.trouble}` })))
// a bench may begin with steps of its own, and its machine must be able to take them
const moves = l => () => all(l.blocks.filter(b => b.k === 'bench' && b.run && b.run !== 'check').map(b => {
  const g = graph(...filesOf(l, b.spec))
  let at = g.starts[0]
  for (const x of b.run.split(';')) { const s = g.steps[at].find(s => s.label === x); if (!s) return `${b.spec} can’t do ${x}`; at = s.to }
}))
const exercise = (l, x) => () => {
  const mark = t => judge(l, x, t), said = r => `${r.head} ${r.say ?? ''} ${r.line ?? ''}`, ours = mark(x.answer)
  all([
    !ours.ok && `our own answer is refused: ${said(ours)}`, ...x.right.map(w => { const r = mark(w.text); return !r.ok && `a right answer is refused: ${w.why}: ${said(r)}` }), mark(x.start).ok && 'an empty answer is accepted',
    !x.wrong.length && 'there is no wrong answer to test', ...x.wrong.map(w => { const r = mark(w.text); return (r.ok && `a wrong answer is accepted: ${w.why}`) || (!r.head && `it doesn’t say what is wrong: ${w.why}`) || (r.line && r.line > w.text.split('\n').length && `it points at line ${r.line}, and there is none: ${w.why}`) }),
  ])
  // a sign that TLA+ doesn't have, in each line in turn: the message names that line. Settings have no line numbers.
  const rows = x.answer.split('\n'), inText = l.specs[x.cases[0].spec].text.includes('%%')
  if (inText) all(rows.map((_, k) => { const r = mark(rows.map((t, i) => i === k ? '? ' + t : t).join('\n')); return (!r.open || r.line !== k + 1) && `a sign that can’t be read in line ${k + 1}: ${said(r)}` }))
  // each spec it is tried in is there for a reason: some wrong answer would be accepted without it.
  // Where the answer is compared with ours in every state, the other specs only make the message better.
  if (!x.same && !x.cases.some(c => /^Right ==/m.test(l.specs[c.spec].text))) all(x.cases.map(c => !x.wrong.some(w => judge(l, { ...x, cases: x.cases.filter(d => d !== c) }, w.text).ok) && `no wrong answer needs the spec ${c.spec}, so nobody would notice if it were gone`))
}
const named = () => all(dictionary.map(w => { const l = lessons()[w.lesson - 1]; return !l ? `“${w.word}” names lesson ${w.lesson}, and there is none` : !JSON.stringify([l.title, l.blocks]).toLowerCase().includes(w.word.toLowerCase()) && `“${w.word}” isn’t in lesson ${w.lesson}, which it names` }))
// Every screen, before a browser sees it: no hole in its words, and no link that leads nowhere
const screens = () => {
  const C = openCourse({ lessons: T.lessons, words: readWords(T.words), films, chapters: T.chapters.trim().split('\n') }, { getItem: () => null, setItem() { }, removeItem() { } })
  C.does.ask(25, C.lesson(25).blocks.find(b => b.k === 'ask').id, 0); C.does.ask(25, C.lesson(25).blocks.find(b => b.k === 'ask').id, 1); C.does.mark(6, 2); C.does.stand(6, 2)
  all(Object.entries({ home: homePage(C), map: mapPage(C), place: placePage(C, id => [id]), settings: settingsPage(C), words: wordsPage('words'), symbols: wordsPage('symbols') }).flatMap(([name, html]) => [
    /undefined|\bNaN\b|\[object/.test(html) && `${name} has a hole: ${/.{60}(undefined|NaN|\[object).{20}/.exec(html)?.[0]}`, html.length < 100 && `${name} is empty`,
    ...[...html.matchAll(/href="#([^"]*)"/g)].map(([, to]) => { const [s, n, p] = to.split('/'); return !['home', 'map', 'lesson', 'longer', 'practice', 'words', 'symbols', 'place', 'settings'].includes(s) || s === 'lesson' && !(C.lesson(n) && (!/^\d/.test(p ?? '1') || C.lesson(n).blocks.filter(b => b.k === 'p').length >= +(p ?? 1))) ? `${name} leads to #${to}` : null }),
  ]))
}
const reachable = () => {
  const led = new Set(lessons().flatMap(l => l.longer)), asked = lessons().flatMap(l => l.problems)
  all([...old.filter(f => !f.startsWith('ps-') && !led.has(f)).map(f => `no lesson leads to the longer text ${f}`), ...problems.map(p => asked.filter(a => a === p).length !== 1 && `the old problem ${p} belongs to ${asked.filter(a => a === p).length} lessons`)])
}

export default () => [
  ...lessons().flatMap(l => [[`lesson ${l.id} points at things that are there`, points(l)], [`lesson ${l.id} has specs that do what it says`, claims(l)], [`lesson ${l.id} has sums with an answer`, sums(l)], [`lesson ${l.id} has machines that can take their first steps`, moves(l)], ...l.blocks.filter(b => b.k === 'ex' && !b.pick).map(x => [`lesson ${l.id} exercise ${x.id}`, exercise(l, x)])]),
  ['every older text and problem belongs to a lesson', reachable], ['every word is in the lesson that it names', named], ['every screen has words and links without holes', screens],
]
