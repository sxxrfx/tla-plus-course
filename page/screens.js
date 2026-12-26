// The screens that only show things: the list of lessons, words and signs, my place, and settings.
import { $, cap, code, esc, plainProse, prose, SYMBOLS } from './show.js'
import { film } from './lesson.js'
import { progress } from './tiles.js'

const btn = (label, doing, more = '') => `<button class="btn ${more}" data-do="${doing}">${label}</button>`
const ids = (C, a, what) => a.map(n => `<a href="#lesson/${n}" aria-label="${what} lesson ${n}, ${esc(C.heads[n - 1].title)}" title="${esc(C.heads[n - 1].title)}">${n}</a>`).join('') || '<span>nothing</span>'
const row = (C, l) => { const here = C.now.at?.[0] === l.id, done = C.solvedOne(l.id); return `<div class="row"><span class="n">${l.id}</span><a class="t" href="#lesson/${l.id}">${l.title}</a><span class="ids">${ids(C, l.needs, 'Needs')}</span><span class="ids">${ids(C, l.opens, 'Opens up')}</span><span class="m${here && !done ? ' here' : ''}">${done ? 'Solved' : here ? 'You are here' : ''}</span></div>` }
const contents = C => `<div class="contents">${C.chapters.map((c, i) => `<section><h2>${c}</h2>${i ? '' : '<div class="row head"><span></span><span></span><span>Needs</span><span>Opens up</span><span></span></div>'}${C.heads.filter(l => l.chapter === i).map(l => row(C, l)).join('')}</section>`).join('')}</div>`

/** The lesson to carry on with: where the reader stopped, or the first one that is ready. */
export function place(C) {
  const at = C.now.at
  if (at && C.heads[at[0] - 1] && !C.solvedOne(at[0])) return at
  const next = (at || C.solved().length) && C.heads.find(l => C.ready(l.id))
  return next ? [next.id, 0] : null
}
export const carry = (C, [n, p]) => `<section class="tile violet carry"><h2 class="loud">${C.heads[n - 1].title}</h2><div><p>${p > 1 ? `You stopped at paragraph ${n}.${p}.` : 'This lesson is next.'}</p><a class="btn main" href="#lesson/${n}${p > 1 ? '/' + p : ''}">Carry on</a></div><div class="draw" data-mini="${n}"></div></section>`
export function homePage(C) {
  const at = place(C)
  return `<div class="page">${at ? `<div class="tiles">${carry(C, at)}${progress(C)}</div>` : C.solved().length === C.heads.length ? `<div class="tiles"><section class="tile violet carry"><h2 class="loud">You have solved every lesson</h2><div><p>Now describe something you know well: a queue at work, a booking page, a game.</p><a class="btn main" href="#practice">Write your own spec</a></div></section>${progress(C)}</div>`
    : `<div class="enter"><div class="tile violet"><h1 class="loud">Find the mistake before you build it</h1><p class="lead">This course teaches TLA+, a language for describing how a machine or a program may move. A checker then tries every move and shows you what goes wrong. School maths is enough.</p><a class="btn main" href="#lesson/1">Start lesson 1</a></div><div class="slot"><div class="bench" data-hook></div></div></div>`}
    ${contents(C)}</div>`
}

