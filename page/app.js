// The shell: which screen is open, clicks and keys, search, and the small window for a word or a sign.
import { $, $$, cap, code, count, esc, look, prose, SYMBOLS } from './show.js'
import { openCourse, readFilms, readWords, KEY } from './core.js'
import { bench, drawing, stopAll } from './bench.js'
import { finishLesson, keepAnswers, lessonAgain, lessonClick, lessonPage, wireLesson, writing } from './lesson.js'
import { mapPage, pick, spotOf } from './map.js'
import { practice, practiceAgain, practiceClick, practicePage, run, stopPractice } from './practice.js'
import { homePage, place, placePage, settingsPage, words, wordsPage } from './screens.js'
import { longerLinks, longerName, longerPage, longerClick, wireLonger } from './longer.js'
import { filesOf } from './text.js'
import { point, pointKey } from './tiles.js'
import { graph } from '../checker/graph.js'
import TEXTS from 'texts'

const C = openCourse({ lessons: TEXTS.lessons, words: readWords(TEXTS.words), films: readFilms(TEXTS.films), chapters: TEXTS.chapters.trim().split('\n') }, box())
const view = $('main'), root = document.documentElement
let route = [], open = null, copy = null, seen = false

function box() { try { localStorage.getItem(KEY); return localStorage } catch { return { getItem() { throw 0 }, setItem() { throw 0 } } } }

const NAV = [['home', 'Lessons'], ['map', 'Map'], ['practice', 'Practice'], ['words', 'Words'], ['place', 'My place'], ['settings', 'Settings']]
const NAMES = { lesson: 'home', longer: 'home', symbols: 'words' }
const links = () => NAV.map(([k, t]) => `<a href="#${k}"${(NAMES[route[0]] ?? route[0]) === k ? ' aria-current="page"' : ''}>${t}</a>`).join('')

const SCREENS = {
  home: { page: () => homePage(C), wire: () => {
    const hook = $('[data-hook]', view); if (hook) bench(hook, C.lesson(1), { spec: 'loose', draw: 'door', code: 'none', hello: 'Can you get this door into trouble? Try the buttons.', bad: 'Trouble. The door is open and the bolt sticks out. A checker finds this for you.' })
    overview()
  } },
  map: { page: () => mapPage(C), title: 'Map', wire: n => { const id = C.heads[n - 1] ? +n : place(C)?.[0] ?? 1; pick(C, view, id); if (n) scrollTo(0, spotOf(id).y - innerHeight / 2) } },
  lesson: { page: n => lessonPage(C, +n, l => longerLinks(C, l)), title: n => C.heads[n - 1].title, wire: (n, at) => { open = wireLesson(C, view, +n, spot(at)); stand(at) } },
  longer: { page: id => longerPage(C, id), title: () => 'The longer text', wire: (id, at) => wireLonger(C, view, id, at) },
  practice: { page: practicePage, title: 'Practice', wire: id => practice(C, view, id) },
  words: { page: () => wordsPage('words'), title: 'Words', wire: w => words(C, view, 'words', w) },
  symbols: { page: () => wordsPage('symbols'), title: 'Signs', wire: w => words(C, view, 'symbols', w) },
  place: { page: () => placePage(C, longerName), title: 'My place', wire: overview },
  settings: { page: () => settingsPage(C), title: 'Settings', wire() { } },
}
// the solved lessons light up one after another, the first time the reader sees them
function overview() {
  if (!seen) $('.progress', view)?.classList.add('fresh')
  seen = true
  for (const el of $$('[data-mini]', view)) {
    const l = C.lesson(+el.dataset.mini), b = l.blocks.find(b => b.draw && (b.spec || b.specs)), d = b && drawing(el, b.draw)
    if (d) d.draw(graph(...filesOf(l, b.spec ?? b.specs[0]), { most: 1 }).states[0].see, '', false, {})
    else el.remove()
  }
}

