#!/usr/bin/env node
// The course from the command line. It uses the same commands as the page, and answers in JSON.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { open } from './texts.mjs'

const HELP = `The TLA+ course from the command line. Every answer is JSON.

  state                          what is solved, what is ready, your specs and settings
  lessons                        every lesson, what it needs and what it opens up
  lesson N                       one lesson with its exercises and questions
  answer N EXERCISE [TEXT]       checks an answer; without TEXT it is read from standard input
  show N EXERCISE                our own answer
  ask N QUESTION CHOICE          answers a question in the text; choices count from 0
  mark N PARAGRAPH               marks a paragraph, or takes the mark away
  longer ID [off]                ticks an older text as read
  look NAME VALUE                theme, size, motion or maths
  search WORDS                   looks through lessons, words and paragraphs
  check FILE.tla [FILE.cfg]      checks a spec, together with the other specs in its folder that it uses;
                                 without a .cfg file it takes Init and Next
  specs                          your own specs, with their text
  new NAME [FILE.tla [FILE.cfg]] adds a spec of your own
  write ID FILE.tla [FILE.cfg]   writes a spec anew
  remove ID                      takes a spec away
  backup [FILE]                  a copy of your work, the same as the page makes
  look-at FILE                   says what is in a copy and changes nothing
  restore FILE                   puts a copy in place of your work
  forget                         starts again from lesson 1; your specs and old notes stay
  undo                           takes back the last restore, forget or remove
  screenshot SCREEN OUT.png [WxH] [SCRIPT.js]
                                 a picture of the page with your work in it, such as lesson/3 or map
  page                           where the page is

  --data FILE    where your work is kept (or TLA_COURSE_DATA)`

const args = process.argv.slice(2), flag = args.indexOf('--data')
const file = path.resolve(flag >= 0 ? args.splice(flag, 2)[1] ?? '' : process.env.TLA_COURSE_DATA ?? path.join(os.homedir(), '.tla-course-2', 'work.json'))
const [name, ...rest] = args, before = file + '.before'
const PAGE = path.resolve(import.meta.dirname, '../dist/index.html')

const stop = (error, code = 1) => { console.error(JSON.stringify({ error })); process.exit(code) }
const text = f => { try { return fs.readFileSync(f, 'utf8') } catch (x) { stop(`I can’t read ${f}: ${x.code}.`) } }
const say = x => console.log(typeof x === 'string' ? x : JSON.stringify(x, null, 1))

// Each thing kept is one file, written beside the old one first and then put in its place, so a crash leaves the old one whole.
const where = k => k === 'tla-course-2' ? file : k === 'tla-course-2.broken' ? file + '.broken' : null
const put = (f, t) => {
  fs.mkdirSync(path.dirname(f), { recursive: true })
  const fresh = `${f}.${process.pid}.new`, h = fs.openSync(fresh, 'w', 0o600)
  try { fs.writeFileSync(h, t); fs.fsyncSync(h) } catch (x) { fs.closeSync(h); fs.rmSync(fresh, { force: true }); throw x }
  fs.closeSync(h); fs.renameSync(fresh, f)
}
const box = {
  getItem(k) { try { return where(k) && fs.readFileSync(where(k), 'utf8') } catch (x) { if (x.code === 'ENOENT') return null; throw x } },
  setItem(k, t) { put(where(k), t) },
  removeItem(k) { fs.rmSync(where(k), { force: true }) },
}

// Two commands at once take turns, or the slower one would undo the other.
function locked(work) {
  const lock = file + '.lock'
  fs.mkdirSync(path.dirname(file), { recursive: true })
  for (let i = 0; ; i++) {
    try { fs.closeSync(fs.openSync(lock, 'wx')); break } catch (x) {
      if (x.code !== 'EEXIST') throw x
      try { if (Date.now() - fs.statSync(lock).mtimeMs > 30000) { fs.rmSync(lock, { force: true }); continue } } catch { continue }
      if (i > 600) stop('Another command is using your work.')
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50)
    }
  }
  process.on('exit', () => fs.rmSync(lock, { force: true }))
  return work()
}
const keep = () => { const now = box.getItem('tla-course-2'); if (now !== null) put(before, now); else fs.rmSync(before, { force: true }) }

