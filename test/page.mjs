// The course without a screen: saved work that is damaged, full, old or shared by two tabs, every command, and the command line.
import { execFile, execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { open } from '../tools/texts.mjs'
import { KEY } from '../page/core.js'

let good = 0
const bad = []
const is = (what, a, b = true) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) good++; else bad.push(`${what}\n    expected ${y}\n    found    ${x?.slice(0, 400)}`) }
const throws = (what, f, re) => { try { f(); bad.push(`${what}: nothing was refused`) } catch (x) { if (re.test(x.message)) good++; else bad.push(`${what}: ${x.message}`) } }

/** A browser's store for tests. room is how many characters fit. */
function shelf(first = {}, room = Infinity) {
  const kept = new Map(Object.entries(first))
  return { kept, room, getItem: k => kept.get(k) ?? null, removeItem: k => { kept.delete(k) }, setItem(k, v) { let n = v.length; for (const [j, w] of kept) if (j !== k) n += w.length; if (n > this.room) throw new Error('QuotaExceededError'); kept.set(k, v) } }
}
const at = (C, n) => C.lesson(n).blocks.find(b => b.k === 'ex' && !b.pick)

{ // answers
  const box = shelf(), C = open(box), x = at(C, 4)
  is('a wrong answer is refused', C.does.answer(4, x.id, x.wrong[0].text).ok, false)
  is('and is kept', C.now.answers[`4/${x.id}`], x.wrong[0].text)
  is('and solves nothing', C.does.state().exercises, [])
  is('our answer is accepted', C.does.answer(4, x.id, x.answer).ok)
  is('and is saved', Object.keys(JSON.parse(box.kept.get(KEY)).solved), [`4/${x.id}`])
  C.does.show(5, at(C, 5).id)
  const r = C.does.answer(5, at(C, 5).id, at(C, 5).answer)
  is('an answer that was only copied is right and doesn’t count', [r.ok, r.ours, C.does.state().exercises.length], [true, true, 1])
  is('curly quotes are read as straight ones', open(shelf()).does.check('---- MODULE A ----\nVARIABLE x\nInit == x = “a”\nNext == x’ = x\n====', 'INIT Init\nNEXT Next').verdict, 'holds')
  throws('a lesson that isn’t there', () => C.does.lesson(99), /no lesson 99/)
  throws('an exercise that isn’t there', () => C.does.answer(4, 'nothing', ''), /no exercise/)
  throws('a question that isn’t there', () => C.does.ask(4, 'nothing', 0), /no answer/)
  throws('a look that isn’t there', () => C.does.look('theme', 'pink'), /can be auto, light, dark/)
}
{ // every lesson can be solved, in an order the map allows
  const C = open(shelf())
  for (let turn = 0; C.solved().length < C.heads.length && turn < 40; turn++) for (const l of C.does.state().ready) for (const id of C.heads[l - 1].exercises) { const x = C.lesson(l).blocks.find(b => b.id === id && b.k === 'ex'); C.does.answer(l, id, x.pick ? x.pick.findIndex(o => o.right) : x.answer) }
  is('all lessons can be reached and solved', C.solved().length, C.heads.length)
}
{ // two tabs
  const box = shelf(), A = open(box), B = open(box)
  A.does.answer(4, at(A, 4).id, at(A, 4).answer); B.does.mark(1, 2); A.does.longer('sets')
  B.again()
  is('two tabs keep each other’s work', [B.does.state().exercises.length, B.now.marks, B.now.read], [1, ['1.2'], ['sets']])
  const { id } = A.does.newSpec({ name: 'Mine' }); B.again(); B.does.remove(id)
  throws('a spec that another tab took away', () => { A.again(); A.does.write(id, { text: 'x' }) }, /no spec/)
}
{ // damaged work
  for (const raw of ['{"v":2,"solved":', 'null', '[]', '7', '""', '{"v":3}', '\0']) {
    const box = shelf({ [KEY]: raw }), C = open(box)
    is(`damaged work is put aside: ${JSON.stringify(raw)}`, [C.trouble, box.kept.get(KEY + '.broken')], ['broken', raw])
    C.does.mark(1, 1)
    is('and the course goes on', open(box).now.marks, ['1.1'])
  }
  const raw = 'x'.repeat(900), box = shelf({ [KEY]: raw }, 1000), C = open(box)
  C.does.mark(1, 1)
  is('damaged work that can’t be put aside is never written over', [box.kept.get(KEY), C.trouble], [raw, 'full'])
  const wild = { v: 2, solved: { '1/a': 'yes', '2/b': 5 }, answers: [1], marks: ['1.1', 'x', 4], at: [1], read: 'all', specs: [{ id: 'a', text: 'T' }, { text: 'no id' }, 9], look: { theme: 'pink', size: 21 }, asked: { q: -1 }, notes: { a: 3, b: 'ok' } }
  const W = open(shelf({ [KEY]: JSON.stringify(wild) })).now
  is('only what makes sense is kept', [W.solved, W.answers, W.marks, W.at, W.read, W.specs.length, W.look.theme, W.look.size, W.asked, W.notes], [{ '2/b': 5 }, {}, ['1.1'], null, [], 1, 'auto', 21, {}, { b: 'ok' }])
}
{ // no room, no store
  const box = shelf(), C = open(box); C.does.mark(1, 1); const old = box.kept.get(KEY); box.room = old.length + 5
  C.does.newSpec({ name: 'Big', text: 'y'.repeat(5000) })
  is('a full store says so, keeps the old work, and keeps the new work in the page', [C.trouble, box.kept.get(KEY) === old, C.now.specs.length], ['full', true, 2])
  box.room = Infinity; C.does.mark(1, 2)
  is('and saves again when there is room', [C.trouble, open(box).now.specs.length, open(box).now.marks], [null, 2, ['1.1', '1.2']])
  const off = open({ getItem() { throw 0 }, setItem() { throw 0 } })
  is('without a store the course still works', [off.trouble, off.does.lesson(1).id], ['off', 1])
}
{ // copies
  const box = shelf(), C = open(box)
  C.does.answer(4, at(C, 4).id, at(C, 4).answer); C.does.mark(2, 2)
  const copy = C.does.backup(), D = open(shelf()); D.does.mark(3, 3)
  is('a copy says what is in it', [D.does.look_at(copy).exercises, D.does.look_at(copy).marks, D.now.marks], [1, 1, ['3.3']])
  D.does.restore(copy)
  is('a copy comes back whole', { ...D.now }, { ...C.now })
  D.does.mark(5, 5); D.does.undo()
  is('undo brings back what was there', D.now.marks, ['3.3'])
  D.does.undo()
  is('undoing the undo loses nothing', D.now.marks, ['2.2', '5.5'])
  for (const no of ['', '{', '{}', '{"course":"tla-course"}', '{"course":"other","state":{"v":2}}', 'null']) throws(`not a copy: ${no}`, () => D.does.restore(no), /not a copy/)
  is('a refused copy changes nothing', D.now.marks, ['2.2', '5.5'])
  D.does.forget()
  is('starting again keeps specs and settings', [D.now.marks, D.now.specs.length], [[], 1])
}
{ // the course before this one
  const raw = JSON.stringify({ done: { sets: 1, logic: true, abp: false }, notes: { sets: 'my note' }, theme: 'dark' }), box = shelf({ 'tla-course-v1': raw }), C = open(box)
  is('old progress and notes come along', [C.now.read, C.now.notes, C.now.look.theme], [['sets', 'logic'], { sets: 'my note' }, 'dark'])
  C.does.mark(1, 1)
  is('and the old data stays as it was', box.kept.get('tla-course-v1'), raw)
  is('damaged old data does no harm', open(shelf({ 'tla-course-v1': '{{' })).now.read, [])
  const file = JSON.stringify({ done: { sets: true, abp: true }, notes: { sets: 'older', abp: 'mine' }, answers: {}, reading: {}, current: 'sets', theme: 'light', updatedAt: 5 }), seen = C.does.look_at(file)
  is('the file of the old app says what it holds', [seen.old, seen.read, seen.notes], [true, 2, 2])
  C.does.restore(file)
  is('and is added to the work that is there', [C.now.read, C.now.notes, C.now.marks, C.now.look.theme], [['sets', 'logic', 'abp'], { sets: 'my note', abp: 'mine' }, ['1.1'], 'dark'])
  C.does.undo()
  is('and can be undone', [C.now.read, C.now.notes], [['sets', 'logic'], { sets: 'my note' }])
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tla-course-test-')), data = path.join(dir, 'work.json'), CLI = path.resolve(import.meta.dirname, '../tools/tla-course.mjs')
const say = (...a) => { const r = spawnSync(process.execPath, [CLI, ...a, '--data', data], { encoding: 'utf8', input: '' }); let out = r.stdout; try { out = JSON.parse(r.stdout) } catch { } return { code: r.status, out, err: r.stderr } }
try { // the command line
  const C = open(shelf()), x = at(C, 4)
  is('it starts empty and writes nothing', [say('state').out.solved, fs.existsSync(data)], [[], false])
  is('a right answer', [say('answer', '4', x.id, x.answer).out.ok, say('state').out.exercises], [true, [`4/${x.id}`]])
  is('a wrong answer ends with 1', say('answer', '4', x.id, x.wrong[0].text).code, 1)
  is('an unknown command ends with 2', say('dance').code, 2)
  { const r = say('look', 'theme'); is('a command that lacks something says what it needs', [r.code, /look NAME VALUE/.test(r.err)], [2, true]) }
  is('an unknown lesson ends with 1', say('lesson', '99').code, 1)
  await Promise.all(Array.from({ length: 12 }, (_, i) => promisify(execFile)(process.execPath, [CLI, 'mark', '1', String(i + 1), '--data', data])))
  is('twelve commands at once lose nothing', say('state').out.marks.length, 12)
  is('no scraps are left beside the work', fs.readdirSync(dir), ['work.json'])
  const copy = path.join(dir, 'copy.json')
  say('backup', copy); say('forget')
  is('start again', say('state').out.marks.length, 0)
  is('undo', [say('undo').code, say('state').out.marks.length], [0, 12])
  say('forget'); is('restore', [say('restore', copy).out.marks, say('state').out.marks.length], [12, 12])
  fs.writeFileSync(path.join(dir, 'bad.json'), '{"course":')
  is('a damaged copy changes nothing', [say('restore', path.join(dir, 'bad.json')).code, say('state').out.marks.length], [1, 12])
  fs.writeFileSync(data, '{"v":2,"marks":["1.')
  const r = say('state'); is('damaged work is put aside with a warning', [r.out.marks, /could not be read/.test(r.err), fs.readFileSync(data + '.broken', 'utf8')], [[], true, '{"v":2,"marks":["1.'])
  say('mark', '1', '1'); fs.chmodSync(data, 0)
  is('work that can’t be opened is left alone', [say('mark', '1', '2').code, fs.statSync(data).mode & 0o777], [1, 0])
  fs.chmodSync(data, 0o600)
  is('and is still there', say('state').out.marks, ['1.1'])
  fs.writeFileSync(path.join(dir, 'Low.tla'), '---- MODULE Low ----\nTop == 3\n====\n'); fs.writeFileSync(path.join(dir, 'Up.tla'), '---- MODULE Up ----\nEXTENDS Integers, Low\nVARIABLE n\nInit == n = 0\nNext == n < 9 /\\ n\' = n + 1\nOk == n <= Top\n====\n'); fs.writeFileSync(path.join(dir, 'Up.cfg'), 'INIT Init\nNEXT Next\nINVARIANT Ok\n')
  const u = say('check', path.join(dir, 'Up.tla')); is('a spec in a file, with the one it uses', [u.code, u.out.verdict, u.out.name, u.out.trace.length], [1, 'breaks', 'Ok', 5])
  // closed in the middle of saving: the old work or the new, never half of it
  const child = i => new Promise(done => { const p = execFile(process.execPath, [CLI, 'mark', '2', String(i), '--data', data], () => done()); setTimeout(() => p.kill('SIGKILL'), 60 + i * 9) })
  for (let i = 1; i <= 24; i++) { await child(i); fs.rmSync(data + '.lock', { force: true }); if (JSON.parse(fs.readFileSync(data, 'utf8')).v !== 2) bad.push('a command that was stopped left half a file') }
  is('work survives commands that are stopped halfway', say('state').out.marks.includes('1.1'))
} finally { fs.rmSync(dir, { recursive: true, force: true }) }

console.log(`${good + bad.length} checks, ${bad.length} wrong`)
bad.forEach(b => console.log(b))
process.exitCode = bad.length ? 1 : 0
