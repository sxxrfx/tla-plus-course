// Practice: the reader's own specs, and the checker beside them.
import { $, count, esc, SYMBOLS } from './show.js'
import { bench } from './bench.js'

let id = null, gone = null, work = null, late = 0
const now = C => C.now.specs.find(s => s.id === id)
export const stopPractice = C => { save(C); work?.stop(); work = null }
const btn = (label, doing, more = '') => `<button class="btn ${more}" data-do="${doing}">${label}</button>`

export const practicePage = () => '<div class="practice"><div class="files"></div><div class="write"></div><div class="answer" aria-live="polite"></div></div>'

function save(C) {
  if (!late) return
  clearTimeout(late); late = 0
  const t = $('.text textarea'), s = now(C); if (!t || !s) return
  C.does.write(id, { text: t.value, set: $('.sets textarea').value })
}
export function practice(C, view, want) {
  if (want && C.now.specs.some(s => s.id === want)) id = want
  if (!now(C)) id = C.now.specs[0]?.id ?? null
  files(C, view)
  const s = now(C), box = $('.write', view)
  if (!s) { box.innerHTML = '<p class="none">You have no specs. Start a new one, and it will open here.</p>'; $('.answer', view).innerHTML = ''; return }
  box.innerHTML = `<div class="head"><input value="${esc(s.name)}" aria-label="Name" maxlength="80">${btn('Check', 'run', 'main')}</div>
    <div class="text"><div class="nos" aria-hidden="true"></div><textarea spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" wrap="off" aria-label="Spec"></textarea></div>
    <div class="keys">${SYMBOLS.map(([a, b, c]) => `<button data-key="${esc(b)}" title="${c}, typed ${esc(b)}">${a}</button>`).join('')}</div>
    <label class="sets">What to check<textarea rows="4" spellcheck="false" autocapitalize="off" autocorrect="off" wrap="off"></textarea></label>`
  $('.text textarea', box).value = s.text; $('.sets textarea', box).value = s.set
  numbers(null)
  box.oninput = e => {
    if (e.target.matches('input')) return C.does.write(id, { name: e.target.value || 'Spec' }), files(C, view)
    const had = work || s.result || $('.answer .res')
    work?.stop(); work = null; numbers(null)
    clearTimeout(late); late = setTimeout(() => { save(C); files(C, view) }, 300)
    if (had) idle(view)
  }
  idle(view)
}
const idle = view => { $('.answer', view).innerHTML = '<p class="hint">Press Check. The checker goes to every state that can be reached and tests every promise in each one.</p>' }
function files(C, view) {
  $('.files', view).innerHTML = `<div class="btns">${btn('New spec', 'new')}</div>${gone ? `<div class="undo"><span>Deleted “${esc(gone.spec.name)}”</span><button class="link" data-do="putback">Undo</button></div>` : ''}<ul>${C.now.specs.map(x => `<li><a href="#practice/${x.id}"${x.id === id ? ' aria-current="true"' : ''}>${esc(x.name)}<small class="${x.result && !x.result.ok ? 'bad' : ''}">${x.result ? esc(x.result.head) : 'Not checked yet'}</small></a><button class="del" data-del="${x.id}" aria-label="Delete ${esc(x.name)}" title="Delete">×</button></li>`).join('')}</ul>`
}
function numbers(bad) {
  const t = $('.text textarea'), n = t.value.split('\n').length
  $('.nos').innerHTML = Array.from({ length: n }, (_, i) => `<b${bad === i + 1 ? ' class="bad"' : ''}>${i + 1}</b>`).join('')
  t.rows = n
}
export function run(C, view) {
  save(C)
  const s = now(C), out = $('.answer', view); if (!s) return
  if (!s.text.trim()) { out.innerHTML = '<div class="res"><div class="head"><h3>Nothing is written yet</h3></div></div>'; return }
  out.innerHTML = `<div class="res"><div class="head"><h3>Checking</h3><p data-n></p></div><div class="busy"><i></i></div>${btn('Stop', 'halt')}</div>`
  work = C.run(id, r => {
    if (!out.isConnected) return
    if (!r.done) { $('[data-n]', out).textContent = `${count(r.states, 'state')} so far`; return }
    work = null
    const root = /-{4,} *MODULE +(\w+)/.exec(s.text)?.[1] ?? 'Spec', set = r.module === '.cfg', mine = set || !r.module || r.module === root, line = r.at && mine ? r.at[0] : null, text = line && (set ? s.set : s.text).split('\n')[line - 1]
    out.innerHTML = `<div class="res ${r.ok ? 'ok' : 'no'}"><div class="head"><h3>${esc(r.head)}</h3><p>${esc(r.say)}${r.at && !mine ? ` Look at line ${r.at[0]} of ${esc(r.module)}.` : ''}</p></div>${text ? `<button class="where" data-line="${line}"${set ? ' data-set' : ''}><b>Line ${line}${set ? ' of What to check' : ''}</b>${esc(text.trim())}</button>` : ''}${r.unsupported ? '<p class="hint">This is a gap in this checker, and may be fine TLA+. The TLA+ tools can check it.</p>' : ''}${r.trace.length ? '<div class="bench"></div>' : ''}</div>`
    if (r.trace.length) { const b = bench($('.bench', out), { specs: { it: { text: s.text, labels: {} } } }, { spec: 'it', trace: r.trace, loop: r.loop, kind: r.kind, names: r.names, bad: r.verdict === 'senseless' ? r.message : undefined }); b.to(b.length - 1) }
    numbers(r.ok || set ? null : line); files(C, view)
  })
}
export function practiceClick(C, view, b) {
  const d = b.dataset
  if (d.do === 'run') run(C, view)
  else if (d.do === 'halt') { work?.stop(); work = null; $('.answer', view).innerHTML = '<div class="res"><div class="head"><h3>Stopped</h3><p>Nothing is known about the states I had not seen.</p></div></div>' }
  else if (d.do === 'new') { save(C); id = C.does.newSpec().id; location.hash = `practice/${id}` }
  else if (d.do === 'putback') { C.does.putBack(gone); id = gone.spec.id; gone = null; practice(C, view); location.hash = `practice/${id}` }
  else if (d.del) { save(C); gone = C.does.remove(d.del); work?.stop(); work = null; practice(C, view) }
  else if (d.key) { $('.text textarea', view).focus(); document.execCommand('insertText', false, d.key) }
  else if (d.line) {
    const t = $('set' in d ? '.sets textarea' : '.text textarea', view), rows = t.value.split('\n'), from = rows.slice(0, d.line - 1).join('\n').length + (d.line > 1 ? 1 : 0)
    t.focus(); t.setSelectionRange(from, from + rows[d.line - 1].length)
  } else return false
  return true
}
