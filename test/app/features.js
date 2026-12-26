// What a reader does with the course, and what must then be on the screen. test/app/windows.swift plays this inside the built page.
// Only what needs a real page is here: the answers of the checker, the lessons' claims and the reader's saved work are proven in test/*.mjs.
(() => {
const tell = (kind, value = '') => window.webkit.messageHandlers.driver.postMessage([kind, value])
const errors = []
addEventListener('error', e => errors.push(String(e.message))); addEventListener('unhandledrejection', e => errors.push(String(e.reason)))
new MutationObserver((_, me) => { if (!document.documentElement?.classList.contains('boot')) { me.disconnect(); tell('open') } }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] })

/* The clock is handed to the page: whatever it puts off for a tenth of a second or longer happens when tick() says so, and nobody waits for it. */
const real = setTimeout.bind(window), unreal = clearTimeout.bind(window), held = new Map
let now = 0, last = 1e9
const later = every => (f, ms = 0, ...a) => { if (ms < 100) return real(f, ms, ...a); held.set(++last, { f: () => f(...a), at: now + ms, every: every && ms }); return last }
setTimeout = later(false); setInterval = later(true); clearTimeout = clearInterval = id => { held.delete(id) || unreal(id) }
const tick = ms => { for (const end = now + ms;;) { const [id, x] = [...held].filter(([, x]) => x.at <= end).sort((a, b) => a[1].at - b[1].at)[0] ?? []; if (!x) { now = end; return } now = x.at; if (x.every) x.at += x.every; else held.delete(id); x.f() } }
real(() => tell('open'), 8000)   // so that a page that never starts fails its first step, and doesn't stop everything

