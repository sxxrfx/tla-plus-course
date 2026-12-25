// The longer text: the old course, kept in a second file that is fetched when somebody opens it.
import { $, $$, esc } from './show.js'
import { figure } from './figures.js'
import TEXTS from 'texts'

let pages = null, coming = null
export async function unpack(base64) {
  const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0))
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
}
// a script tag, because a page opened from a folder may not fetch its neighbours
const load = () => coming ??= new Promise((yes, no) => {
  globalThis.longer = async text => { pages = JSON.parse(await unpack(text)); yes() }
  const s = document.createElement('script'); s.src = 'longer.js'; s.onerror = () => { coming = null; s.remove(); no() }; document.head.append(s)
})

// id: [title] for a text, [title, text it is in, level, field] for a problem
const NAMES = TEXTS.longer
export function longerLinks(C, l) {
  const item = id => `<li><a href="#longer/${id}">${NAMES[id][0]}${C.now.read.includes(id) ? ' <small>Read</small>' : ''}</a></li>`
  return (l.longer.length ? `<section class="more"><h2>The longer text</h2><p class="hint">The older course says this again at more length, and with more to try.</p><ul>${l.longer.map(item).join('')}</ul></section>` : '')
    + (l.problems.length ? `<section class="more"><h2>More problems</h2><ul>${l.problems.map(p => { const [t, set, level, domain] = NAMES[p]; return `<li><a href="#longer/${set}/${p}">${t}<small>${level}, ${domain}</small></a></li>` }).join('')}</ul></section>` : '')
}
export const longerPage = (C, id) => `<div class="page">${NAMES[id] ? '<article class="old" aria-busy="true"><p class="hint">Opening the longer text</p></article>' : '<h1>There is no such text</h1><p class="lead"><a href="#home">All lessons</a></p>'}</div>`

export async function wireLonger(C, view, id, at) {
  const host = $('.old', view); if (!host) return
  try { if (!pages) await load() } catch {
    host.innerHTML = '<h1>The longer text isn’t here</h1><p>It is in a file called longer.js, next to this page. Put that file back and open this again. The lessons work without it.</p><button class="btn" data-do="settings">Try again</button>'
    return
  }
  if (!host.isConnected) return
  const { html, figures } = pages[id], from = C.heads.find(l => l.longer.includes(id) || l.problems.some(p => NAMES[p][1] === id)), names = Object.keys(figures)
  host.removeAttribute('aria-busy')
  host.innerHTML = (from ? `<p><a href="#lesson/${from.id}">Lesson ${from.id}, ${from.title}</a></p>` : '') + html
    .replace(/<!--fig:([\w-]+)-->/g, (_, n) => figures[n] ? `<figure id="fig-${n}">${figure(figures[n])}<figcaption>Figure ${names.indexOf(n) + 1}. ${link(figures[n].caption ?? '', id, names)}</figcaption></figure>` : '')
    .replace(/<pre><code>([\s\S]*?)<\/code><\/pre>/g, (all, t) => /MODULE \w+/.test(t) ? `${all}<button class="btn" data-do="take">Open in Practice</button>` : all)
    .replace(/{{[^}]*}}/g, t => link(t, id, names))
    + `<div class="btns"><button class="btn" data-do="read">${C.now.read.includes(id) ? 'Not read after all' : 'I have read this'}</button></div>`
  for (const d of $$('details', host)) if (!d.querySelector('summary')) d.open = true
  const to = at && document.getElementById(at); if (to) to.scrollIntoView(); else scrollTo(0, 0)
}
const link = (t, here, names) => t.replace(/{{(\w+):([\w-]+)}}/g, (_, k, x) => k === 'fig' ? names.includes(x) ? `<a href="#longer/${here}/fig-${x}">figure ${names.indexOf(x) + 1}</a>` : 'the figure'
  : NAMES[x] ? `<a href="#longer/${NAMES[x].length > 1 ? NAMES[x][1] + '/' : ''}${x}">${NAMES[x][0]}</a>` : esc(x))

const plain = s => s.trim().toLowerCase().replace(/[\s,]+/g, ' ')
export function longerClick(C, view, b) {
  const q = b.closest('.quiz, .numcheck'), d = b.dataset, [, id] = location.hash.slice(1).split('/')
  if (d.do === 'read') { const on = !C.now.read.includes(id); C.does.longer(id, on); b.textContent = on ? 'Not read after all' : 'I have read this'; return true }
  if (d.do === 'take') {
    const text = b.previousElementSibling.textContent, name = /MODULE (\w+)/.exec(text)[1]
    const { id } = C.does.newSpec({ name, text, set: (/^Spec ==/m.test(text) ? 'SPECIFICATION Spec' : 'INIT Init\nNEXT Next') }); location.hash = `practice/${id}`
    return true
  }
  if (!q || !q.dataset.answer) return false
  const out = $('.quiz-feedback', q), quiz = q.matches('.quiz'), mine = quiz ? $('input:checked', q)?.value : $('input', q).value
  if (!mine?.trim()) { out.textContent = quiz ? 'Choose an answer first.' : 'Type an answer first.'; return true }
  const right = quiz ? mine === q.dataset.answer : q.dataset.answer.split('|').some(a => plain(a) === plain(mine))
  out.innerHTML = right || quiz ? `<b>${right ? 'Right.' : 'No.'}</b> ` + esc(q.dataset.explain) : `<b>No.</b> ${esc(q.dataset.retry ?? '')}`
  return true
}