function beside(f) {
  const files = {}, dir = path.dirname(path.resolve(f)), take = t => {
    for (const m of t.replace(/\\\*.*/g, '').matchAll(/\b(?:EXTENDS\s+(\w+(?:\s*,\s*\w+)*)|INSTANCE\s+(\w+))/g)) for (const n of (m[1] ?? m[2]).split(/[\s,]+/)) {
      const g = path.join(dir, n + '.tla')
      if (n && !files[n] && fs.existsSync(g)) take(files[n] = fs.readFileSync(g, 'utf8'))
    }
  }
  take(text(f))
  return files
}

const DOES = {
  state: C => C.does.state(), lessons: C => C.does.lessons(), lesson: (C, n) => C.does.lesson(+n),
  answer: (C, n, id, t) => C.does.answer(+n, id, t ?? fs.readFileSync(0, 'utf8')),
  show: (C, n, id) => ({ answer: C.does.show(+n, id) }), ask: (C, n, id, i) => C.does.ask(+n, id, +i),
  mark: (C, n, p) => C.does.mark(+n, +p), longer: (C, id, off) => C.does.longer(id, off !== 'off'),
  look: (C, k, v) => C.does.look(k, { true: true, false: false }[v] ?? (Number(v) || v)),
  search: (C, ...q) => C.does.search(q.join(' ')),
  check: (C, f, cfg) => C.does.check(text(f), cfg ? text(cfg) : f.endsWith('.tla') && fs.existsSync(f.slice(0, -3) + 'cfg') ? text(f.slice(0, -3) + 'cfg') : 'INIT Init\nNEXT Next', beside(f)),
  specs: C => C.now.specs,
  new: (C, name, f, cfg) => C.does.newSpec({ name, ...f && { text: text(f) }, ...cfg && { set: text(cfg) } }),
  write: (C, id, f, cfg) => { C.does.write(id, { text: text(f), ...cfg && { set: text(cfg) } }); return { id } },
  remove: (C, id) => { keep(); C.does.remove(id); return { removed: id } },
  backup: (C, f) => { const t = C.does.backup(); if (!f) return t; put(path.resolve(f), t); return { saved: path.resolve(f) } },
  'look-at': (C, f) => { const { state, ...x } = C.does.look_at(text(f)); return x },
  restore: (C, f) => { const t = text(f); C.does.look_at(t); keep(); const { state, ...x } = C.does.restore(t); return x },
  forget: C => { keep(); C.does.forget(); return { undo: 'tla-course undo' } },
  undo: () => { if (!fs.existsSync(before)) stop('There is nothing to take back.'); const old = fs.readFileSync(before, 'utf8'); keep(); put(file, old); return { undone: true } },
  page: () => ({ page: PAGE, built: fs.existsSync(PAGE) }),
  screenshot(C, screen, out, size = '1280x900', script) {
    if (!fs.existsSync(PAGE)) stop('There is no page yet. Run node tools/build.mjs first.')
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tla-course-')), js = path.join(dir, 'look.js')
    try {
      fs.writeFileSync(js, `(()=>{course.restore(${JSON.stringify(C.does.backup())});${script ? text(script) : ''}})()`)
      execFileSync('webshot', [`${pathToFileURL(PAGE)}#${screen}`, path.resolve(out), size, '1.5', js], { stdio: ['ignore', 'ignore', 'pipe'] })
    } catch (x) { stop(x.code === 'ENOENT' ? 'Pictures need the webshot command, and it isn’t here.' : `The picture failed: ${x.stderr || x.message}`) } finally { fs.rmSync(dir, { recursive: true, force: true }) }
    return { picture: path.resolve(out) }
  },
}

if (!name || ['help', '--help', '-h'].includes(name)) { console.log(HELP); process.exit(name ? 0 : 2) }
if (!Object.hasOwn(DOES, name)) stop(`I don’t know ${name}. Try: tla-course help`, 2)
const needs = HELP.match(new RegExp(`^  (${name}(?: [A-Z.]+)*)`, 'm'))[1]
if (rest.length < needs.split(' ').length - 1) stop(`This command needs more: ${needs}`, 2)
try {
  const r = locked(() => {
    const C = open(box), r = DOES[name](C, ...rest)
    if (C.trouble === 'broken') console.error(JSON.stringify({ warning: `Your saved work could not be read. The damaged text is in ${file}.broken` }))
    if (C.trouble === 'full') stop('Your work could not be saved. The old work is still there.')
    if (C.trouble === 'off') stop(`I can’t read ${file}, so nothing was changed.`)
    return r
  })
  say(r)
  if (r?.ok === false) process.exitCode = 1
} catch (x) { stop(x.message) }