/* What a feature is written with */
const $ = (sel, in_ = document) => in_.querySelector(sel), $$ = (sel, in_ = document) => [...in_.querySelectorAll(sel)]
const tidy = s => s.replace(/\s+/g, ' ').trim(), name = el => tidy(el.getAttribute('aria-label') ?? el.textContent)
const shown = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' }
const ok = (what, x) => { if (!x) throw new Error('not so: ' + what) }, same = (what, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: expected ${JSON.stringify(b)}, found ${JSON.stringify(a)}`) }
/** Waits for something to become so, and looks again whenever the page changes. */
const until = (what, f) => new Promise((good, bad) => {
  const news = ['hashchange', 'storage', 'input', 'change', 'focusin', 'scroll'], end = (how, x) => { eye.disconnect(); unreal(late); for (const n of news) removeEventListener(n, look, true); how(x) }
  const look = () => { let x; try { x = f() } catch (e) { return end(bad, e) } if (x) end(good, x) }
  const eye = new MutationObserver(look), late = real(() => end(bad, new Error(`waited 6 seconds for ${what}, and there is: ${tidy(document.querySelector('main').innerText).slice(0, 200)}`)), 6000)
  eye.observe(document, { subtree: true, childList: true, attributes: true, characterData: true }); for (const n of news) addEventListener(n, look, true)
  look()
})
const within = sel => sel ? $(sel) ?? document.createElement('i') : document
const all = (text, sel, kind = 'a, button, [role=button], summary, input[type=radio]') => $$(kind, within(sel)).filter(el => shown(el) && (text instanceof RegExp ? text.test(name(el)) : name(el) === text))
/** Presses what is on top at that place, as a finger would, so a covered button fails. */
const push = async el => {
  if (el.disabled) throw new Error(name(el) + ' is switched off')
  // the page closes its small window when it moves, so the press waits until the page stands still
  const was = el.getBoundingClientRect(), still = new Promise(r => { addEventListener('scroll', r, { once: true, capture: true }); real(r, 300) })
  el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })
  const r = el.getBoundingClientRect(); if (r.top !== was.top || r.left !== was.left) await still
  const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
  if (!top || !(el.contains(top) || top.contains(el))) throw new Error(`${name(el)} is covered by ${top?.outerHTML.slice(0, 80) ?? 'the edge of the window'}`)
  if (el.matches('button, a, input')) el.focus()
  window.pressed_ = el.contains(top) ? top : el; const from = location.hash; await tell('press')
  if (el.matches('a[href^="#"]') && el.hash !== from) await until('the page to follow a link', () => !el.isConnected || !$('[aria-busy]') && location.hash !== from)
}
const press = async (text, sel, n = 0) => push(await until(`the button ${text} in ${sel ?? 'the page'}`, () => all(text, sel)[n]))
const field = (label, sel) => until('the field ' + label, () => $$('input, textarea', within(sel)).find(el => shown(el) && (el.getAttribute('aria-label') ?? tidy(el.closest('label')?.firstChild?.textContent ?? '')) === label))
const type = async (label, text, sel) => { const el = await field(label, sel); el.focus(); el.select(); document.execCommand('insertText', false, text); same('what was typed', el.value, text) }
const key = (k, more = {}) => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...more }))
const text = sel => tidy(within(sel).innerText ?? document.body.innerText)
const see = (t, sel) => until(`the words ${t} in ${sel ?? 'the page'}`, () => t instanceof RegExp ? t.test(text(sel)) : text(sel).includes(t)), gone = (t, sel) => until(t + ' to go away', () => !text(sel).includes(t))
const go = async route => {
  if (location.hash.slice(1) !== route) { const moved = new Promise(r => addEventListener('hashchange', r, { once: true })); location.hash = route; await moved }
  await until('the page to be ready', () => !$('[aria-busy]'))
}
const settle = () => { for (const a of document.getAnimations()) try { a.finish() } catch { } }
const picture = n => { settle(); return tell('picture', n) }
const give = text => tell('give', text), file = () => tell('file')
const state = () => course.state(), stored = () => JSON.parse(localStorage.getItem('tla-course-2')), answered = () => until('an answer', () => $('.answer .res:not(.busy)'))
/** A run is right when each state of it can be pressed. can: the steps that are possible now. */
const can = b => $$('.acts button', b).filter(x => x.getAttribute('aria-disabled') === 'false')
const wide = () => document.documentElement.scrollWidth > innerWidth

const features = []
window.features_ = features
const feature = (name, ...steps) => features.push({ name, steps: steps.map(([title, more, f]) => ({ title, reload: false, tab: 1, ...f ? more : {}, f: f ?? more })) })
window.play_ = async (n, i) => {
  errors.length = 0
  try { await features[n].steps[i].f() } catch (x) { return x.message + (errors.length ? `\n    and the page threw: ${errors.join('; ')}` : '') }
  return errors.length ? `the page threw: ${errors.join('; ')}` : null
}
const reload = { reload: true }, two = { tab: 2 }
const RIGHT = 'Fair == \\A p \\in Kids : TRUE /\\ SF_swing(GetOn(p)) /\\ WF_swing(GetOff(p))'

/* Every lesson. What is looked at in each: it opens, it has a drawing, no line of a spec is cut off, every machine can be moved, and no word leaves its drawing in any state. */
function words(where, b, out) {
  const svg = $('.draw svg', b); if (!svg) return
  settle(); const R = svg.getBoundingClientRect()
  for (const t of $$('text', svg)) {
    const r = t.getBoundingClientRect(), q = t.closest('.card')?.querySelector('rect')?.getBoundingClientRect() ?? R
    if (!r.width || r.right < R.left || r.left > R.right || getComputedStyle(t.closest('svg > *')).opacity === '0') continue
    if (r.left < q.left - 1 || r.right > q.right + 1 || r.top < R.top - 1 || r.bottom > R.bottom + 1) out.add(`${where}: “${t.textContent}” leaves its drawing`)
  }
}
const lessons = list => ['open, move and cut nothing off', async () => {
  const out = new Set
  for (const n of list) {
    await go('lesson/' + n); ok(`lesson ${n} opens`, text('main').includes('After this lesson you can') && document.title.startsWith(course.lessons()[n - 1].title))
    const where = 'lesson ' + n
    if (!$('.bench svg, .states svg, .orders svg, .picks svg')) out.add(where + ' has no drawing')
    if (wide() || $$('.lines').some(x => x.scrollWidth > x.clientWidth)) out.add(where + ' is cut off')
    for (const [i, b] of $$('.bench').entries()) {
      if (!can(b).length && !$$('.ctl button', b).some(x => /Next|Play|Back/.test(x.innerText) && !x.disabled)) out.add(`${where}, machine ${i + 1} has nothing to press`)
      words(where, b, out)
      $$('.ctl button', b).find(x => x.innerText === 'Check every state')?.click()
      for (let s = 0; s < $$('.run button', b).length; s++) { $$('.run button', b)[s].click(); words(where, b, out) }
      for (let k = 0; k < 12; k++) { const now = can(b); if (!now.length) break; now[k * 7 % now.length].click(); words(where, b, out) }
    }
  }
  if (out.size) throw new Error([...out].join('\n    '))
}]
const every = Array.from({ length: 36 }, (_, i) => i + 1), third = k => every.filter(n => n % 3 === k)
for (const k of [1, 2, 0]) feature(`lessons, part ${k || 3}`, lessons(third(k)))
for (const k of [0, 1]) feature(`phone, lessons part ${k + 1}`, ['no lesson is wider than the screen', { size: [390, 844] }, async () => { const bad = []; for (const n of every.filter(n => n % 2 === k)) { await go('lesson/' + n); if (wide() || $$('.lines').some(x => x.scrollWidth > x.clientWidth)) bad.push(n) } same('too wide', bad, []) }])

feature('lesson',
  ['a step moves the drawing, the line and the values', async () => {
    await go('lesson/13'); const b = '.bench', many = $$(b + ' .run button').length, was = $(b + ' .draw').innerHTML, step = can($(b))[0], label = name(step); await push(step)
    same('one more state', $$(b + ' .run button').length, many + 1); ok('it is the one shown', $(b + ' .run button:last-of-type').hasAttribute('aria-current')); ok('its name', text(b + ' .run button:last-of-type').startsWith(label)); ok('a line is lit', $(b + ' .ln.hot')); ok('the drawing changed', $(b + ' .draw').innerHTML !== was); await picture('lesson')
  }],
  ['a step that can’t happen says which line forbids it', async () => { const no = $$('.bench .acts button').find(x => x.getAttribute('aria-disabled') === 'true'); await push(no); await see(/can’t happen now, because line \d+ is false/, '.bench .say'); same('and that line is lit', $$('.bench .ln.hot b').map(x => x.innerText), [/line (\d+)/.exec(text('.bench .say'))[1]]); same('Ada has looked already, so this line is false', [name(no), tidy($('.bench .ln.hot').innerText)], ['Ada looks', '9 ∧ b ∉ saw ∪ owners']); await picture('lesson-forbidden') }],
  ['Back, Next step and the arrow keys move along the run', async () => { const at = () => $('.bench .run [aria-current]').dataset.k; await press('Back', '.bench .ctl'); same('Back', at(), '0'); await press('Next step', '.bench .ctl'); same('Next step', at(), '1'); $('.bench [data-k="1"]').focus(); key('ArrowLeft'); same('left', at(), '0'); key('ArrowRight'); same('right', [at(), document.activeElement.dataset.k], ['1', '1']) }],
  ['Check every state finds the run that breaks the promise', async () => { await press('Check every state', '.bench .ctl'); await see(/Follow the run below/, '.bench .say'); await push($$('.run button', $('.bench')).at(-1)); const end = $$('.run button', $('.bench')).at(-1); ok('the last state is the bad one', end.classList.contains('bad') && end.hasAttribute('aria-current')); ok('and the broken line is marked', $('.bench .ln.wrong')); await picture('lesson-broken') }],
  ['Play moves by itself, and nothing is left behind when the reader leaves', async () => { await press('Start again', '.bench .ctl'); await press('Check every state', '.bench .ctl'); await press('Play', '.bench .ctl'); tick(1150); same('it moved', $('.bench [aria-current]').dataset.k, '1'); ok('it can be stopped', all('Pause', '.bench .ctl').length); await go('words'); tick(5000); ok('gone', !$('.bench') && !held.size) }],
  ['a line of the spec says what it means', async () => { await go('lesson/13'); const l = $$('.bench button.ln').at(-1); await push(l); ok('it is lit', l.classList.contains('hot')); await see(/\w{3}/, '.bench .gloss') }],
  ['an underlined word opens a small window, and Escape closes it', async () => { const w = $$('.para [data-w]').find(shown); await push(w); await see('Open it in Words', '.pop'); const r = $('.pop').getBoundingClientRect(); ok('it is in the window', r.left >= 0 && r.right <= innerWidth); ok('it says the word', text('.pop h3').length > 1); key('Escape'); ok('closed', !$('.pop')) }],
  ['the list beside the text jumps to a heading', async () => { const h = $$('.side [data-head]').at(-1); await push(h); await until('the heading', () => Math.abs(document.getElementById(h.dataset.head).getBoundingClientRect().top) < 300) }],
  ['a paragraph can be marked, and stays marked', async () => { await press('Mark paragraph 13.1', '.body'); same('marked', [$('.pn[data-p="1"]').getAttribute('aria-pressed'), stored().marks], ['true', ['13.1']]) }],
  ['and after closing and opening the course', reload, async () => { await go('lesson/13'); same('marked', $('.pn[data-p="1"]').getAttribute('aria-pressed'), 'true') }])
feature('lesson, runs',
  ['where every state is drawn, each drawing shows its own', async () => {
    for (const n of [1, 18]) { await go('lesson/' + n); const all = await until('the drawings', () => { const a = $$('.states .draw'); return a.length && a.every(x => x.innerHTML) && a }); settle(); same('different drawings in lesson ' + n, new Set(all.map(x => x.innerHTML)).size, all.length) }
  }],
  ['a run that never ends says at its end why it is bad', async () => {
    for (const [n, says] of [[24, ['nothing happens any more', 'Up and down, up and down']], [25, ['Ada never gets on']], [26, ['Ben has only parcel 1']]]) {
      await go('lesson/' + n); const seen = []
      for (const b of $$('.bench')) { $$('.ctl button', b).find(x => x.innerText === 'Check every state')?.click(); $$('.run button', b).at(-1).click(); seen.push(tidy($('.say', b).innerText)); if ($('.loop', b)) ok('where it goes back to', /nothing more happens|back to state \d/.test($('.loop', b).innerText)) }
      for (const s of says) ok(`lesson ${n} says “${s}”`, seen.some(x => x.includes(s)))
      if (n === 25) same('off the swing it is empty again, as in the first state', $('.bench .loop').innerText, 'back to state 1')
    }
  }],
  ['a machine whose promise holds says so, and can still be moved', async () => { await go('lesson/25'); const q = $$('.bench')[3]; ok('it holds', /It holds in every state. There are 4 states/.test($('.say', q).innerText)); await push(can(q)[0]); same('it moved', $$('.run button', q).length, 2) }],
  ['two machines side by side change places', async () => { for (const i of every) { await go('lesson/' + i); if ($('[data-swap]')) break } const b = $('[data-swap="1"]').closest('.bench'), was = $('.lines', b)?.innerText ?? $('.acts', b).innerText; await push($('[data-swap="1"]', b)); same('chosen', [$('[data-swap="0"]', b).getAttribute('aria-pressed'), $('[data-swap="1"]', b).getAttribute('aria-pressed')], ['false', 'true']); ok('another machine', ($('.lines', b)?.innerText ?? $('.acts', b).innerText) !== was) }],
  ['an order of steps plays from its start to its end', async () => { for (const i of every) { await go('lesson/' + i); if ($('.orders')) break } const b = $('.orders button'); await push(b); same('chosen', b.getAttribute('aria-pressed'), 'true'); same('it starts', text('.orders p'), 'Start'); tick(950); ok('it moves', text('.orders p') !== 'Start'); tick(900 * 12); same('it ends', text('.orders p'), tidy($('.out', b).innerText)) }],
  ['a sum is worked out while the reader types', async () => { for (const i of every) { await go('lesson/' + i); if ($('[data-calc] input')) break } const x = $('[data-calc] input'); x.focus(); x.select(); document.execCommand('insertText', false, '6 * 7'); same('it is worked out', $('output', x.closest('div')).innerText, '42'); x.select(); document.execCommand('insertText', false, '6 *'); ok('and says what is missing', $('output', x.closest('div')).className === 'no') }],
  ['a drawing shows a third person when the run has one', async () => { await go('lesson/18'); const e = $$('.ex').at(-1); e.id = 'last'; await type('Your answer', 'Same == ~(at["Ada"] = "married" /\\ at["Ben"] = "home") /\\ ~(at["Ben"] = "married" /\\ at["Ada"] = "home")', '#last'); await press('Check', '#last'); await until('the drawing', () => $('#last .res.no svg')); ok('Cem is there', $('#last .res svg').textContent.includes('Cem')) }])

feature('exercises',
  ['a wrong answer is refused, with the run that shows why', async () => { await go('lesson/25'); await type('Your answer', 'Fair == \\A p \\in Kids : WF_swing(GetOn(p)) /\\ WF_swing(GetOff(p))', '.ex'); await press('Check', '.ex'); await until('the answer', () => $('.ex .res.no')); const run = $('.ex .res .run'); ok('a run that goes round: ' + run?.innerText, $$('button', run).length > 1 && $('.loop', run)); ok('and its drawing', $('.ex .res .draw svg')); await picture('exercise-wrong') }],
  ['a hint helps', async () => { await press('Give me a hint', '.ex'); await see(/\w{4}/, '.ex .hints') }],
  ['an answer that can’t be read names the line', async () => { await type('Your answer', 'Fair ==\n  \\A p \\in Kids : WF_swing(GetOn(p)))', '.ex'); key('Enter', { metaKey: true }); await see(/can’t be read yet/, '.ex .res'); await see('Line 2.', '.ex .res') }],
  ['our own answer works, and doesn’t count as solved', async () => { await press('Show the answer', '.ex'); await press('Check', '.ex'); await see('That is our answer', '.ex'); same('nothing is solved', [state().solved, text('.next').includes('What it opens up')], [[], false]) }],
  ['an answer of the reader’s own counts', async () => { await type('Your answer', $('.ex textarea').value.replace('Fair ==', 'Fair == TRUE /\\'), '.ex'); await press('Check', '.ex'); await see(/You can now/, '.ex .res'); await see('What it opens up', '.next'); same('solved', state().solved, [25]); await picture('exercise-right') }],
  ['the keys above the box write signs', async () => { await type('Your answer', 'x', '.ex'); const k = $('.ex .keys button'); await push(k); same('it was typed', $('.ex textarea').value.trim(), 'x' + k.dataset.key.trim()) }],
  ['an exercise with pictures to choose from', async () => { await go('lesson/1'); const n = $$('[data-pick]').length; let good = 0; for (let i = 0; i < n; i++) { await push($$('[data-pick]')[i]); if ($$('[data-pick]')[i].className === 'right') good++; ok('a reason', $('.ex .why').textContent.length > 5) } same('one is right', good, 1); ok('a picture in each', $$('[data-pick] svg').length === n) }],
  ['half an answer is still there after a look at another page', async () => { await go('lesson/7'); await type('Your answer', 'Safe == my half answer', '.ex'); await go('words/invariant'); await go('lesson/7'); same('it is there', $('.ex textarea').value, 'Safe == my half answer'); await type('Your answer', 'Safe == my other half', '.ex'); tick(2000) }],
  ['and what was solved and written is there after closing and opening the course', reload, async () => { await go('lesson/7'); same('it is there', [$('.ex textarea').value, state().solved], ['Safe == my other half', [1, 25]]); await go('home'); await see('Carry on') }])

feature('questions',
  ['a choice says why it is right or wrong', async () => { await go('lesson/25'); const q = '[data-q=why]'; let right = 0; for (const [i] of $$(q + ' [data-opt]').entries()) { await push($$(q + ' [data-opt]')[i]); ok('a reason', $(q + ' .why').textContent.length > 10); if (/ Right$/.test(name($$(q + ' [data-opt]')[i]))) right++ } same('one is right', right, 1); await push($$(q + ' [data-opt]').find(o => !/Right$/.test(name(o)))); await picture('question') }],
  ['a wrong one waits in My place, and leads back to its question', async () => { await go('place'); await press(/Why don’t we just write SF/); await see('Fair turns'); ok('the question is in view', Math.abs(document.getElementById('q-why').getBoundingClientRect().top) < 700) }],
  ['the right choice takes it off the list', async () => { const all = $$('[data-q=why] [data-opt]'); for (const [i] of all.entries()) { await push($$('[data-q=why] [data-opt]')[i]); if (/Right$/.test(name($$('[data-q=why] [data-opt]')[i]))) break } await go('place'); await see('Nothing here. A question you got wrong waits here') }])

feature('start',
  ['the first screen shows the door and all 36 lessons', async () => { await see('Find the mistake before you build it'); same('36 rows', all(/./, '.contents', '.row a.t').length, 36); ok('nothing is there twice', $$('.contents').length === 1); await picture('start') }],
  ['the reader opens the door with the bolt out, and the page says it is trouble', async () => { await press('Open the door', '.bench'); await press('Push the bolt out', '.bench'); await see('Trouble. The door is open and the bolt sticks out.', '.bench .say') }],
  ['Start lesson 1 opens it', async () => { await press('Start lesson 1'); await see('After this lesson you can'); same('the title', document.title, 'States and steps, TLA+ Course'); same('the place in the course', $('header [aria-current]').innerText, 'Lessons') }],
  ['an address that doesn’t exist goes to the first screen, which now offers to go on', async () => { await go('lesson/99'); same('36 rows', all(/./, '.contents', '.row a.t').length, 36); await press('Carry on'); ok('lesson 1', location.hash.startsWith('#lesson/1')) }])

feature('map',
  ['the map shows 36 lessons and picks the one that is next', async () => { await go('map'); await see('States and steps', '.map aside'); same('36', $$('.map .node').length, 36); await picture('map') }],
  ['a press on a lesson tells what it needs and lights the way to it', async () => { await press(/^Lesson 25,/, '.map'); await see('Fair turns', '.map aside'); ok('lines are lit', $$('.map .edge.on').length > 3); same('every line is part of the way', $$('.map .edge.on').length < $$('.map .edge').length, true) }],
  ['the keyboard and a double press do the same', async () => { $('.node[data-n="14"]').focus(); key('Enter'); await see('One key, two people', '.map aside'); $('.node[data-n="14"]').dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); await see('After this lesson you can'); same('lesson 14', location.hash, '#lesson/14') }],
  ['the lesson leads back to its place on the map, and the map to the lesson', async () => { await press('Show on the map', '.side'); await see('One key, two people', '.map aside'); same('the address', location.hash, '#map/14'); await press('Open lesson 14', '.map aside'); await see('After this lesson you can') }])

feature('practice',
  ['a first spec is there, and Check runs it', async () => { await go('practice'); await press('Check', '.write'); await answered(); await see('6 states', '.answer'); await see('Every promise holds in each one.', '.answer'); await picture('practice') }],
  ['a new spec that breaks its promise shows the run', async () => {
    await press('New spec'); await type('Name', 'Lamp', '.write'); await type('Spec', '---- MODULE Lamp ----\nEXTENDS Naturals\nVARIABLE lit\nInit == lit = 0\nNext == lit\' = (lit + 1) % 4\nDim == lit < 3\n====', '.write'); await type('What to check', 'INIT Init\nNEXT Next\nINVARIANT Dim', '.write')
    await press('Check', '.write'); await see('State 4', '.answer'); await see('Dim', '.answer'); same('four states', $$('.answer .run button').length, 4); await picture('practice-broken')
  }],
  ['the chart says in words where it breaks, and the pointer and the keys give each number', async () => {
    const c = $('.answer .chart'), note = c.nextElementSibling, bars = [...c.children]; settle(); same('a bar for each step', bars.length, 4); ok('words on the bar', bars[3].innerText.includes('breaks here')); ok('it is there at once', $('i', bars[3]).offsetHeight > 20)
    bars[1].dispatchEvent(new PointerEvent('pointerover', { bubbles: true })); same('the pointer', note.innerText, 'After 1 step: 1 new state'); c.dispatchEvent(new PointerEvent('pointerout', { bubbles: true })); same('and away', note.innerText, 'New states after each step')
    c.focus(); key('End'); same('the keys', note.innerText, 'After 3 steps: 1 new state, and here it breaks'); key('ArrowLeft'); same('back', note.innerText, 'After 2 steps: 1 new state')
  }],
  ['the line in the answer selects that line in the spec', async () => { await push($('.answer .where')); const t = $('.text textarea'); same('the line', t.value.slice(t.selectionStart, t.selectionEnd), 'Dim == lit < 3') }],
  ['a run that gets stuck says so, and doesn’t claim that a promise broke', async () => { const t = $('.text textarea'); await type('Spec', t.value.replace("lit' = (lit + 1) % 4", "lit < 2 /\\ lit' = lit + 1"), '.write'); await press('Check', '.write'); await see('is stuck', '.answer'); await see('stuck here', '.answer'); ok('no promise broke', !text('.answer .tile').includes('breaks')) }],
  ['a repaired spec holds, with the number of states, also in the list', async () => { await type('Spec', $('.text textarea').value.replace("lit < 2 /\\ lit' = lit + 1", "lit' = (lit + 1) % 3"), '.write'); await press('Check', '.write'); await see('3 states', '.answer'); await see(/Lamp ?It holds/, '.files') }],
  ['a part of TLA+ that this checker can’t do is refused by name', async () => { await type('What to check', 'INIT Init\nNEXT Next\nINVARIANT Dim\nSYMMETRY Perms', '.write'); await press('Check', '.write'); await see(/SYMMETRY/, '.answer'); await see('This is a gap in this checker', '.answer'); await push($('.answer .where')); const t = document.activeElement; same('its line is chosen', t.value.slice(t.selectionStart, t.selectionEnd), 'SYMMETRY Perms') }],
  ['the chart counts the new states of each step', async () => {
    await type('Spec', "---- MODULE Lamp ----\nEXTENDS Naturals\nVARIABLES a, b\nInit == a = 0 /\\ b = 0\nNext == (a < 3 /\\ a' = a + 1 /\\ b' = b) \\/ (b < 3 /\\ b' = b + 1 /\\ a' = a)\n====", '.write'); await type('What to check', 'INIT Init\nNEXT Next\nCHECK_DEADLOCK FALSE', '.write'); await press('Check', '.write'); await see('16 states', '.answer')
    same('as many as there are ways to share the steps', $$('.answer .chart [aria-label]').map(x => +/(\d+) new/.exec(x.getAttribute('aria-label'))[1]), [1, 2, 3, 4, 3, 2, 1])
  }],
  ['a very long name stays inside its tile', async () => {
    const long = 'TheLampIsNeverBrighterThanSomebodyWouldLikeItToBeAtNight'; await type('Spec', `---- MODULE Lamp ----\nEXTENDS Naturals\nVARIABLE lit\nInit == lit = 0\nNext == lit' = (lit + 1) % 40\n${long} == lit < 39\n====`, '.write'); await type('What to check', `INIT Init\nNEXT Next\nINVARIANT ${long}`, '.write'); await press('Check', '.write'); await see('State 40', '.answer')
    ok('forty steps, at most 24 bars', $$('.answer .chart > *').length <= 24); same('a bar for two steps', $('.answer .chart [aria-label]').getAttribute('aria-label'), 'After 0 to 1 steps: 2 new states'); same('outside their tile', outside('practice'), []); await picture('practice-long')
  }],
  ['a very large spec can be stopped', async () => { await type('Spec', '---- MODULE Lamp ----\nEXTENDS Naturals\nVARIABLES a, b\nInit == a = 0 /\\ b = 0\nNext == (a\' = a + 1 /\\ b\' = b) \\/ (b\' = b + 1 /\\ a\' = a)\n====', '.write'); await type('What to check', 'INIT Init\nNEXT Next', '.write'); await press('Check', '.write'); await see(/states so far/, '.answer'); await press('Stop', '.answer'); await see('Stopped', '.answer') }],
  ['deleted specs can be put back, the last one first', async () => { await press('New spec'); await type('Name', 'Door', '.write'); await press('Delete Door', '.files'); await press('Delete Lamp', '.files'); await gone('Lamp', '.files ul'); await see('Deleted “Lamp”', '.files'); await press('Undo', '.files'); await see('Deleted “Door”', '.files'); await press('Undo', '.files'); await see('Door', '.files ul'); await see('Lamp', '.files ul') }],
  ['a spec from a lesson opens in Practice', async () => { await go('lesson/13'); await press('Open in Practice', '.bench .ctl'); await see('Split', '.files ul'); await press('Check', '.write'); await answered(); await see('State 5 breaks Promise', '.answer') }],
  ['the specs are there after closing and opening the course', reload, async () => { await go('practice'); for (const s of ['My first spec', 'Lamp', 'Door', 'Split']) await see(s, '.files ul') }])

