// What the reader has done is never lost, and every command does what it says: the course without a screen, and the command line.
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { KEY, clean, openCourse, readFilms, readWords } from '../page/core.js'
import { plainProse } from '../page/show.js'
import { HELP, run } from '../tools/command.mjs'
import { texts } from '../tools/texts.mjs'
import { Disk } from './make/disk.mjs'
import { dice } from './make/small.mjs'

const show = x => JSON.stringify(x)?.slice(0, 500) ?? String(x)
const is = (what, found, wanted = true) => { if (JSON.stringify(found) !== JSON.stringify(wanted)) throw new Error(`${what}\n    expected ${show(wanted)}\n    found    ${show(found)}`) }
const refuses = (what, f, words) => { try { f() } catch (x) { if (words.test(x.message)) return; throw new Error(`${what}: it said ${x.message}`) } throw new Error(`${what}: it was not refused`) }

/* A browser's store. room is how many characters fit. */
function shelf(first = {}, room = Infinity) {
  const kept = new Map(Object.entries(first))
  return { kept, room, getItem: k => kept.get(k) ?? null, removeItem: k => { kept.delete(k) }, setItem(k, v) { if ([...kept].reduce((n, [j, w]) => n + (j === k ? 0 : w.length), v.length) > this.room) throw new Error('no room'); kept.set(k, v) } }
}
let course
const open = (box = shelf()) => { course ??= (t => ({ lessons: t.lessons, words: readWords(t.words), films: readFilms(t.films), chapters: t.chapters.trim().split('\n') }))(texts()); return openCourse(course, box) }
const saved = box => JSON.parse(box.kept.get(KEY))
const written = (C, n) => C.lesson(n).blocks.find(b => b.k === 'ex' && !b.pick)
const solve = (C, n, x = written(C, n)) => C.does.answer(n, x.id, x.pick ? x.pick.findIndex(o => o.right) : x.answer)
const COUNT = '---- MODULE A ----\nEXTENDS Integers\nVARIABLE x\nInit == x = 0\nNext == x < 5 /\\ x\' = x + 1\nSmall == x < 3\n===='