export const wordsPage = kind => `<div class="words"><div class="list"><div class="seg">${[['words', 'Words'], ['symbols', 'Signs']].map(([k, t]) => `<a href="#${k}" aria-pressed="${k === kind}">${t}</a>`).join('')}</div><label class="field">Find in this list<input type="search" autocomplete="off" spellcheck="false"></label><ul></ul></div><div class="one"></div></div>`
export function words(C, view, kind, want) {
  const signs = kind === 'symbols', q = $('.field input', view).value.toLowerCase().trim()
  const list = signs ? SYMBOLS.filter(s => s.join(' ').toLowerCase().includes(q)) : C.words.filter(w => `${w.word} ${w.also ?? ''}`.toLowerCase().includes(q))
  const cur = signs ? SYMBOLS.find(s => s[1] === want) ?? SYMBOLS[0] : C.word(want) ?? C.word('state')
  $('ul', view).innerHTML = list.map(x => `<li><a href="#${kind}/${encodeURIComponent(signs ? x[1] : x.word)}"${x === cur ? ' aria-current="true"' : ''}>${signs ? `${esc(x[0])} <small>${x[2]}</small>` : `${x.word}${q && !x.word.includes(q) ? ` <small>${x.also}</small>` : ''}`}</a></li>`).join('') || `<li class="none">No ${signs ? 'sign' : 'word'} fits “${esc(q)}”.</li>`
  const n = +(signs ? cur[3] : cur.lesson), first = `<dt>First used in</dt><dd><a href="#lesson/${n}">${n} ${C.heads[n - 1]?.title}</a></dd>`
  $('.one', view).innerHTML = signs ? `<h1>${esc(cur[0])}</h1><p class="mean">Say “${cur[2]}”.</p><dl><dt>You type</dt><dd><code>${esc(cur[1])}</code></dd>${first}</dl>`
    : `<h1>${cap(cur.word)}</h1><p class="mean">${prose(cur.means)}</p><dl>${cur.say ? `<dt>For example</dt><dd>${/[=\\([{<>]/.test(cur.say) ? `<code>${code(cur.say)}</code>` : esc(cur.say)}</dd>` : ''}${cur.not ? `<dt>It isn’t</dt><dd>${prose(cur.not)}</dd>` : ''}${cur.also ? `<dt>Others call it</dt><dd>${cur.also}</dd>` : ''}${first}</dl>`
}

export function placePage(C, longerName) {
  const at = place(C), para = m => { const [n, p] = m.split('.').map(Number), b = C.lesson(n)?.blocks.filter(b => b.k === 'p')[p - 1]; return b && { n, p, text: plainProse(b.text) } }
  const marks = C.now.marks.map(para).filter(Boolean).sort((a, b) => a.n - b.n || a.p - b.p), missed = C.missed(), notes = Object.entries(C.now.notes)
  const item = (to, text, more) => `<li><a href="#${to}"><span>${esc(text)}</span><small>${more}</small></a></li>`, short = t => t.length > 130 ? t.slice(0, t.lastIndexOf(' ', 130)) + ' …' : t
  return `<div class="page"><h1>My place</h1><div class="tiles">${at ? carry(C, at) : ''}${progress(C)}</div><div class="place">
    <section><h2>Paragraphs you marked</h2>${marks.length ? `<ul>${marks.map(m => item(`lesson/${m.n}/${m.p}`, short(m.text), `${m.n}.${m.p}`)).join('')}</ul>` : '<p class="empty">Choose the number next to a paragraph, and you will find it again here.</p>'}</section>
    <section><h2>Questions to try again</h2>${missed.length ? `<ul>${missed.map(q => item(`lesson/${q.lesson}/q-${q.id}`, q.ask, `lesson ${q.lesson}`)).join('')}</ul>` : '<p class="empty">Nothing here. A question you got wrong waits here until you get it right.</p>'}</section>
    ${notes.length ? `<section><h2>Notes from the old course</h2>${notes.map(([k, t]) => `<p class="empty"><a href="#longer/${esc(k)}">${esc(longerName(k))}</a></p><pre>${esc(t)}</pre>`).join('')}</section>` : ''}</div></div>`
}

const seg = (C, k, all) => `<div class="seg" role="group">${all.map(([v, t]) => `<button data-look="${k}" data-v="${v}" aria-pressed="${String(C.now.look[k]) === String(v)}">${t}</button>`).join('')}</div>`
export const settingsPage = C => `<div class="page"><div class="set"><h1>Settings</h1>
  <h2>How it looks</h2>
  <div class="line1"><span>Colours</span>${seg(C, 'theme', [['auto', 'Like my computer'], ['light', 'Light'], ['dark', 'Dark']])}</div>
  <div class="line1"><span>Size of the text</span>${seg(C, 'size', [[16.5, 'Small'], [18.5, 'Medium'], [21, 'Large']])}</div>
  <div class="line1"><span>Drawings move</span>${seg(C, 'motion', [[true, 'Yes'], [false, 'No']])}</div>
  <div class="line1"><span>Signs in specs<small>With maths signs a spec shows ∧. As typed it shows /\\.</small></span>${seg(C, 'maths', [[true, 'Maths signs'], [false, 'As typed']])}</div>
  <h2>Your work</h2>
  <div class="line1"><span>Save a copy<small>One file with your answers, your specs and your place.</small></span>${btn('Save a copy', 'backup')}</div>
  <div class="line1"><span>Bring back a copy<small>You see what is in it before anything changes.</small></span>${btn('Choose a file', 'choose')}</div>
  <div class="line1"><span>Start again<small>Forgets your answers, marks, place and the texts you have ticked. Your own specs and your old notes stay.</small></span>${btn('Start again', 'forget')}</div>
  <div class="told" role="status"></div>
  <h2>Lamport’s films</h2><p>Leslie Lamport made TLA+, and explains it in a course of films. They open on YouTube, so they need the internet.</p>
  <ul>${Object.values(C.films).map(f => `<li class="line1"><span>${film(f)}</span></li>`).join('')}</ul></div></div>`