const read = () => { const [name, ...rest] = location.hash.slice(1).split('/').map(x => { try { return decodeURIComponent(x) } catch { return x } }); return name === 'lesson' && !C.heads[rest[0] - 1] || !SCREENS[name] ? ['home'] : name === 'symbols' ? [name, rest.join('/')] : [name, ...rest] }
// The first version named its lessons in the address, like #counter. Its links still work: they open the same text here.
function oldLink() { const id = location.hash.slice(1), was = Object.hasOwn(TEXTS.longer, id) && TEXTS.longer[id]; if (was) history.replaceState(null, '', `#longer/${was.length > 1 ? was[1] + '/' : ''}${id}`) }
function go() {
  oldLink()
  const next = read(), same = ['words', 'symbols', 'practice'].includes(next[0]) && next[0] === route[0]
  if (!same) leave()
  closePop(); closeOver()
  const before = route; route = next
  if (same) { if (route[0] === 'practice') { stopPractice(C); practice(C, view, route[1]) } else words(C, view, ...route); header(); return }
  if (before[0] === 'lesson' && before[1] === route[1] && route[0] === 'lesson') { finishLesson(); stand(route[2]); return }
  render()
  if (!(route[2] && (route[0] === 'lesson' || route[0] === 'longer'))) scrollTo(0, 0)
  if (before.length) view.focus({ preventScroll: true })
}
function leave() { stopAll(); if (route[0] === 'practice') stopPractice(C); if (route[0] === 'lesson') { keepAnswers(C, +route[1]); keepPlace() } open = null }
function render() {
  stopAll()
  const [name, ...rest] = route, s = SCREENS[name], l = C.now.look, title = typeof s.title === 'function' ? s.title(...rest) : s.title
  look.maths = l.maths
  root.classList.toggle('still', !l.motion); root.style.setProperty('--size', l.size + 'px')
  if (l.theme === 'auto') delete root.dataset.look; else root.dataset.look = l.theme
  document.title = title ? `${title}, TLA+ Course` : 'TLA+ Course'
  header(); bar()
  view.innerHTML = s.page(...rest)
  s.wire(...rest)
}
function header() { $('header nav').innerHTML = links() }

const BAR = {
  full: ['Your work can’t be saved, because the browser has no room left. Save a copy in a file before you close this page.', [['Save a copy', 'backup'], ['Try again', 'again']]],
  broken: ['Your saved work can’t be read. Nothing was deleted: the damaged text is still kept in this browser. Bring back a copy, or go on without it.', [['Bring back a copy', 'choose'], ['Save the damaged text', 'damaged'], ['Go on without it', 'calm']]],
  off: ['This browser doesn’t let the course save anything. You can read and try everything, and it is forgotten when you close the page.', [['Hide', 'calm']]],
}
function bar() { const b = BAR[C.trouble]; $('.bar').innerHTML = b ? `<p>${b[0]}</p>${b[1].map(([t, d]) => `<button class="btn" data-do="${d}">${t}</button>`).join('')}` : '' }
C.onchange(bar)

/* Where the reader is in a lesson */
const spot = at => at && document.getElementById(/^\d/.test(at) ? 'p' + at : at)
function stand(at) {
  const el = spot(at)
  if (el) el.scrollIntoView(); else if (at) scrollTo(0, 0)
  spy()
}
const here = () => { let p = 1; for (const x of $$('.para', view)) if (x.getBoundingClientRect().top < 160) p = +x.id.slice(1); return p }
function keepPlace() { if (route[0] === 'lesson') C.does.stand(+route[1], here()) }
function spy() {
  let cur = null
  for (const h of $$('.body h2[id], .ex', view)) if (h.getBoundingClientRect().top < 170) cur = h.id
  for (const m of $$('[data-head]', view)) m.toggleAttribute('aria-current', m.dataset.head === cur)
}
let waiting = 0
addEventListener('scroll', () => { closePop(); if (!waiting && route[0] === 'lesson') waiting = requestAnimationFrame(() => { waiting = 0; if (route[0] === 'lesson') spy() }) }, { passive: true })
addEventListener('pagehide', leave)
// WebKit can stop telling a tab about the others once that tab was loaded again, so a tab also looks when the reader comes back to it
document.addEventListener('visibilitychange', () => document.hidden ? keepPlace() : news())
addEventListener('storage', e => { if (e.key === KEY || e.key === null) news() })
function news() {
  const more = C.again(); bar()
  if (!more) return
  if (route[0] === 'lesson') lessonAgain(C, +route[1], view)
  else if (route[0] === 'practice') practiceAgain(C, view)
  else if (!(view.contains(document.activeElement) && document.activeElement.matches('textarea, input'))) render()
}

/* The small window for a word or a sign */
let pop = null, popFrom = null
function closePop() { pop?.remove(); popFrom?.removeAttribute('aria-expanded'); pop = popFrom = null }
function openPop(from, html) {
  const again = popFrom === from; closePop(); if (again) return
  pop = document.createElement('div'); pop.className = 'pop'; pop.setAttribute('role', 'dialog'); pop.innerHTML = html
  document.body.append(pop)
  const r = from.getBoundingClientRect(), x = Math.max(10, Math.min(r.left, innerWidth - pop.offsetWidth - 10)), below = r.bottom + pop.offsetHeight + 12 < innerHeight
  pop.style.left = x + scrollX + 'px'; pop.style.top = (below ? r.bottom + 6 : r.top - pop.offsetHeight - 6) + scrollY + 'px'
  popFrom = from; from.setAttribute('aria-expanded', 'true')
}
const wordPop = w => `<h3>${cap(w.word)}</h3><p>${prose(w.means)}</p><a href="#words/${encodeURIComponent(w.word)}">Open it in Words</a>`
const signPop = s => `<h3>${esc(s[0])} <small>typed ${esc(s[1])}</small></h3><p>Say “${s[2]}”.</p><a href="#symbols/${encodeURIComponent(s[1])}">Open it in Signs</a>`

