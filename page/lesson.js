// A lesson: its text, its benches, its questions and its exercises.
import { $, $$, cap, code, esc, prose, SYMBOLS } from './show.js'
import { bare, filesOf, gloss, places } from './text.js'
import { bench, drawing, everyRun, everyState } from './bench.js'
import { worth } from '../checker/graph.js'
import { columns, progress } from './tiles.js'

const btn = (label, doing, more = '') => `<button class="btn ${more}" data-do="${doing}">${label}</button>`
const an = w => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w
export const lessonLink = (C, n) => `<a href="#lesson/${n}"${C.solvedOne(n) ? ' class="ok"' : ''}>${n} ${C.heads[n - 1].title}</a>`
const listing = t => t.split('\n').map(l => `<div class="ln"><b></b><span>${code(l)}</span></div>`).join('')

const BLOCK = {
  h: (b, c) => { const id = 'h' + c.heads.length; c.heads.push([id, prose(b.text)]); return `<h2 id="${id}">${prose(b.text)}</h2>` },
  p: (b, c) => { const p = ++c.p, m = `${c.l.id}.${p}`; return `<div class="para" id="p${p}"><button class="pn" data-do="mark" data-p="${p}" aria-pressed="${c.C.now.marks.includes(m)}" aria-label="Mark paragraph ${m}" title="Mark this paragraph">${m}</button><p>${prose(b.text)}</p></div>` },
  def: b => `<div class="def"><p><b>${cap(b.word)}.</b> ${prose(b.means)}</p>${b.not ? `<p class="not"><b>Not ${an(b.word)}:</b> ${prose(b.not)}</p>` : ''}</div>`,
  bench: (b, c, i) => `${b.swap ? `<div class="bench"><div class="swap"><div class="seg" role="group" aria-label="Which machine">${[b.left, b.right].map((t, k) => `<button data-swap="${k}" aria-pressed="${!k}">${t}</button>`).join('')}</div></div><div data-b="${i}"></div></div>` : `<div class="bench" data-b="${i}"></div>`}<p class="cap">${prose(b.cap)}</p>`,
  all: (b, c, i) => `<div data-b="${i}"></div><p class="cap">${prose(b.cap)}</p>`,
  pair: (b, c, i) => `<div class="two"><div class="bad"><h3>${b.left ?? 'Fails'}</h3><div class="bench" data-b="${i}" data-side="0"></div></div><div class="good"><h3>${b.right ?? 'Works'}</h3><div class="bench" data-b="${i}" data-side="1"></div></div></div><p class="cap">${prose(b.cap)}</p>`,
  read: (b, c) => {
    const s = c.l.specs[b.spec], lines = s.text.split('\n'), want = b.only.length ? c.lines(s, b.only) : lines.map((_, i) => i)
    return `<div class="read">${want.filter(i => bare(lines[i]).trim()).map(i => `<div><b>${i + 1}</b><code>${code(bare(lines[i]))}</code><p>${esc(gloss(lines[i]))}</p></div>`).join('')}</div>`
  },
  code: b => `<div class="formula"><code>${code(b.code)}</code>${b.say ? `<p>${prose(b.say)}</p>` : ''}</div>`,
  calc: (b, c, i) => `<div class="calc" data-calc="${i}">${b.sums.map(x => `<div><input value="${esc(x.text)}" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Type something else to work it out"><output></output>${x.say ? `<p>${prose(x.say)}</p>` : ''}</div>`).join('')}</div>`,
  table: b => `<div class="tab"><table><tr>${b.head.map(h => `<th scope="col">${prose(h)}</th>`).join('')}</tr>${b.rows.map(r => `<tr>${r.map(x => `<td>${prose(x)}</td>`).join('')}</tr>`).join('')}</table></div>`,
  two: b => `<div class="two">${b.items.map(x => `<div class="${x.good ? 'good' : 'bad'}"><h3>${x.good ? 'Works' : 'Fails'}</h3><div class="lines">${listing(x.code)}</div><p class="verdict">${prose(x.say ?? '')}</p></div>`).join('')}</div>`,
  ask: (b, c) => `<div class="ask" id="q-${b.id}" data-q="${b.id}"><h3>${prose(b.ask)}</h3><ul>${b.options.map((o, i) => `<li><button data-opt="${i}"><span>${prose(o.text)}</span> <b></b></button></li>`).join('')}</ul><p class="why" role="status"></p></div>`,
  ex: (x, c) => {
    c.heads.push(['ex-' + x.id, x.title])
    const k = `${c.l.id}/${x.id}`, done = c.C.now.solved[k]
    return `<section class="ex" id="ex-${x.id}" data-ex="${x.id}"><h2>${x.title}</h2>${done ? '<p class="hint">You have solved this one. You can do it again.</p>' : ''}${x.ask.map(a => `<p>${prose(a)}</p>`).join('')}${x.pick
      ? `<div class="picks">${x.pick.map((o, i) => `<button data-pick="${i}"><span class="draw"></span><span>${prose(o.text.replace(/^\{"[^}]*\} */, ''))}</span></button>`).join('')}</div><p class="why" role="status"></p>`
      : `<div class="editor">${x.given ? `<div class="given">${code(x.given)}</div>` : ''}<textarea spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" aria-label="Your answer">${esc(c.C.now.answers[k] ?? x.start)}</textarea>${keys(x)}</div>
        <div class="after">${btn('Check', 'check', 'main')}${x.hints.length ? btn('Give me a hint', 'hint') : ''}${btn('Show the answer', 'show')}${c.C.now.answers[k] ? btn('Start over', 'over') : ''}</div><div class="hints"></div><div class="result" role="status"></div>`}</section>`
  },
}
BLOCK.runs = BLOCK.all
const keys = x => {
  const t = ' ' + x.answer + ' ' + x.given + ' ', need = SYMBOLS.filter(([, typed]) => ['/\\', "'"].includes(typed) || (/^\\[A-Za-z]/.test(typed) ? t.includes(typed + ' ') : t.includes(typed)))
  return `<div class="keys">${[...need.map(s => [s[1], s[2]]), ...(/UNCHANGED/.test(t) ? [['UNCHANGED', 'stays the same']] : []), ...(/EXCEPT/.test(t) ? [['EXCEPT', 'except']] : [])].map(([typed, said]) => `<button data-key="${esc(typed)}" title="${esc(said)}">${esc(typed)}</button>`).join('')}</div>`
}