feature('words',
  ['a word shows its meaning and where it comes first', async () => { await go('words/fairness'); await see('Fairness', '.one'); await see('First used in', '.one') }],
  ['the list can be narrowed, and says so when nothing fits', async () => { const many = $$('.list ul a, .list ul button').length; await type('Find in this list', 'dead', '.list'); await see('deadlock', '.list ul'); ok('fewer', $$('.list ul a, .list ul button').length < many / 4); await type('Find in this list', 'zzz', '.list'); await see('No word fits “zzz”.', '.list') }],
  ['the signs say how to type them', async () => { await press('Signs', '.seg'); await see('You type', '.one') }],
  ['a sign in a spec opens a small window with its name', async () => { await go('lesson/13'); const s = $('.ln [data-sym]'); s.scrollIntoView({ block: 'center' }); s.dispatchEvent(new MouseEvent('click', { bubbles: true })); await see('Open it in Signs', '.pop'); await press('Open it in Signs', '.pop'); await see('You type', '.one'); ok('the window is gone', !$('.pop')) }])

feature('search',
  ['the keys ⌘K open it, and the arrows and Enter open a hit', async () => { key('k', { metaKey: true }); await type('Search the lessons and the words', 'fair', '.over'); await see('Fair turns', '.over'); await see('In the text', '.over'); key('ArrowDown'); ok('the second is marked', $$('.over .hits a')[1].classList.contains('on')); key('Enter'); await see('Fairness', '.one'); ok('closed', !$('.over')) }],
  ['a paragraph is found by its words, and the page goes there', async () => { await press(/^Search/, 'header'); await type('Search the lessons and the words', 'bigger demand', '.over'); await press(/bigger demand/, '.over'); await see('Fair turns'); const p = document.getElementById('p' + location.hash.split('/')[2]); ok('it is that one', p.innerText.includes('bigger demand') && p.getBoundingClientRect().top >= -2 && p.getBoundingClientRect().top < 300) }],
  ['nothing found is said, and Escape closes it', async () => { key('/'); await type('Search the lessons and the words', 'qqqq', '.over'); await see('Nothing fits “qqqq”.', '.over'); key('Escape'); ok('closed', !$('.over')) }])

