// The map of the lessons, drawn from what each one needs.
import { $, $$, esc } from './show.js'
import { lessonLink } from './lesson.js'

const WIDE = 960
let spots = null
function place(heads) {
  const deep = {}, layers = [], spot = {}
  for (const l of heads) { deep[l.id] = l.needs.length ? 1 + Math.max(...l.needs.map(n => deep[n])) : 0; (layers[deep[l.id]] ??= []).push(l.id) }
  const put = row => row.forEach((id, i) => { spot[id] = { x: WIDE / 2 + (i - (row.length - 1) / 2) * 138, y: 60 + deep[id] * 100 } })
  layers.forEach(put)
  // each lesson moves towards its neighbours a few times, so fewer lines cross
  for (let k = 0; k < 12; k++) for (const row of k % 2 ? [...layers].reverse() : layers) {
    const want = Object.fromEntries(row.map(id => { const near = heads[id - 1][k % 2 ? 'opens' : 'needs']; return [id, near.length ? near.reduce((a, n) => a + spot[n].x, 0) / near.length : spot[id].x] }))
    row.sort((a, b) => want[a] - want[b]); put(row)
  }
  return { spot, high: 60 + layers.length * 100 }
}
const twoLines = t => { if (t.length < 20) return [t]; const cuts = [...t.matchAll(/ /g)].map(m => m.index).sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2)); return [t.slice(0, cuts[0]), t.slice(cuts[0] + 1)] }
const status = (C, n) => C.solvedOne(n) ? 'solved' : C.ready(n) ? 'ready' : 'later'

export function mapPage(C) {
  const { spot, high } = spots ??= place(C.heads)
  return `<div class="map"><div class="sheet"><svg width="${WIDE}" height="${high}" viewBox="0 0 ${WIDE} ${high}" role="group" aria-label="Map of the lessons">
    ${C.heads.flatMap(l => l.needs.map(n => { const a = spot[n], b = spot[l.id]; return `<path class="edge" data-e="${n}-${l.id}" d="M${a.x} ${a.y + 17}C${a.x} ${a.y + 62} ${b.x} ${b.y - 58} ${b.x} ${b.y - 19}"/>` })).join('')}
    ${C.heads.map(l => { const { x, y } = spot[l.id], s = status(C, l.id); return `<g class="node ${s}" data-n="${l.id}" tabindex="0" role="button" aria-label="Lesson ${l.id}, ${esc(l.title)}, ${{ solved: 'solved', ready: 'ready', later: 'needs others first' }[s]}"><circle cx="${x}" cy="${y}" r="16"/><text class="no" x="${x}" y="${y + 4.5}">${l.id}</text>${twoLines(l.title).map((t, i) => `<text class="tt" x="${x}" y="${y + 32 + i * 14}">${t}</text>`).join('')}</g>` }).join('')}</svg></div><aside aria-live="polite"></aside></div>`
}
export function pick(C, view, id) {
  const l = C.heads[id - 1], on = new Set(l.opens.map(o => `${id}-${o}`)), back = n => C.heads[n - 1].needs.forEach(k => { on.add(`${k}-${n}`); back(k) })
  back(id)
  for (const e of $$('.edge', view)) e.classList.toggle('on', on.has(e.dataset.e))
  for (const n of $$('.node', view)) n.classList.toggle('pick', +n.dataset.n === id)
  const list = (a, none) => a.length ? `<ul>${a.map(n => `<li>${lessonLink(C, n)}</li>`).join('')}</ul>` : none
  $('.map aside', view).innerHTML = `<h2>${l.title}</h2><p>After it you can ${l.can}.</p><dl class="facts"><dt>Needs</dt><dd>${list(l.needs, 'Nothing. You can start here.')}</dd><dt>Opens up</dt><dd>${list(l.opens, 'Nothing more. This is an end of the map.')}</dd><dt>Drawing</dt><dd>${l.draws}</dd><dt>What goes wrong</dt><dd>${l.breaks}</dd><dt>What you write</dt><dd>${l.write}</dd></dl><a class="btn main" href="#lesson/${id}">Open lesson ${id}</a>
    <p class="key"><span><i class="s"></i>solved</span><span><i></i>ready</span><span><i class="l"></i>needs others first</span></p>`
  const sheet = $('.map .sheet', view); if (sheet.scrollWidth > sheet.clientWidth) sheet.scrollLeft = spots.spot[id].x - sheet.clientWidth / 2
}
export const spotOf = id => spots.spot[id]
