// The commands of tools/tla-course.mjs. The disk, the clock and the rest of the computer are handed in, so the tests can hand in others.
import path from 'node:path'
import { texts } from './texts.mjs'
import { openCourse, readFilms, readWords } from '../page/core.js'

export const HELP = `The TLA+ course from the command line. Every answer is JSON.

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
const PAGE = path.resolve(import.meta.dirname, '../dist/index.html'), WORK = 'tla-course-2'
class Stop extends Error { constructor(text, code = 1) { super(text); this.code = code } }

/** disk: the functions of node:fs. wait(ms) stands still. input() reads what is typed. picture(address, out, size, script) takes one.
    Gives { code, out, err }: how the command ends and what it prints. */
export function run(args, { disk, file, wait, now, pid, input, picture }) {
  args = [...args]
  const flag = args.indexOf('--data'), err = []
  if (flag >= 0) file = path.resolve(args.splice(flag, 2)[1] ?? '')
  const [name, ...rest] = args, before = file + '.before', lock = file + '.lock'
  const end = (code, out = '') => ({ code, out, err: err.join('\n') }), complain = x => err.push(JSON.stringify(x))
  const text = f => { try { return disk.readFileSync(f, 'utf8') } catch (x) { throw new Stop(`I can’t read ${f}: ${x.code}.`) } }

  // Each thing kept is one file, written beside the old one first and then put in its place, so a crash leaves the old one whole.
  const where = k => ({ [WORK]: file, [WORK + '.broken']: file + '.broken' })[k] ?? null
  const put = (f, t) => {
    disk.mkdirSync(path.dirname(f), { recursive: true })
    const fresh = `${f}.${pid}.new`, h = disk.openSync(fresh, 'w', 0o600)
    try { disk.writeFileSync(h, t); disk.fsyncSync(h) } catch (x) { disk.closeSync(h); disk.rmSync(fresh, { force: true }); throw x }
    disk.closeSync(h); disk.renameSync(fresh, f)
  }
  const box = {
    getItem(k) { try { return where(k) && disk.readFileSync(where(k), 'utf8') } catch (x) { if (x.code === 'ENOENT') return null; throw x } },
    setItem(k, t) { put(where(k), t) },
    removeItem(k) { disk.rmSync(where(k), { force: true }) },
  }
  const keep = () => { const was = box.getItem(WORK); if (was !== null) put(before, was); else disk.rmSync(before, { force: true }) }

  // Two commands at once take turns, or the slower one would undo the other. A lock older than half a minute was left by a crash.
  const locked = work => {
    disk.mkdirSync(path.dirname(file), { recursive: true })
    for (let i = 0; ; i++) {
      try { disk.closeSync(disk.openSync(lock, 'wx')); break } catch (x) {
        if (x.code !== 'EEXIST') throw x
        try { if (now() - disk.statSync(lock).mtimeMs > 30000) { disk.rmSync(lock, { force: true }); continue } } catch { continue }
        if (i > 600) throw new Stop('Another command is using your work.')
        wait(50)
      }
    }
    try { return work() } finally { disk.rmSync(lock, { force: true }) }
  }

  // the other specs in the folder that this one uses
  const beside = f => {
    const files = {}, dir = path.dirname(path.resolve(f)), take = t => {
      for (const m of t.replace(/\\\*.*/g, '').matchAll(/\b(?:EXTENDS\s+(\w+(?:\s*,\s*\w+)*)|INSTANCE\s+(\w+))/g)) for (const n of (m[1] ?? m[2]).split(/[\s,]+/)) {
        const g = path.join(dir, n + '.tla')
        if (n && !files[n] && disk.existsSync(g)) take(files[n] = text(g))
      }
    }
    take(text(f))
    return files
  }
  const settings = f => { const g = f.slice(0, -3) + 'cfg'; return f.endsWith('.tla') && disk.existsSync(g) ? text(g) : 'INIT Init\nNEXT Next' }

  const DOES = {
    state: C => C.does.state(), lessons: C => C.does.lessons(), lesson: (C, n) => C.does.lesson(+n),
    answer: (C, n, id, t) => C.does.answer(+n, id, t ?? input()),
    show: (C, n, id) => ({ answer: C.does.show(+n, id) }), ask: (C, n, id, i) => C.does.ask(+n, id, +i),
    mark: (C, n, p) => C.does.mark(+n, +p), longer: (C, id, off) => C.does.longer(id, off !== 'off'),
    look: (C, k, v) => C.does.look(k, { true: true, false: false }[v] ?? (Number(v) || v)),
    search: (C, ...q) => C.does.search(q.join(' ')),
    check: (C, f, cfg) => C.does.check(text(f), cfg ? text(cfg) : settings(f), beside(f)),
    specs: C => C.now.specs,
    new: (C, name, f, cfg) => C.does.newSpec({ name, ...f && { text: text(f) }, ...cfg && { set: text(cfg) } }),
    write: (C, id, f, cfg) => { C.does.write(id, { text: text(f), ...cfg && { set: text(cfg) } }); return { id } },
    remove: (C, id) => { keep(); C.does.remove(id); return { removed: id } },
    backup: (C, f) => { const t = C.does.backup(); if (!f) return t; put(path.resolve(f), t); return { saved: path.resolve(f) } },
    'look-at': (C, f) => { const { state, ...x } = C.does.look_at(text(f)); return x },
    restore: (C, f) => { const t = text(f); C.does.look_at(t); keep(); const { state, ...x } = C.does.restore(t); return x },
    forget: C => { keep(); C.does.forget(); return { undo: 'tla-course undo' } },
    undo: () => { if (!disk.existsSync(before)) throw new Stop('There is nothing to take back.'); const old = text(before); keep(); put(file, old); return { undone: true } },
    page: () => ({ page: PAGE, built: disk.existsSync(PAGE) }),
    screenshot(C, screen, out, size = '1280x900', script) {
      if (!disk.existsSync(PAGE)) throw new Stop('There is no page yet. Run node tools/build.mjs first.')
      picture(PAGE, screen, path.resolve(out), size, `(()=>{course.restore(${JSON.stringify(C.does.backup())});${script ? text(script) : ''}})()`)
      return { picture: path.resolve(out) }
    },
  }

  if (!name || ['help', '--help', '-h'].includes(name)) return end(name ? 0 : 2, HELP)
  try {
    if (!Object.hasOwn(DOES, name)) throw new Stop(`I don’t know ${name}. Try: tla-course help`, 2)
    const needs = HELP.match(new RegExp(`^  (${name}(?: [A-Z.]+)*)`, 'm'))[1]
    if (rest.length < needs.split(' ').length - 1) throw new Stop(`This command needs more: ${needs}`, 2)
    const t = texts(), r = locked(() => {
      const C = openCourse({ lessons: t.lessons, words: readWords(t.words), films: readFilms(t.films), chapters: t.chapters.trim().split('\n') }, box), r = DOES[name](C, ...rest)
      if (C.trouble === 'broken') complain({ warning: `Your saved work could not be read. The damaged text is in ${file}.broken` })
      if (C.trouble === 'full') throw new Stop('Your work could not be saved. The old work is still there.')
      if (C.trouble === 'off') throw new Stop(`I can’t read ${file}, so nothing was changed.`)
      return r
    })
    return end(r?.ok === false ? 1 : 0, typeof r === 'string' ? r : JSON.stringify(r, null, 1))
  } catch (x) { complain({ error: x.message }); return end(x.code === 2 ? 2 : 1) }
}