const page = {
  'an answer is checked, kept, and counted only when it is right'() {
    const box = shelf(), C = open(box), x = written(C, 4), k = `4/${x.id}`
    is('a wrong one', C.does.answer(4, x.id, x.wrong[0].text).ok, false)
    is('is kept and solves nothing', [C.now.answers[k], C.does.state().exercises, C.does.state().solved], [x.wrong[0].text, [], []])
    is('a right one', [solve(C, 4).ok, Object.keys(saved(box).solved)], [true, [k]])
    const when = C.now.solved[k]; solve(C, 4); is('solved once is solved', C.now.solved[k], when)
    is('and stays solved after a wrong one', [C.does.answer(4, x.id, x.wrong[0].text).ok, open(box).does.state().exercises], [false, [k]])
  },
  'an answer that was only copied is right and doesn’t count'() {
    const C = open(), x = written(C, 5); C.does.show(5, x.id)
    const r = solve(C, 5); is('copied', [r.ok, r.ours, C.does.state().exercises], [true, true, []])
    const own = C.does.answer(5, x.id, x.answer.replace(/==/, '== TRUE /\\')); if (own.ok) is('one’s own counts', [own.ours, C.does.state().exercises.length], [false, 1])
  },
  // test/course.mjs shows that each exercise takes our answer, so here they are only written down as solved
  'every lesson can be reached and solved, in an order the map allows'() {
    const box = shelf(), C = open(box), done = {}; C.does.mark(1, 1)
    for (let turn = 0; C.solved().length < C.heads.length && turn < 40; turn++) { for (const n of C.does.state().ready) for (const id of C.heads[n - 1].exercises) done[`${n}/${id}`] = 1; box.setItem(KEY, JSON.stringify({ ...C.now, solved: done })); C.again() }
    is('all solved', C.solved().length, C.heads.length); is('a solved lesson isn’t ready any more', C.does.state().ready, []); is('the list says the same', C.does.lessons().every(l => l.solved && !l.ready))
  },
  'a lesson is ready when everything it needs is solved'() {
    const C = open(), first = C.heads.filter(l => !l.needs.length).map(l => l.id), n = C.heads.find(l => l.needs.length === 1 && first.includes(l.needs[0])).id
    is('at first', C.does.state().ready, first)
    for (const id of C.heads[C.heads[n - 1].needs[0] - 1].exercises) solve(C, C.heads[n - 1].needs[0], C.lesson(C.heads[n - 1].needs[0]).blocks.find(b => b.id === id && b.k === 'ex'))
    is('and then', C.does.state().ready.includes(n)); is('it opens what needs it', C.heads[C.heads[n - 1].needs[0] - 1].opens.includes(n))
  },
  'what isn’t there is refused'() {
    const C = open()
    refuses('a lesson', () => C.does.lesson(99), /no lesson 99/); refuses('an exercise', () => C.does.answer(4, 'nothing', ''), /no exercise/); refuses('a question', () => C.does.ask(4, 'nothing', 0), /no answer/)
    refuses('a look', () => C.does.look('theme', 'pink'), /can be auto, light, dark/); refuses('a setting', () => C.does.look('smell', 1), /can be nothing/); refuses('a spec', () => C.does.write('none', {}), /no spec/); refuses('a mark', () => C.does.mark(99, 1), /no lesson/)
    is('and nothing is saved', C.does.state().marks, [])
  },
  'a question answered wrong waits until it is answered right'() {
    const C = open(), q = C.lesson(25).blocks.find(b => b.k === 'ask'), right = q.options.findIndex(o => o.right), wrong = q.options.findIndex(o => !o.right)
    is('wrong', [C.does.ask(25, q.id, wrong), C.does.state().missed.map(m => [m.lesson, m.id])], [{ right: false, why: q.options[wrong].why }, [[25, q.id]]])
    is('right', [C.does.ask(25, q.id, right).right, C.does.state().missed], [true, []])
  },
  'marks, older texts, the place and the looks are kept'() {
    const box = shelf(), C = open(box)
    C.does.mark(1, 2); C.does.mark(6, 1); C.does.mark(1, 2); C.does.longer('sets'); C.does.longer('logic'); C.does.longer('sets', false); C.does.stand(7, 3); C.does.look('theme', 'dark'); C.does.look('size', 21); C.does.look('motion', false); C.does.look('maths', false)
    const { marks, read, at, look } = open(box).now
    is('all', { marks, read, at, look }, { marks: ['6.1'], read: ['logic'], at: [7, 3], look: { theme: 'dark', size: 21, motion: false, maths: false } })
  },
  'half an answer is kept, and forgotten when it is taken away'() {
    const box = shelf(), C = open(box), { id, start } = written(C, 7)
    C.does.draft(7, id, start + ' half'); is('kept', [open(box).now.answers[`7/${id}`], C.does.state().exercises], [start + ' half', []])
    C.does.draft(7, id, start); is('forgotten', open(box).now.answers, {})
  },
  'curly quotes are read as straight ones'() { is('it holds', open().does.check(COUNT.replace('x < 5 /\\ x\'', 'x = 0 /\\ x’').replace('Small == x < 3', 'Small == “a” = “a”'), 'INIT Init\nNEXT Next\nINVARIANT Small\nCHECK_DEADLOCK FALSE').verdict, 'holds') },
  'a check says how it ends in plain words'() {
    const C = open(), say = (text, set) => { const r = C.does.check(text, `INIT Init\nNEXT Next\n${set}`); return [r.ok, r.head, r.say] }, calm = 'CHECK_DEADLOCK FALSE\n'
    is('holds', say(COUNT, calm), [true, 'It holds', 'It holds in every state. There are 6 states.'])
    is('broken', say(COUNT, calm + 'INVARIANT Small'), [false, 'Promise broken', 'Small is broken in state 4.'])
    is('stuck', say(COUNT, ''), [false, 'Stuck', 'Stuck in state 6. No step is possible there.'])
    is('no start', say(COUNT.replace('x = 0', 'x = 0 /\\ x = 1'), ''), [false, 'Nothing to check', 'There is no first state, so there is nothing to check.'])
    is('no value', say(COUNT.replace('x < 3', 'x < "a"'), 'INVARIANT Small').slice(0, 2), [false, 'The checker can’t go on'])
    is('not readable', say(COUNT.replace('x < 3', '(x < 3'), 'INVARIANT Small').slice(0, 2), [false, 'This can’t be read'])
    is('too big', say(COUNT.replace('x < 3', '\\A f \\in [1..9 -> 0..9] : f[1] >= 0'), 'INVARIANT Small'), [false, 'Too much to check', 'A set here has 1000000000 members, and that is more than I can go through.'])
  },
  'a spec without its first line is counted from its own first line'() {
    const r = open().does.check('EXTENDS Integers\nVARIABLE x\nInit == x = 0\nNext == x\' = (x', 'INIT Init\nNEXT Next'); is('unreadable', r.verdict, 'unreadable'); is('the line', r.at[0] >= 4 && r.at[0] <= 5)
  },
  async 'the reader’s own specs are written, renamed, checked and used by one another'() {
    const box = shelf(), C = open(box), low = C.does.newSpec({ name: 'Low', text: '---- MODULE Low ----\nTop == 3\n====' }).id, { id } = C.does.newSpec({ name: 'Up' }), twice = C.does.newSpec({ name: 'Up' }).id
    is('two with one name get two names', C.now.specs.map(s => s.name), ['My first spec', 'Low', 'Up', 'Up 2'])
    C.does.write(id, { text: COUNT.replace('Integers', 'Integers, Low').replace('x < 3', 'x <= Top'), set: 'INIT Init\nNEXT Next\nINVARIANT Small' })
    const checked = () => new Promise(done => C.run(id, r => r.done && done(r))), r = await checked()
    is('checked with the one it uses', [r.head, r.say, r.trace.length, open(box).now.specs.find(s => s.id === id).result], ['Promise broken', 'Small is broken in state 5.', 5, { head: 'Promise broken', ok: false }])
    C.does.write(id, { name: 'Upper' }); is('a new name keeps the answer', !!C.now.specs[2].result); C.does.write(id, { text: 'x' }); is('new text takes it away', C.now.specs[2].result, null)
    const gone = C.does.remove(low); is('gone', C.now.specs.length, 3); C.does.putBack(gone); C.does.putBack(gone); is('back in its place, once', C.now.specs.map(s => s.name), ['My first spec', 'Low', 'Upper', 'Up 2']); is('the other', !!twice)
  },
  async 'a long check says how far it is, can be stopped, and doesn’t answer for a text that has changed'() {
    const C = open(), text = COUNT.replace('x < 5 /\\ x\' = x + 1', 'x\' = (x + 1) % 60000'), { id } = C.does.newSpec({ name: 'Long', text, set: 'INIT Init\nNEXT Next' }), seen = []
    const r = await new Promise(done => C.run(id, x => { seen.push(x.states); if (seen.length === 1) C.does.write(id, { text: text + ' ' }); if (x.done) done(x) }))
    is('it ends', [r.verdict, r.states], ['holds', 60000]); is('it told how far', seen.length > 2 && seen.every((n, i) => !i || n >= seen[i - 1])); is('no answer beside another text', C.now.specs.find(s => s.id === id).result, null)
    let after = 0, job; await new Promise(done => { job = C.run(id, () => { after++; job.stop(); setTimeout(done, 20) }) }); is('stopped', after, 1)
  },
  'search finds lessons, words and paragraphs, and leads there'() {
    const C = open(), r = C.does.search(' Fair '), none = C.does.search('qqqq'), p = r.places[0], [, n, i] = p.to.split('/')
    // every place it leads to really has the word
    for (const q of ['fair', 'state', 'lock']) for (const { to, at } of C.does.search(q).places) { const [, n, i] = to.split('/'); is(`${q} in ${at}`, plainProse(C.lesson(+n).blocks.filter(b => b.k === 'p')[i - 1].text).toLowerCase().includes(q), true) }
    is('lessons', r.lessons.some(h => h.text === '25 Fair turns' && h.to === 'lesson/25')); is('words', r.words.some(h => h.to === 'words/fairness'))
    is('places', [C.lesson(+n).blocks.filter(b => b.k === 'p')[i - 1].text.toLowerCase().includes('fair'), p.at, /fair/i.test(p.text), p.text.length < 160], [true, `${n}.${i}`, true, true])
    is('nothing', [none.lessons, none.words, none.places, C.does.search(' ').lessons], [[], [], [], []]); is('a number', C.does.search('13').lessons[0].to, 'lesson/13')
  },
  'two tabs keep each other’s work'() {
    const box = shelf(), A = open(box), B = open(box)
    solve(A, 4); B.does.mark(1, 2); A.does.longer('sets'); B.again(); is('all of it', [B.does.state().exercises.length, B.now.marks, B.now.read], [1, ['1.2'], ['sets']])
    const { id } = A.does.newSpec({ name: 'Mine' }); B.again(); B.does.remove(id); A.again(); refuses('a spec another tab took away', () => A.does.write(id, { text: 'x' }), /no spec/)
  },
  'work without room stays in its tab, and is saved when there is room'() {
    const box = shelf(), A = open(box), B = open(box); A.does.mark(1, 1); B.again(); box.room = box.kept.get(KEY).length + 20
    const { id } = A.does.newSpec({ name: 'Mine', text: 'y'.repeat(500) }), was = box.kept.get(KEY); A.does.mark(1, 2)
    is('the page says so and the old work is whole', [A.trouble, box.kept.get(KEY) === was, A.now.specs.length], ['full', true, 2])
    B.does.mark(1, 1); A.again(); is('another tab saves', [A.trouble, A.now.specs.some(s => s.id === id), A.now.marks], ['full', true, ['1.2']])
    box.room = Infinity; A.does.look('motion', true); B.again(); is('room again', [A.trouble, B.now.specs.some(s => s.id === id), B.now.marks], [null, true, ['1.2']])
  },
  'a new reader without any room can still work and take a copy'() {
    const C = open(shelf({}, 10)); solve(C, 4); solve(C, 5); C.does.mark(1, 1); C.does.newSpec({ name: 'Mine' }); const copy = JSON.parse(C.does.backup()).state
    is('all there', [C.trouble, C.does.state().exercises.length, C.now.marks, copy.specs.length, Object.keys(copy.solved).length], ['full', 2, ['1.1'], 2, 2])
    const off = open({ getItem() { throw 0 }, setItem() { throw 0 } }); off.does.mark(1, 1); is('a browser that keeps nothing', [off.trouble, off.now.marks], ['off', ['1.1']]); off.calm(); is('hidden', off.trouble, null)
  },
  'damaged work is put aside, and the course goes on'() {
    for (const raw of ['{"v":2,"solved":', 'null', '[]', '7', '""', '{"v":3}', '\0']) {
      const box = shelf({ [KEY]: raw }), C = open(box); is(raw, [C.trouble, box.kept.get(KEY + '.broken'), C.does.state().marks], ['broken', raw, []])
      C.does.mark(1, 1); is('and on', open(box).now.marks, ['1.1'])
    }
    const raw = 'x'.repeat(900), full = shelf({ [KEY]: raw }, 1000), C = open(full); C.does.mark(1, 1); is('without room to put it aside it is never written over', [full.kept.get(KEY), C.trouble], [raw, 'full'])
    const box = shelf({ [KEY]: 'FIRST' }), D = open(box); D.does.mark(1, 1); D.does.newSpec({ name: 'Mine' }); box.kept.set(KEY, 'SECOND'); D.does.mark(1, 2)
    is('damage while the page is open takes nothing', [D.now.marks, D.now.specs.length, open(box).now.marks], [['1.1', '1.2'], 2, ['1.1', '1.2']]); is('and every damaged text is kept', box.kept.get(KEY + '.broken'), 'FIRST\nSECOND')
  },
  'only what makes sense is taken from saved work'() {
    const wild = { v: 2, solved: { '1/a': 'yes', '2/b': 5 }, answers: [1], marks: ['1.1', 'x', 4], at: [1], read: 'all', specs: [{ id: 'a', text: 'T' }, { text: 'no id' }, 9], look: { theme: 'pink', size: 21 }, asked: { q: -1 }, notes: { a: 3, b: 'ok' } }, W = open(shelf({ [KEY]: JSON.stringify(wild) })).now
    is('kept', [W.solved, W.answers, W.marks, W.at, W.read, W.specs.length, W.look.theme, W.look.size, W.asked, W.notes], [{ '2/b': 5 }, {}, ['1.1'], null, [], 1, 'auto', 21, {}, { b: 'ok' }])
    // whatever is written there, the course opens, and what it keeps it would keep again
    const seed = 26, d = dice(seed), junk = deep => d.pick([() => null, () => d.upto(9) - 1, () => 'x'.repeat(d.upto(3)), () => true, () => d.pick(['1.1', 'first', 'dark']), ...deep ? [() => Array.from({ length: d.upto(4) }, () => junk(deep - 1)), () => Object.fromEntries(Array.from({ length: d.upto(4) }, () => [d.pick(['id', 'text', 'name', 'set', 'result', 'head', 'theme', '1/a']), junk(deep - 1)]))] : []])()
    for (let i = 0; i < 400; i++) { const x = { v: 2, ...Object.fromEntries(Object.keys(clean()).slice(1).map(k => [k, junk(3)])) }, C = open(shelf({ [KEY]: JSON.stringify(x) })); is(`seed ${seed}, number ${i}: ${JSON.stringify(x)}`, [clean(C.now), !!C.does.state()], [C.now, true]) }
  },
  'a copy comes back whole, and can be taken back'() {
    const C = open(); solve(C, 4); C.does.mark(2, 2); const copy = C.does.backup(), D = open(); D.does.mark(3, 3)
    is('it says what is in it and changes nothing', [D.does.look_at(copy).exercises, D.does.look_at(copy).marks, D.does.look_at(copy).specs, D.now.marks], [1, 1, 1, ['3.3']])
    D.does.restore(copy); is('whole', { ...D.now }, { ...C.now }); D.does.mark(5, 5); D.does.undo(); is('undone', D.now.marks, ['3.3']); D.does.undo(); is('undoing the undo loses nothing', D.now.marks, ['2.2', '5.5'])
    for (const no of ['', '{', '{}', '{"course":"tla-course"}', '{"course":"other","state":{"v":2}}', 'null']) refuses(`not a copy: ${no}`, () => D.does.restore(no), /not a copy/)
    is('a refused copy changes nothing', D.now.marks, ['2.2', '5.5'])
  },
  'starting again keeps specs, notes and settings, and can be undone'() {
    const C = open(shelf({ 'tla-course-v1': JSON.stringify({ done: { sets: 1 }, notes: { sets: 'my note' } }) })); solve(C, 4); C.does.look('theme', 'dark'); C.does.newSpec({ name: 'Mine' }); const was = structuredClone(C.now)
    C.does.forget(); is('gone and kept', [C.now.solved, C.now.answers, C.now.read, C.now.specs.length, C.now.notes, C.now.look.theme], [{}, {}, [], 2, { sets: 'my note' }, 'dark']); C.does.undo(); is('back', C.now, was)
  },
  'the first version’s work comes along'() {
    const raw = JSON.stringify({ done: { sets: 1, logic: true, abp: false }, notes: { sets: 'my note' }, theme: 'dark' }), box = shelf({ 'tla-course-v1': raw }), C = open(box)
    is('progress, notes and colours', [C.now.read, C.now.notes, C.now.look.theme], [['sets', 'logic'], { sets: 'my note' }, 'dark']); C.does.mark(1, 1); is('and its own data stays', box.kept.get('tla-course-v1'), raw); is('damaged, it does no harm', open(shelf({ 'tla-course-v1': '{{' })).now.read, [])
    const file = JSON.stringify({ done: { sets: true, abp: true }, notes: { sets: 'older', abp: 'mine' }, answers: {}, reading: {}, current: 'sets', theme: 'light', updatedAt: 5 }), seen = C.does.look_at(file)
    is('the old app’s file', [seen.old, seen.read, seen.notes], [true, 2, 2]); C.does.restore(file); is('is added to what is there', [C.now.read, C.now.notes, C.now.marks, C.now.look.theme], [['sets', 'logic', 'abp'], { sets: 'my note', abp: 'mine' }, ['1.1'], 'dark'])
    C.does.undo(); is('and can be undone', [C.now.read, C.now.notes], [['sets', 'logic'], { sets: 'my note' }])
  },
}

