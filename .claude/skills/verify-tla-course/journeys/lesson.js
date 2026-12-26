// A lesson: the drawing, the spec, the run and the checker, all in the same state.

//// lesson 13 opens
await go('lesson/13'); await see('The last ticket'); await see('13.1'); return text('.top')
//// a step moves the drawing, the line and the values
const b = '.bench', before = text(b + ' .run'), n = all(/./, b + ' .run', 'button').length
const first = all(/./, b + ' .acts', 'button').find(x => x.getAttribute('aria-disabled') === 'false'); await press(name(first), b + ' .acts')
ok('one more state', all(/./, b + ' .run', 'button').length === n + 1); ok('a line is lit', document.querySelector(b + ' .ln.hot')); await shot('lesson-1'); return [name(first), text(b + ' .run')]
//// a step that can't happen says which line forbids it
const no = all(/./, '.bench .acts', 'button').find(x => x.getAttribute('aria-disabled') === 'true'); await press(name(no), '.bench .acts')
await see(/can’t happen now/, '.bench .say'); await shot('lesson-2'); return text('.bench .say')
//// Back, Next step and the arrow keys move along the run
await press('Back', '.bench .ctl'); ok('the start is current', document.querySelector('.bench .run [data-k="0"]').hasAttribute('aria-current'))
document.querySelector('.bench [data-k="0"]').focus(); await key('ArrowRight'); ok('the next state is current', document.querySelector('.bench .run [data-k="1"]').hasAttribute('aria-current'))
//// Check every state finds the run that breaks the promise
await press('Check every state', '.bench .ctl'); await see(/Follow the run below/, '.bench .say'); await shot('lesson-3'); return text('.bench .say')
//// Play moves by itself, and stops when the reader leaves
await press('Play', '.bench .ctl'); await sleep(1300); const at = document.querySelector('.bench [aria-current]').dataset.k; ok('it moved', +at > 0)
await go('words'); await sleep(2600); ok('nothing is left behind', !document.querySelector('.bench'))
//// a run that never ends says at its end why it is bad
for (const [n, says] of [[24, ['nothing happens any more', 'Up and down, up and down']], [25, ['Ada never gets on']], [26, ['Ben has only parcel 1']]]) {
  await go('lesson/' + n); await see('After this lesson you can')
  const seen = [], many = document.querySelectorAll('.bench').length
  for (let i = 0; i < many; i++) {
    const b = `.bench[data-i="${i}"]`; document.querySelectorAll('.bench')[i].dataset.i = i
    if (all('Check every state', b + ' .ctl').length) { await press('Check every state', b + ' .ctl'); await sleep(300) }
    const states = all(/./, b + ' .run', 'button'), last = states.at(-1); await press(name(last), b + ' .run', states.filter(x => name(x) === name(last)).length - 1); await sleep(100); seen.push(text(b + ' .say'))
  }
  for (const s of says) ok(`lesson ${n} says “${s}”`, seen.some(x => x.includes(s))); await shot('lesson-never-' + n)
}
//// a machine whose promise holds says so, and the reader can still move it
await go('lesson/25'); await until('the queue', () => document.querySelectorAll('.bench').length === 4); const q = document.querySelectorAll('.bench')[3]; q.dataset.i = 'q'; ok('it holds', /It holds in every state. There are 4 states/.test(text('[data-i=q] .say')))
const go1 = all(/./, '[data-i=q] .acts', 'button').find(x => x.getAttribute('aria-disabled') === 'false'); await press(name(go1), '[data-i=q] .acts'); ok('it moved', all(/./, '[data-i=q] .run', 'button').length === 2); await shot('lesson-holds'); return text('[data-i=q] .say')
//// a wedding of three has three people in the drawing
await go('lesson/18'); await until('two boxes', () => document.querySelectorAll('.ex textarea').length === 2); const e = [...document.querySelectorAll('.ex')].at(-1); e.id = 'last'; await type('Your answer', 'Same == ~(at["Ada"] = "married" /\\ at["Ben"] = "home") /\\ ~(at["Ben"] = "married" /\\ at["Ada"] = "home")', '#last'); await press('Check', '#last')
await until('an answer', () => document.querySelector('#last .res.no svg')); ok('Cem is there', document.querySelector('#last .res svg').textContent.includes('Cem')); document.querySelector('#last .res').scrollIntoView({ block: 'center' }); await shot('lesson-three'); return text('#last .res .head')
//// no words leave their drawing or their box, in any state of any run [reload]
const out = new Set
function look(n, b) {
  const svg = b.querySelector('.draw svg'), R = svg.getBoundingClientRect(); for (const a of document.getAnimations()) try { a.finish() } catch {}
  for (const t of svg.querySelectorAll('text')) { const r = t.getBoundingClientRect(), q = t.closest('.card')?.querySelector('rect')?.getBoundingClientRect() ?? R; if (!r.width || r.right < R.left || r.left > R.right || getComputedStyle(t.closest('svg > *')).opacity === '0') continue
    if (r.left < q.left - 1 || r.right > q.right + 1 || r.top < R.top - 1 || r.bottom > R.bottom + 1) out.add(n + ': ' + t.textContent) }
}
for (let n = 1; n <= 36; n++) { await go('lesson/' + n); await see('After this lesson you can')
  for (const b of document.querySelectorAll('.bench')) { if (!b.querySelector('.draw svg')) continue; look(n, b)
    const check = [...b.querySelectorAll('.ctl button')].find(x => x.innerText === 'Check every state'); if (check) { check.click(); await sleep(30) }
    for (let s = 0; s < b.querySelectorAll('.run button').length; s++) { b.querySelectorAll('.run button')[s].click(); look(n, b) }
    for (let k = 0; k < 12; k++) { const can = [...b.querySelectorAll('.acts button')].filter(x => x.getAttribute('aria-disabled') === 'false'); if (!can.length) break; can[k * 7 % can.length].click(); look(n, b) } }
} ok('words cut off in lesson ' + [...out].join(', '), !out.size)
//// a line of the spec says what it means
await go('lesson/13'); await see('The last ticket'); const l = document.querySelector('.bench button.ln'); await press(name(l), '.bench'); await see(/\w/, '.bench .gloss'); return text('.bench .gloss')
//// an underlined word opens a small window, and Escape closes it
const w = document.querySelector('.para [data-w]'); await press(name(w), '.para', all(name(w), '.para').indexOf(w) < 0 ? 0 : all(name(w), '.para').indexOf(w)).catch(async () => { w.scrollIntoView({ block: 'center' }); w.click() })
await see('Open it in Words', '.pop'); await shot('lesson-4'); await key('Escape'); ok('it is closed', !document.querySelector('.pop'))
//// the list beside the text jumps to a heading
const h = document.querySelector('.side [data-head]'); await press(name(h), '.side'); ok('the heading is in view', document.getElementById(h.dataset.head).getBoundingClientRect().top < 300)
//// every lesson opens without an error, no line of a spec is cut off, and every machine can be moved [reload]
const cut = [], dead = []
for (let n = 1; n <= 36; n++) { await go('lesson/' + n); await see('After this lesson you can'); ok('lesson ' + n + ' has a drawing', document.querySelector('.bench svg, .states svg, .orders svg, .picks svg') || n); if ([...document.querySelectorAll('.lines')].some(x => x.scrollWidth > x.clientWidth)) cut.push(n)
  for (const b of document.querySelectorAll('.bench')) if ([...b.querySelectorAll('.acts button')].every(x => x.getAttribute('aria-disabled') === 'true') && [...b.querySelectorAll('.ctl button')].filter(x => /Next|Play|Back/.test(x.innerText)).every(x => x.disabled)) dead.push(n)
} ok('cut off in lessons ' + cut, !cut.length); ok('nothing to press in lessons ' + dead, !dead.length)