export function lessonPage(C, n, longer) {
  const l = C.lesson(n), c = { C, l, p: 0, heads: [], lines: (s, only) => { const at = places(s.text); return only.flatMap(n => { const [a, b] = at[n]; return Array.from({ length: b - a + 1 }, (_, i) => a - 1 + i) }) } }
  const body = l.blocks.map((b, i) => BLOCK[b.k](b, c, i)).join('')
  const list = (a, none) => a.length ? `<ul>${a.map(k => `<li>${lessonLink(C, k)}</li>`).join('')}</ul>` : `<p>${none}</p>`
  return `<article class="lesson"><div class="body"><div class="top"><span class="big" aria-hidden="true">${n}</span><h1>${l.title}</h1><p>After this lesson you can ${l.can}.</p></div>${body}
    ${longer(l)}<div class="next">${nextRows(C, n)}</div></div>
    <aside class="side"><section><h3>Needs</h3>${list(l.needs, 'Nothing')}</section><section><h3>Opens up</h3>${list(l.opens, 'An end of the map')}</section>
    <section class="secs"><h3>On this page</h3><ul>${c.heads.map(([id, t]) => `<li><button class="link" data-head="${id}">${t}</button></li>`).join('')}</ul></section>
    <section><a href="#map/${n}">Show on the map</a></section>${l.film ? `<section><h3>Lamport’s lecture</h3>${l.film.map(f => `<p>${film(C.films[f])}</p>`).join('')}</section>` : ''}</aside></article>`
}
export const film = f => `<a href="https://www.youtube.com/watch?v=${f.yt}" target="_blank" rel="noopener noreferrer">${f.title}</a> <small>(${f.long})</small>`