/* The command line, on a disk that is only a table */
const FILE = '/work/work.json', UP = '---- MODULE Up ----\nEXTENDS Integers,\n        Low \\* the other file\nVARIABLE n\nInit == n = 0\nNext == n < 9 /\\ n\' = n + 1\nOk == n <= Top\n====\n'
function desk(files = {}, more = {}) {
  let clock = 1e6
  const pictures = [], d = { disk: new Disk(files, { now: () => clock, ...more }), pictures, typed: '', skip: ms => { clock += ms } }
  d.say = (...args) => { const r = run(args, { disk: d.disk, file: FILE, pid: 7, now: () => clock, wait: ms => { clock += ms; d.waits?.() }, input: () => d.typed, picture: (...a) => pictures.push(a) }); try { r.out = JSON.parse(r.out) } catch { } return r }
  return d
}
const lines = {
  'the command line answers a whole visit'() {
    const d = desk({ '/a/Up.tla': UP, '/a/Low.tla': '---- MODULE Low ----\nTop == 3\n====\n', '/a/Up.cfg': 'INIT Init\nNEXT Next\nINVARIANT Ok\n' }), { say } = d, C = open(), x = written(C, 4), q = C.lesson(25).blocks.find(b => b.k === 'ask')
    is('state writes nothing', [say('state').out.lessons, d.disk.names().length], [36, 3]); is('lessons', say('lessons').out[24].title, 'Fair turns'); is('lesson', say('lesson', '25').out.questions[0].id, q.id)
    is('answers', [say('answer', '4', x.id, x.wrong[0].text).code, say('answer', '4', x.id, x.answer).code, say('state').out.exercises], [1, 0, [`4/${x.id}`]]); d.typed = x.wrong[0].text; is('typed', say('answer', '4', x.id).out.ok, false)
    is('show', say('show', '4', x.id).out.answer, x.answer); is('ask', say('ask', '25', q.id, q.options.findIndex(o => o.right)).out.right); is('mark', say('mark', '25', '1').out.marks, ['25.1']); is('longer', [say('longer', 'sets').out.read, say('longer', 'sets', 'off').out.read], [['sets'], []])
    is('look', [say('look', 'theme', 'dark').out.theme, say('look', 'size', '21').out.size, say('look', 'motion', 'false').out.motion, say('look', 'theme', 'pink').code], ['dark', 21, false, 1]); is('search', say('search', 'fair', 'turns').out.lessons[0].text, '25 Fair turns')
    const u = say('check', '/a/Up.tla'); is('check, with the settings and the spec beside it', [u.code, u.out.verdict, u.out.name, u.out.trace.length], [1, 'breaks', 'Ok', 5]); is('check without settings', desk({ '/b/A.tla': COUNT }).say('check', '/b/A.tla').out.kind, 'stuck'); is('no such file', say('check', '/a/No.tla').code, 1)
    const { id } = say('new', 'Up', '/a/Up.tla', '/a/Up.cfg').out; is('new and specs', say('specs').out.at(-1), { id, name: 'Up', text: UP, set: 'INIT Init\nNEXT Next\nINVARIANT Ok\n', result: null }); is('write', [say('write', id, '/a/Low.tla').code, say('specs').out.at(-1).text.includes('Top')], [0, true])
    is('remove and undo', [say('remove', id).code, say('specs').out.length, say('undo').code, say('specs').out.length], [0, 1, 0, 2])
    is('page', typeof say('page').out.built, 'boolean'); is('--data names another place', [say('mark', '1', '1', '--data', '/other/w.json').code, say('state').out.marks, say('state', '--data', '/other/w.json').out.marks], [0, ['25.1'], ['1.1']])
  },
  'the command line takes copies and brings them back'() {
    const d = desk(), { say } = d; say('mark', '1', '1'); say('mark', '1', '2')
    is('backup', [say('backup', '/c/copy.json').out.saved, say('backup').out.course], ['/c/copy.json', 'tla-course']); say('forget'); is('forget', say('state').out.marks, []); is('undo', [say('undo').code, say('state').out.marks], [0, ['1.1', '1.2']])
    say('forget'); is('look-at', [say('look-at', '/c/copy.json').out.marks, say('state').out.marks], [2, []]); is('restore', [say('restore', '/c/copy.json').out.marks, say('state').out.marks], [2, ['1.1', '1.2']]); is('and undo', [say('undo').code, say('state').out.marks], [0, []])
    d.disk.files.set('/c/bad.json', { text: '{"course":', mode: 1 }); say('undo'); is('a damaged copy changes nothing', [say('restore', '/c/bad.json').code, say('state').out.marks.length], [1, 2]); is('nothing to take back', [desk().say('undo').code, /nothing to take back/.test(desk().say('undo').err)], [1, true])
  },
  'the command line says what is wrong'() {
    const { say } = desk(); is('unknown', [say('dance').code, /don’t know dance/.test(say('dance').err)], [2, true]); is('lacking', [say('look', 'theme').code, /look NAME VALUE/.test(say('look', 'theme').err)], [2, true]); is('no lesson', say('lesson', '99').code, 1); is('help', [say('help').code, say().code, say('help').out], [0, 2, HELP])
    for (const name of [...HELP.matchAll(/^ {2}([a-z][a-z-]*) /gm)].map(m => m[1])) if (/don’t know/.test(say(name).err)) throw new Error(`help names ${name}, and there is no such command`)
  },
  'the command line takes a picture of the page with the reader’s work in it'() {
    const at = path.resolve(import.meta.dirname, '../dist/index.html'), d = desk({ [at]: 'page', '/a/more.js': 'more()' }); d.say('mark', '3', '1')
    is('picture', d.say('screenshot', 'lesson/3', '/p.png', '390x844', '/a/more.js').out.picture, '/p.png'); const [page, screen, to, size, script] = d.pictures[0]; is('asked for', [page, screen, to, size, script.includes('\\"3.1\\"'), script.includes('more()')], [at, 'lesson/3', '/p.png', '390x844', true, true]); is('no page yet', desk().say('screenshot', 'map', '/p.png').code, 1)
  },
  'damaged work, a locked file and a full disk lose nothing'() {
    const bad = desk({ [FILE]: '{"v":2,"marks":["1.' }), r = bad.say('state'); is('damaged', [r.out.marks, /could not be read/.test(r.err), bad.disk.text(FILE + '.broken')], [[], true, '{"v":2,"marks":["1.'])
    const shut = desk(); shut.say('mark', '1', '1'); const was = shut.disk.text(FILE); shut.disk.files.get(FILE).mode = 0; is('shut', [shut.say('mark', '1', '2').code, shut.disk.text(FILE)], [1, was]); shut.disk.files.get(FILE).mode = 0o600; is('and open again', shut.say('state').out.marks, ['1.1'])
    const full = desk(); full.say('mark', '1', '1'); const old = full.disk.text(FILE); full.disk.room = old.length + 40; const no = full.say('mark', '1', '2'); is('full', [no.code, /could not be saved/.test(no.err), full.disk.text(FILE), full.disk.names()], [1, true, old, [FILE]])
  },
  'the power may go at any moment of any command'() {
    const start = desk(); start.say('mark', '1', '1'); start.say('backup', '/c/copy.json'); start.say('new', 'Mine'); start.say('forget'); start.say('mark', '2', '2')
    const image = () => Object.fromEntries(start.disk.names().map(f => [f, start.disk.text(f)])), id = start.say('specs').out.at(-1).id
    for (const command of [['mark', '3', '3'], ['restore', '/c/copy.json'], ['forget'], ['undo'], ['remove', id], ['backup', '/c/copy.json']]) {
      const whole = desk(image()), before = whole.disk.text(FILE); whole.say(...command); const after = whole.disk.text(FILE), all = whole.disk.done
      for (let cut = 1; cut <= all; cut++) {
        const d = desk(image()); d.disk.cut = cut; d.say(...command)
        const now = d.disk.text(FILE), what = `${command.join(' ')}, cut at ${cut} of ${all}`
        is(what + ': the old work or the new', [before, after].map(x => JSON.stringify({ ...JSON.parse(x), solved: 0 })).includes(JSON.stringify({ ...JSON.parse(now), solved: 0 })))
        JSON.parse(d.disk.text('/c/copy.json')); JSON.parse(d.disk.text(FILE + '.before')); d.disk = d.disk.again(); is(what + ': the next command waits for the lock and works', d.say('mark', '4', '4').code, 0)
      }
    }
  },
  'two commands take turns'() {
    const d = desk({ [FILE + '.lock']: '' }); let n = 0; d.waits = () => { if (++n === 3) d.disk.files.delete(FILE + '.lock') }; is('it waits', [d.say('mark', '1', '1').code, n], [0, 3])
    const busy = desk({ [FILE + '.lock']: '' }); busy.waits = () => { busy.disk.files.get(FILE + '.lock').at = Infinity }; const r = busy.say('mark', '1', '1'); is('and gives up', [r.code, /Another command/.test(r.err), busy.disk.names()], [1, true, [FILE + '.lock']])
    const old = desk({ [FILE + '.lock']: '' }); old.skip(31000); is('a lock from a crash is taken away', [old.say('mark', '1', '1').code, old.disk.names()], [0, [FILE]])
  },
  // the one place where real programs start: the table above can't show that the start of the command line works, or that a real disk gives a lock to only one
  async 'five real commands at once lose nothing'() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tla-course-test-')), file = path.join(dir, 'work.json'), start = path.resolve(import.meta.dirname, '../tools/tla-course.mjs'), call = (args, typed = '') => new Promise(done => { const p = execFile(process.execPath, [start, ...args], { env: { ...process.env, TLA_COURSE_DATA: file } }, (x, out, err) => done([x?.code ?? 0, out, err])); p.stdin.end(typed) })
    try {
      const all = await Promise.all([['mark', '1', '1'], ['mark', '1', '2'], ['mark', '1', '3'], ['dance']].map(a => call(a)).concat(call(['answer', '25', written(open(), 25).id], 'Fair == (')))
      is('codes', all.map(x => x[0]), [0, 0, 0, 2, 1]); is('what they say', [JSON.parse(all[4][1]).open, JSON.parse(all[3][2]).error.slice(0, 12)], [true, 'I don’t know'])
      is('all the marks, and no scraps', [JSON.parse(fs.readFileSync(file, 'utf8')).marks.sort(), fs.readdirSync(dir)], [['1.1', '1.2', '1.3'], ['work.json']])
    } finally { fs.rmSync(dir, { recursive: true, force: true }) }
  },
}
export default () => [...Object.entries(page), ...Object.entries(lines)]