feature('place',
  ['a marked paragraph is found again in My place, and leads back', async () => { await go('lesson/6'); await press('Mark paragraph 6.2', '.body'); await go('place'); await picture('place'); await press(/6\.2$/); await see('The two jugs'); same('it leads to the paragraph', location.hash, '#lesson/6/2'); await press('Mark paragraph 6.2', '.body'); await go('place'); await see('Choose the number next to a paragraph') }],
  ['the progress shows every lesson, and the pointer and the keys name each one', async () => {
    const c = $('.progress .chart'), note = c.nextElementSibling, them = $$('a', c); same('36', them.length, 36); await see('0 of 36', '.progress'); them[24].dispatchEvent(new PointerEvent('pointerover', { bubbles: true })); same('the pointer', note.innerText, '25 Fair turns, needs others first')
    c.dispatchEvent(new PointerEvent('pointerout', { bubbles: true })); c.focus(); key('Home'); ok('the keys', note.innerText.startsWith('1 States and steps')); key('ArrowRight'); ok('and the next', note.innerText.startsWith('2 '))
  }])

feature('settings',
  ['Dark and Light change the colours', async () => { await go('settings'); const paper = () => getComputedStyle(document.body).backgroundColor; await press('Dark'); const dark = paper(); same('the button keeps its place', document.activeElement.innerText, 'Dark'); await picture('settings'); await press('Light'); ok('they differ', dark !== paper()) }],
  ['the text gets larger, and drawings can stand still', async () => { const size = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--size')), was = size(); await press('Large'); ok('larger', size() > was); await press('No'); ok('still', document.documentElement.classList.contains('still')) }],
  ['specs can be shown as they are typed', async () => { await press('As typed'); await go('lesson/13'); ok('typed', text('.bench .lines').includes('/\\')); await go('settings'); await press('Maths signs'); await go('lesson/13'); ok('maths', text('.bench .lines').includes('∧')); await go('settings'); await press('Dark') }],
  ['the choices are there after closing and opening the course', reload, async () => { same('dark, large and still', [document.documentElement.dataset.look, document.documentElement.classList.contains('still'), state().look.size], ['dark', true, 21]) }])

const COPY = ['2026', 'tla-course', 'Mine']
feature('copies',
  ['Save a copy writes a file with today as its date', async () => { course.newSpec({ name: 'Mine' }); course.mark(25, 1); await go('settings'); await press('Save a copy'); const [n, t] = await file(); same('its name', n, `tla-course-${new Date().toLocaleDateString('sv-SE')}.json`); ok('what is in it', COPY.slice(1).every(x => t.includes(x))); window.copy_ = t }],
  ['Start again forgets the marks and keeps the specs, and Undo brings everything back', async () => { await press('Start again'); await see('The course starts again from lesson 1.'); same('no marks, two specs', [state().marks, state().specs.length], [[], 2]); await press('Undo', '.told'); await see('Everything is as it was before.'); same('back', state().marks, ['25.1']) }],
  ['a copy says what is in it, comes back, and can be undone', async () => { course.mark(25, 1); await give(window.copy_); await press('Choose a file'); await see('1 marked paragraph'); same('nothing changed yet', state().marks, []); await press('Bring it back', '.told'); await see('Your copy is back.'); same('back', state().marks, ['25.1']); await press('Undo', '.told'); await see('Everything is as it was before.'); same('undone', state().marks, []) }],
  ['a file that isn’t a copy is refused and changes nothing', async () => { const was = JSON.stringify(state()); await give('{"hello": 1}'); await press('Choose a file'); await see('Nothing has changed.', '.told'); same('nothing changed', JSON.stringify(state()), was) }],
  ['the file of the old Mac app adds its notes', async () => { await give('{"answers":{},"current":"sets","done":{"sets":true,"abp":true,"logic":false},"notes":{"sets":"a note from the old app"},"reading":{"sets":0.5},"theme":"light","updatedAt":1766700000000}'); await press('Choose a file'); await see('You read 2 lessons and wrote 1 note.', '.told'); await press('Add them', '.told'); await see('Your notes are in My place', '.told'); await go('place'); await see('a note from the old app') }],
  ['saved work that is damaged is put aside', async () => { localStorage.setItem('tla-course-2', '{"v":2,"solved":{"1/dr') }],
  ['and the course opens, says so and offers it as a file', reload, async () => { await see('Your saved work can’t be read.', '.bar'); await press('Save the damaged text', '.bar'); same('the file', await file(), ['tla-course-damaged.txt', '{"v":2,"solved":{"1/dr']); await press('Go on without it', '.bar'); same('the bar is gone', text('.bar'), ''); localStorage.clear(); localStorage.setItem('tla-course-v1', JSON.stringify({ done: { diehard: true }, notes: { diehard: 'my old note' } })) }],
  ['the notes of the first version are in My place', reload, async () => { await go('place'); await see('my old note'); same('read', state().read, ['diehard']) }],
  ['a store without room says so, and Try again saves', async () => { const put = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('full') }; course.mark(1, 1); await see('Your work can’t be saved', '.bar'); Storage.prototype.setItem = put; await press('Try again', '.bar'); same('the bar is gone', [text('.bar'), stored().marks], ['', ['1.1']]) }])

feature('longer',
  ['a lesson leads to it, with its figures', async () => { await go('lesson/25'); await press(/./, '.more'); await see('I have read this'); ok('figures', $$('.old figure svg').length > 3) }],
  ['a quiz answers', async () => { const q = $('.quiz'), r = $$('input', q).find(i => i.value === q.dataset.answer); await push(r); r.click(); await push($('button', q)); await see('Right.', '.quiz .quiz-feedback') }],
  ['I have read this is kept, and shown in the lesson', async () => { await press('I have read this'); await see('Not read after all'); await go('lesson/25'); await see('Read', '.more') }],
  ['links to the lessons and problems of the first version still open the same text', async () => { for (const [old, now] of [['counter', 'longer/counter'], ['ps-l1', 'longer/ps-l1'], ['ps-l1-button', 'longer/ps-l1/ps-l1-button']]) { await go(old); await until('the text of ' + old, () => $('.old h1, .old h2') && !$('.old[aria-busy]')); same(old, location.hash, '#' + now) } await until('its place', () => { const at = document.getElementById('ps-l1-button').getBoundingClientRect().top; return at > -5 && at < innerHeight }) }],
  ['a spec in it opens in Practice', async () => { await go('longer/diehard'); await press('Open in Practice', '.old'); await see('What to check'); same('a spec more', state().specs.length, 2) }])
for (const k of [0, 1]) feature(`longer, part ${k + 1}`, ['every one of the older texts opens, with its figures and its problems', async () => {
  const to = []; for (const n of every.filter(n => n % 2 === k)) { await go('lesson/' + n); to.push(...$$('.more a').map(a => a.getAttribute('href').slice(1))) }
  let last = null; for (const h of to.sort()) { const [, id, at] = h.split('/'); if (id !== last) { await go(h); await until('the text of ' + h, () => $('.old h1, .old h2') && !$('.old[aria-busy]')); ok('no empty figure in ' + id, $$('.old figure').every(f => $('svg', f))); last = id } ok('the place of ' + h, !at || document.getElementById(at)) }
}])

feature('tabs',
  ['the first tab is on lesson 25', () => go('lesson/25')],
  ['the second tab solves an exercise and marks a paragraph', two, async () => { await go('lesson/25'); await press('Mark paragraph 25.2', '.body'); await type('Your answer', RIGHT, '.ex'); await press('Check', '.ex'); await see(/You can now/, '.ex .res') }],
  ['the first tab shows both without being touched, and adds a mark', async () => { await see('What it opens up', '.next'); same('the mark', $('.pn[data-p="2"]').getAttribute('aria-pressed'), 'true'); await press('Mark paragraph 25.3', '.body') }],
  ['the second tab has all of them, and adds one', two, async () => { await until('both marks', () => state().marks.length === 2); await press('Mark paragraph 25.4', '.body') }],
  ['and so has the first, which now writes a spec', async () => { await until('three marks', () => state().marks.length === 3); await go('practice'); await press('New spec'); await type('Name', 'Lamp', '.write'); await type('Spec', '---- MODULE Lamp ----\nVARIABLE a', '.write'); tick(350); same('saved', stored().specs[1].text, '---- MODULE Lamp ----\nVARIABLE a') }],
  ['the second tab writes more in the same spec', two, async () => { await until('the spec', () => state().specs.length === 2); await go('practice/' + state().specs[1].id); await type('Spec', '---- MODULE Lamp ----\nVARIABLE an_hour_of_work', '.write'); tick(350) }],
  ['the first tab shows it without being touched, and adds to it', async () => { await until('the new text', () => $('.text textarea').value.includes('an_hour_of_work')); await type('Spec', $('.text textarea').value + '\nmore', '.write'); tick(350); same('nothing is lost', stored().specs[1].text, '---- MODULE Lamp ----\nVARIABLE an_hour_of_work\nmore') }],
  ['the first tab is loaded again', reload, () => go('lesson/25')],
  ['the second tab marks one more', two, async () => { await go('lesson/25'); await press('Mark paragraph 25.1', '.body') }],
  ['the first tab shows it when the reader comes back to it', async () => { document.dispatchEvent(new Event('visibilitychange')); same('the mark', $('.pn[data-p="1"]').getAttribute('aria-pressed'), 'true'); await go('practice/' + state().specs[1].id) }],
  ['a change in both tabs at the same moment keeps both texts', async () => { await type('Spec', 'typed here', '.write'); const now = stored(); now.specs[1].text = 'typed there'; localStorage.setItem('tla-course-2', JSON.stringify(now)); tick(350); await see('is kept as “Lamp 2”', '.files'); same('both', stored().specs.slice(1).map(s => s.text), ['typed there', 'typed here']) }])

/* Tiles and large words, on the narrowest and the widest window */
function outside(where) {
  const out = []; if (wide()) out.push(where + ' scrolls sideways')
  for (const el of $$('.tile .large, .tile .loud, .tile p, .chart b')) { const r = document.createRange(); r.selectNodeContents(el); const a = r.getBoundingClientRect(), b = el.closest('.tile').getBoundingClientRect(); if (a.width && (a.left < b.left || a.right > b.right || a.bottom > b.bottom)) out.push(`${where}: ${el.textContent}`) }
  return out
}
const tiles = async () => { const long = course.lessons().reduce((a, b) => a.title.length > b.title.length ? a : b), out = [...outside('the first visit')]; await go('lesson/' + long.id); out.push(...outside('the end of the lesson')); await go('home'); await see('Carry on'); out.push(...outside('home')); await go('place'); out.push(...outside('my place')); await go('practice'); await press('Check', '.write'); await answered(); out.push(...outside('practice')); same('outside their tile', out, []) }
feature('phone',
  ['the menu opens every screen, and none scrolls sideways', { size: [390, 844] }, async () => { for (const [t, at] of [['Map', 'map'], ['Practice', 'practice'], ['Words', 'words'], ['My place', 'place'], ['Settings', 'settings'], ['Lessons', 'home']]) { await press('Menu', 'header'); await press(t, '.sheetnav'); same(t, [location.hash, $('.sheetnav')], ['#' + at, null]); ok(t + ' has no sideways scroll', !wide()) } await picture('phone') }],
  ['a bench works with a thumb', async () => { await go('lesson/13'); await push(can($('.bench'))[0]); await see('state 2', '.bench .run'); same('buttons too low for a thumb', all(/./, '.bench', '.acts button, .ctl button, .run button').filter(b => b.getBoundingClientRect().height < 28).map(name), []) }])
feature('narrowest window', ['large words stay inside their tile, with the longest name', { size: [320, 640] }, tiles])
feature('widest window', ['large words stay inside their tile, with the longest name', { size: [1920, 1200] }, tiles])
})()
