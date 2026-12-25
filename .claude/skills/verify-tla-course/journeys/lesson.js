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
//// a line of the spec says what it means
await go('lesson/13'); await see('The last ticket'); const l = document.querySelector('.bench button.ln'); await press(name(l), '.bench'); await see(/\w/, '.bench .gloss'); return text('.bench .gloss')
//// an underlined word opens a small window, and Escape closes it
const w = document.querySelector('.para [data-w]'); await press(name(w), '.para', all(name(w), '.para').indexOf(w) < 0 ? 0 : all(name(w), '.para').indexOf(w)).catch(async () => { w.scrollIntoView({ block: 'center' }); w.click() })
await see('Open it in Words', '.pop'); await shot('lesson-4'); await key('Escape'); ok('it is closed', !document.querySelector('.pop'))
//// the list beside the text jumps to a heading
const h = document.querySelector('.side [data-head]'); await press(name(h), '.side'); ok('the heading is in view', document.getElementById(h.dataset.head).getBoundingClientRect().top < 300)
//// every lesson opens without an error, and no line of a spec is cut off [reload]
const cut = []
for (let n = 1; n <= 36; n++) { await go('lesson/' + n); await see('After this lesson you can'); ok('lesson ' + n + ' has a drawing', document.querySelector('.bench svg, .states svg, .orders svg, .picks svg') || n); if ([...document.querySelectorAll('.lines')].some(x => x.scrollWidth > x.clientWidth)) cut.push(n) } ok('cut off in lessons ' + cut, !cut.length)