/* Search */
let over = null, overFrom = null
function closeOver() { over?.remove(); over = null; if (overFrom?.isConnected) overFrom.focus({ preventScroll: true }); overFrom = null }
function search() {
  if (over) return closeOver()
  closePop(); overFrom = document.activeElement
  over = document.createElement('div'); over.className = 'over'
  over.innerHTML = '<div class="sheetbox" role="dialog" aria-modal="true" aria-label="Search"><input type="search" aria-label="Search the lessons and the words" placeholder="Search the lessons and the words" autocomplete="off" spellcheck="false"><div class="hits" role="listbox"></div></div>'
  document.body.append(over)
  const input = $('input', over), hits = $('.hits', over); let at = 0
  const mark = () => $$('a', hits).forEach((a, i) => { a.classList.toggle('on', i === at); if (i === at) a.scrollIntoView({ block: 'nearest' }) })
  const list = () => {
    const q = input.value, r = C.does.search(q); at = 0
    const part = (name, all, most) => all.length ? `<h3>${name}</h3>${all.slice(0, most).map(h => `<a href="#${esc(h.to)}"><span>${esc(h.text)}</span><small>${esc(h.at ?? h.also ?? '')}</small></a>`).join('')}` : ''
    hits.innerHTML = !q.trim() ? '' : part('Lessons', r.lessons, 6) + part('Words', r.words, 6) + part('In the text', r.places, 12) || `<p class="none">Nothing fits “${esc(q)}”.</p>`
    mark()
  }
  input.addEventListener('input', list)
  over.addEventListener('keydown', e => {
    const all = $$('a', hits)
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % (all.length || 1); mark() }
    else if (e.key === 'Enter' && all[at]) { e.preventDefault(); overFrom = null; const to = all[at].getAttribute('href'); if (to === location.hash) closeOver(); else location.hash = to }
    else if (e.key === 'Tab') { e.preventDefault(); input.focus() }
  })
  over.addEventListener('click', e => { if (e.target === over) closeOver(); else if (e.target.closest('a')) { overFrom = null; closeOver() } })
  input.focus()
}

