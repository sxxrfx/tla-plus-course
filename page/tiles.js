// The bold parts of the course: one large thing on a tile, and its two charts.
import { $$, count, esc } from './show.js'

/** A few words as large as their tile allows. The style sheet divides the room by the number of letters. */
export const large = t => `<p class="large" style="--n:${t.length}">${esc(t)}</p>`

// Every part of a chart says its exact value in its label. The line below the chart shows it.
const chart = (kind, label, parts, note) => `<div><div class="chart ${kind}" tabindex="0" role="group" aria-label="${label}">${parts}</div><p class="note" role="status">${note}</p></div>`
/** Points at one part of a chart, or at none. */
export function point(chart, part) {
  const note = chart.nextElementSibling
  for (const x of $$('.at', chart)) x.classList.remove('at')
  part?.classList.add('at')
  note.dataset.say ??= note.textContent
  note.textContent = part?.getAttribute('aria-label') ?? note.dataset.say
}
export function pointKey(chart, key) {
  const all = $$('[aria-label]', chart), at = all.findIndex(x => x.matches('.at')), to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at < 0 ? all.length - 1 : at - 1, ArrowUp: at < 0 ? all.length - 1 : at - 1, Home: 0, End: all.length - 1 }[key]
  if (key === 'Enter') all[at]?.click()
  else if (to === undefined) return false
  else point(chart, all[Math.max(0, Math.min(all.length - 1, to))])
  return true
}

/** One cell for each lesson, one row for each chapter. Solved is filled, ready has an outline. */
export function progress(C, more = '') {
  const n = C.solved().length, all = C.heads.length
  const cell = (l, i) => { const s = C.solvedOne(l.id) ? 'solved' : C.ready(l.id) ? 'ready' : 'needs others first'; return `<a class="${s}" tabindex="-1" href="#lesson/${l.id}" style="--i:${i}" aria-label="${l.id} ${esc(l.title)}, ${s}"></a>` }
  return `<section class="tile lilac progress"><div>${large(`${n} of ${all}`)}<p>lessons solved.${more}</p></div>${chart('cells', 'Lessons, one row for each chapter', C.chapters.map((_, c) => `<div>${C.heads.filter(l => l.chapter === c).map(l => cell(l, l.id)).join('')}</div>`).join(''), n < all ? 'An outline means ready to start.' : 'Nothing is left.')}</section>`
}

/** How many new states were found after each step from the start. The step that broke a promise says so. */
export function columns(levels, { kind, trace = [] } = {}) {
  if (!levels) return ''
  const [mark, say] = kind === 'stuck' ? ['stuck here', 'here it is stuck'] : ['breaks here', 'here it breaks']
  const broken = kind && kind !== 'run' ? trace.length - 1 : -1, all = Array.from({ length: Math.max(levels.length, broken + 1) }, (_, i) => levels[i] ?? 0)
  if (all.length < 3 || broken < 0 && all.every(n => n === all[0])) return ''   // such a chart would say nothing
  const wide = Math.ceil(all.length / 24), bars = []
  for (let i = 0; i < all.length; i += wide) bars.push({ from: i, to: Math.min(i + wide, all.length) - 1, n: all.slice(i, i + wide).reduce((a, b) => a + b) })
  const most = Math.max(...bars.map(b => b.n), 1), on = broken < 0 ? bars.findIndex(b => b.n === most) : Math.floor(broken / wide)
  return chart('columns', 'New states after each step', bars.map((b, i) => `<span class="${i === on ? broken < 0 ? 'on' : 'on broke' : ''}" role="img" style="--i:${i}" aria-label="${b.to ? `After ${b.from < b.to ? `${b.from} to ${b.to} steps` : count(b.to, 'step')}` : 'At the start'}: ${count(b.n, 'new state')}${i === on && broken >= 0 ? `, and ${say}` : ''}">${i === on ? `<b class="${i * 2 > bars.length ? 'left' : ''}">${broken < 0 ? count(b.n, 'state') : mark}</b>` : ''}<i style="height:${b.n / most * 100}%"></i></span>`).join(''), 'New states after each step')
}

/** What the checker found in a spec of the reader's own. more stands below the words. */
export function found(r, more = '') {
  const at = r.trace.length, far = n => n ? `${count(n, 'step')} from the start` : 'before any step is made', name = esc(r.name ?? '')
  const tile = (look, big, say) => `<div class="tile ${look}">${big}<p>${say}</p>${more}${columns(r.levels, r)}</div>`
  if (r.verdict === 'holds') return tile('mint', large(r.states ? count(r.states, 'state') : 'It holds'), r.states > 1 ? `Every promise holds in each one. The furthest is ${far(r.levels.length - 1)}.` : r.states ? 'Every promise holds in it.' : '')
  if (r.verdict !== 'breaks') return tile('', `<h3 class="loud">${esc(r.head)}</h3>`, esc(r.say))
  if (!at) return tile('red', large('False'), esc(r.say))
  return tile('red', large(`State ${at}`), r.kind === 'stuck' ? `is stuck, ${far(at - 1)}. No step is possible there.`
    : r.kind === 'run' ? `${r.loop === at - 1 ? 'is where everything stops, for ever' : `goes back to state ${r.loop + 1}, again and again`}. This run never ends, and it breaks ${name}.`
      : r.kind === 'step' ? `is reached by a step that breaks ${name}, ${far(at - 1)}.` : `breaks ${name}, ${far(at - 1)}.`)
}