export function nextRows(C, n) {
  if (!C.solvedOne(n)) return ''
  const opens = C.heads[n - 1].opens, list = opens.length ? opens : C.heads.filter(l => C.ready(l.id)).slice(0, 3).map(l => l.id)
  return `${progress(C, ` You can now ${C.heads[n - 1].can}.`)}<h2>${opens.length ? 'What it opens up' : list.length ? 'Where to go now' : 'You have solved every lesson'}</h2>${list.map(k => `<div class="row"><span class="n">${k}</span><a class="t" href="#lesson/${k}">${C.heads[k - 1].title}</a><span class="m">${C.solvedOne(k) ? 'Solved' : ''}</span></div>`).join('')}`
}

let finish = () => { }
/** Makes the machines that still wait further down, so that nothing moves when the reader goes there. */
export const finishLesson = () => finish()
/** Makes the machines of a lesson. What the reader sees first is ready at once, and the rest a moment later. goal is where they want to stand. */
export function wireLesson(C, view, n, goal) {
  const l = C.lesson(n), first = [], page = $('.lesson', view), later = []
  const machine = el => {
    const b = l.blocks[el.dataset.b]
    if (b.k === 'all') everyState(el, l, b)
    else if (b.k === 'runs') everyRun(el, l, b)
    else if (b.k === 'pair') { const k = +el.dataset.side; bench(el, l, k ? { ...b, spec: b.specs[1] } : { ...b, spec: b.specs[0], run: 'check' }) }
    else {
      let host = el
      const make = spec => { const fresh = el.cloneNode(); host.replaceWith(fresh); host = fresh; return bench(host, l, { ...b, spec }) }
      let now = b.swap ? make(b.spec) : bench(el, l, b)
      first.push(k => now.light(k))
      if (b.swap) for (const s of $$('[data-swap]', view)) s.addEventListener('click', () => { for (const o of $$('[data-swap]', view)) o.setAttribute('aria-pressed', o === s); now = make(+s.dataset.swap ? b.swap : b.spec) })
    }
  }
  const sums = el => {
    const b = l.blocks[el.dataset.calc], files = b.spec ? filesOf(l, b.spec) : [{ Sum: '---- MODULE Sum ----\nEXTENDS Integers, Sequences, FiniteSets\n====' }, 'Sum', '']
    for (const x of $$('div', el)) {
      const put = () => { const w = worth(...files, $('input', x).value), out = $('output', x); out.textContent = w.value ?? w.trouble; out.className = w.trouble ? 'no' : '' }
      $('input', x).addEventListener('input', put); put()
    }
  }
  const wire = el => el.dataset.b ? machine(el) : sums(el), top = el => el.getBoundingClientRect().top
  for (const el of $$('[data-b], [data-calc]', view)) if (later.length || top(el) > (goal ? top(goal) : 0) + innerHeight) later.push(el); else wire(el)
  const next = () => { if (!page.isConnected) return; if (later.length) wire(later.shift()); if (later.length) setTimeout(next); else page.removeAttribute('aria-busy') }
  finish = () => { while (later.length) wire(later.shift()) }
  if (later.length) { page.setAttribute('aria-busy', 'true'); setTimeout(next, 30) }
  for (const el of $$('.ex', view)) {
    const x = l.blocks.find(b => b.k === 'ex' && b.id === el.dataset.ex)
    if (x.pick) $$('[data-pick]', el).forEach((b, i) => { const see = /^\{"[^}]*\}/.exec(x.pick[i].text), host = $('.draw', b); if (see && x.draw) { const see1 = JSON.parse(see[0]); drawing(host, x.draw)?.draw(see1, '', false, {}) } else host.remove() })
    else { const t = $('textarea', el); t.kept = t.value; fit(t) }
  }
  return { light: k => { finish(); first[0]?.(k) } }
}
let late = 0
const typed = new Set()
/** Keeps every answer that is being written: a moment after the last key, and when the reader leaves. */
export function keepAnswers(C, n) { clearTimeout(late); for (const t of typed) C.does.draft(n, t.closest('.ex').dataset.ex, t.kept = t.value); typed.clear() }
export function writing(C, n, t) { fit(t); typed.add(t); clearTimeout(late); late = setTimeout(() => keepAnswers(C, n), 300) }
/** Another tab has saved something. An answer that is being written here stays. */
export function lessonAgain(C, n, view) {
  keepAnswers(C, n)
  $('.next', view).innerHTML = nextRows(C, n)
  for (const b of $$('.pn', view)) b.setAttribute('aria-pressed', C.now.marks.includes(`${n}.${b.dataset.p}`))
  for (const a of $$('.side a[href^="#lesson/"]', view)) a.classList.toggle('ok', C.solvedOne(+a.hash.slice(8)))
  for (const t of $$('.ex textarea', view)) { const now = C.now.answers[`${n}/${t.closest('.ex').dataset.ex}`]; if (now !== undefined && t.value === t.kept) { t.value = t.kept = now; fit(t) } }
}
const fit = t =>{ t.rows = Math.max(t.value.split('\n').length + 1, 4) }

/** One click inside a lesson. Gives back true when it was for the lesson. */
export function lessonClick(C, n, view, b) {
  const d = b.dataset, l = C.lesson(n)
  if (d.do === 'mark') { C.does.mark(n, +d.p); b.setAttribute('aria-pressed', C.now.marks.includes(`${n}.${d.p}`)); return true }
  if (d.head) { finish(); const h = document.getElementById(d.head); h.scrollIntoView(); h.tabIndex = -1; h.focus({ preventScroll: true }); return true }
  if (d.opt) {
    const q = b.closest('[data-q]'), r = C.does.ask(n, q.dataset.q, +d.opt)
    for (const o of $$('[data-opt]', q)) { o.className = o === b ? r.right ? 'right' : 'wrong' : ''; $('b', o).textContent = o === b ? r.right ? 'Right' : 'No' : '' }
    $('.why', q).innerHTML = prose(r.why)
    return true
  }
  const el = b.closest('.ex'); if (!el) return false
  keepAnswers(C, n)
  const x = l.blocks.find(k => k.k === 'ex' && k.id === el.dataset.ex), area = $('textarea', el), done = () => { const next = $('.next', view); next.classList.toggle('fresh', !next.innerHTML); next.innerHTML = nextRows(C, n) }
  if (d.pick) {
    const r = C.does.answer(n, x.id, d.pick)
    for (const o of $$('[data-pick]', el)) o.className = o === b ? r.ok ? 'right' : 'wrong' : ''
    $('.why', el).innerHTML = prose(r.say ?? ''); done()
  } else if (d.key) { area.focus(); document.execCommand('insertText', false, /^[A-Z]/.test(d.key) || d.key.startsWith('\\') || d.key.startsWith('/') ? d.key + ' ' : d.key) }
  else if (d.do === 'hint') { const k = $$('.hints p', el).length; if (x.hints[k]) $('.hints', el).insertAdjacentHTML('beforeend', `<p class="hint">${prose(x.hints[k])}</p>`); if (k + 1 >= x.hints.length) b.disabled = true }
  else if (d.do === 'show') { area.value = C.does.show(n, x.id); fit(area) }
  else if (d.do === 'over') { area.value = area.kept = x.start; C.does.draft(n, x.id, x.start); fit(area); $('.result', el).innerHTML = ''; area.focus() }
  else if (d.do === 'check') {
    const out = $('.result', el); out.innerHTML = '<p class="hint">Checking</p>'
    setTimeout(() => {
      if (!out.isConnected) return
      const r = C.does.answer(n, x.id, area.kept = area.value)
      out.innerHTML = r.ok ? `<div class="res ok"><div class="tile mint head"><div><h3 class="loud">${r.ours ? 'That is our answer' : r.head}</h3><p>${r.ours ? 'It works, but it doesn’t count as solved. Clear it and write it yourself.' : `${esc(r.say)} ${r.solved ? `You can now ${l.can}.` : ''}`}</p></div>${columns(r.levels)}</div></div>`
        : `<div class="res no"><div class="tile ${r.open ? '' : 'red'} head"><div><h3 class="loud">${esc(r.head)}</h3><p>${r.line ? `Line ${r.line}. ` : ''}${prose(r.say ?? '')}</p></div>${columns(r.levels, r.run ?? {})}</div>${r.run ? '<div class="bench"></div>' : ''}</div>`
      if (r.run) { const b = bench($('.bench', out), l, { ...r.run, draw: x.draw }); b.to(b.length - 1) }
      done()
    }, 20)
  } else return false
  return true
}