/* Copies of the reader's work */
function save(text, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
const tell = (html, bad) => { if (route[0] !== 'settings') location.hash = 'settings'; setTimeout(() => { $('.told', view).innerHTML = `<div class="msg${bad ? ' bad' : ''}">${html}</div>`; $('.told', view).scrollIntoView({ block: 'center' }) }) }
const undo = '<div class="btns"><button class="btn" data-do="undo">Undo</button></div>'
let chooser = null   // held here, or the browser may throw the field away while the reader still looks for the file
function choose() {
  const f = chooser = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json'
  f.onchange = async () => {
    try {
      copy = await f.files[0].text()
      const x = C.does.look_at(copy)
      if (x.old) return tell(`<p>This file is from the old course. You read ${count(x.read, 'lesson')} and wrote ${count(x.notes, 'note')}. They are added to what you have now.</p><div class="btns"><button class="btn main" data-do="restore">Add them</button><button class="btn" data-do="settings">Leave it</button></div>`)
      tell(`<p>This copy holds ${count(x.exercises, 'solved exercise')}, ${count(x.specs, 'spec')} and ${count(x.marks, 'marked paragraph')}${x.saved ? `, saved on ${new Date(x.saved).toLocaleDateString('en-GB', { dateStyle: 'long' })}` : ''}. It takes the place of what you have now.</p><div class="btns"><button class="btn main" data-do="restore">Bring it back</button><button class="btn" data-do="settings">Leave it</button></div>`)
    } catch (x) { copy = null; tell(`<p>${esc(x.message)} Nothing has changed.</p>`, true) }
  }
  f.click()
}
const DOES = {
  search, choose,
  menu() { const m = $('.sheetnav'); if (m) return m.remove(); const n = document.createElement('nav'); n.className = 'sheetnav'; n.setAttribute('aria-label', 'Course'); n.innerHTML = links(); document.body.append(n) },
  backup() { save(C.does.backup(), `tla-course-${new Date().toLocaleDateString('sv-SE')}.json`) },
  damaged() { save(localStorage.getItem(KEY + '.broken') ?? '', 'tla-course-damaged.txt') },
  again() { C.does.look('motion', C.now.look.motion); bar() },
  calm() { C.calm(); bar() },
  settings: () => render(),
  restore() { const x = C.does.restore(copy); copy = null; render(); tell(`<p>${x.old ? 'Your notes are in My place, and the texts you have read are ticked.' : 'Your copy is back.'}</p>${undo}`) },
  forget() { C.does.forget(); render(); tell(`<p>The course starts again from lesson 1.</p>${undo}`) },
  undo() { C.does.undo(); render(); tell(`<p>Everything is as it was before.</p>${undo}`) },
}

document.addEventListener('click', e => {
  const t = e.target, sign = t.closest('[data-sym]'), b = t.closest('button, .node'), d = b?.dataset ?? {}
  if (!t.closest('.menu')) $('.sheetnav')?.remove()
  if (sign && !t.closest('textarea')) { const s = SYMBOLS.find(s => s[1] === sign.dataset.sym); if (s) return openPop(sign, signPop(s)) }
  if (pop && !pop.contains(t) && !d.w) closePop()
  if (!b) return
  if (d.do === 'word') { const w = C.word(d.w); if (w) openPop(b, wordPop(w)) }
  else if (d.do === 'light') { open?.light(+d.line); $('.bench', view)?.scrollIntoView({ block: 'nearest' }) }
  else if (d.n && b.matches('.node')) pick(C, view, +d.n)
  else if (d.look) { C.does.look(d.look, d.v === 'true' ? true : d.v === 'false' ? false : d.look === 'size' ? +d.v : d.v); render(); $(`[data-look="${d.look}"][data-v="${d.v}"]`, view)?.focus() }
  else if (route[0] === 'lesson' && lessonClick(C, +route[1], view, b)) return
  else if (route[0] === 'practice' && practiceClick(C, view, b)) return
  else if (route[0] === 'longer' && longerClick(C, view, b)) return
  else DOES[d.do]?.()
})
document.addEventListener('dblclick', e => { const n = e.target.closest('.node'); if (n) location.hash = `lesson/${n.dataset.n}` })
document.addEventListener('keydown', e => {
  const t = e.target, typing = t.matches('input, textarea')
  if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); search() }
  else if (e.key === 'Escape') { if (over) closeOver(); else { popFrom?.focus?.({ preventScroll: true }); closePop(); $('.sheetnav')?.remove() } }
  else if (e.key === '/' && !typing && !over) { e.preventDefault(); search() }
  else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && t.matches('textarea')) { e.preventDefault(); if (route[0] === 'practice') run(C, view); else $('[data-do=check]', t.closest('.ex'))?.click() }
  else if (e.key === 'Enter' && t.matches('textarea') && !e.shiftKey) { const lead = /^[ ]*/.exec(t.value.slice(t.value.lastIndexOf('\n', t.selectionStart - 1) + 1, t.selectionStart))[0]; if (lead) { e.preventDefault(); document.execCommand('insertText', false, '\n' + lead) } }
  else if ((e.key === 'Enter' || e.key === ' ') && t.matches('.node')) { e.preventDefault(); pick(C, view, +t.dataset.n) }
})
/* Charts: the part under the pointer, or reached with the arrow keys, says its exact value */
view.addEventListener('pointerover', e => { const c = e.target.closest('.chart'); if (c) point(c, e.target.closest('.chart [aria-label]')) })
for (const gone of ['pointerout', 'focusout']) view.addEventListener(gone, e => { const c = e.target.closest('.chart'); if (c && !c.contains(e.relatedTarget)) point(c) })
view.addEventListener('keydown', e => { if (e.target.matches('.chart') && pointKey(e.target, e.key)) e.preventDefault() })
view.addEventListener('input', e => {
  if (e.target.matches('.field input')) words(C, view, route[0], route[1])
  else if (e.target.matches('.ex textarea')) writing(C, +route[1], e.target)
})
view.addEventListener('practice', e => {
  const s = e.detail.spec, extra = s.with?.length ? s.with.map(w => C.lesson(+route[1]).specs[w]) : [], add = x => C.does.newSpec({ name: x.module, text: `---- MODULE ${x.module} ----\n${x.text.trim()}\n====`, set: x.set.trim() }).id
  for (const x of extra) if (!C.now.specs.some(y => y.text.includes(`MODULE ${x.module} `))) add(x)
  location.hash = `practice/${add(s)}`
})
addEventListener('hashchange', go)
// the same commands for a script: the screen follows whatever they change
window.course = { open: r => { location.hash = r; return r }, route: () => location.hash.slice(1) || 'home' }
for (const [k, f] of Object.entries(C.does)) window.course[k] = (...a) => { const was = C.now, r = f(...a); if (C.now !== was) render(); return r }
go()
root.classList.remove('boot')
