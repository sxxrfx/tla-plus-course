// The reader's own specs.

//// a first spec is there, and Check runs it
await go('practice'); await press('Check', '.write'); await until('an answer', () => document.querySelector('.answer .res:not(.busy)')); await shot('practice-1'); return text('.answer')
//// a new spec that breaks its promise shows the run and the line
await press('New spec'); await type('Name', 'Lamp', '.write')
await type('Spec', '---- MODULE Lamp ----\nEXTENDS Naturals\nVARIABLE lit\nInit == lit = 0\nNext == lit\' = (lit + 1) % 4\nDim == lit < 3\n====', '.write'); await type('What to check', 'INIT Init\nNEXT Next\nINVARIANT Dim', '.write')
await press('Check', '.write'); await see('Dim', '.answer'); await see('State 4', '.answer'); await shot('practice-2'); return text('.answer .tile')
//// the chart says in words where it breaks, and the pointer and the keys give each number
const c = await until('the chart', () => document.querySelector('.answer .chart')), note = c.nextElementSibling, bars = [...c.children]; ok('a bar for each step', bars.length === 4); ok('words on the bar', bars[3].innerText.includes('breaks here')); ok('it is there at once', bars[3].querySelector('i').offsetHeight > 20)
bars[1].dispatchEvent(new PointerEvent('pointerover', { bubbles: true })); ok('the pointer', note.innerText === 'After 1 step: 1 new state'); c.dispatchEvent(new PointerEvent('pointerout', { bubbles: true })); ok('and away', note.innerText === 'New states after each step')
c.focus(); await key('End'); ok('the keys', note.innerText === 'After 3 steps: 1 new state, and here it breaks'); await key('ArrowLeft'); return note.innerText
//// the line in the answer selects that line in the spec
const w = document.querySelector('.answer .where'); await press(name(w), '.answer'); const t = document.querySelector('.text textarea'); return t.value.slice(t.selectionStart, t.selectionEnd)
//// a run that gets stuck says so, and doesn't claim that a promise broke
const spec = document.querySelector('.text textarea').value; await type('Spec', spec.replace("lit' = (lit + 1) % 4", "lit < 2 /\\ lit' = lit + 1"), '.write'); await press('Check', '.write'); await see('is stuck', '.answer'); await see('stuck here', '.answer'); ok('no promise broke', !text('.answer .tile').includes('breaks')); const said = text('.answer .tile'); await type('Spec', spec, '.write'); return said
//// a repaired spec holds, with the number of states
await type('Spec', document.querySelector('.text textarea').value.replace('% 4', '% 3'), '.write'); await press('Check', '.write'); await see('3 states', '.answer'); await see('Lamp', '.files'); return text('.answer .tile')
//// part of TLA+ that this checker can't do is refused by name
await type('What to check', 'INIT Init\nNEXT Next\nINVARIANT Dim\nSYMMETRY Perms', '.write'); await press('Check', '.write'); await see(/SYMMETRY|symmetr/i, '.answer'); await see('This is a gap in this checker', '.answer'); await shot('practice-3'); await press(name(document.querySelector('.answer .where')), '.answer'); const t = document.activeElement; ok('its line is chosen', t.value.slice(t.selectionStart, t.selectionEnd) === 'SYMMETRY Perms'); return text('.answer')
//// a very long name stays inside its tile
await type('Spec', '---- MODULE Lamp ----\nEXTENDS Naturals\nVARIABLE lit\nInit == lit = 0\nNext == lit\' = (lit + 1) % 40\nTheLampIsNeverBrighterThanSomebodyWouldLikeItToBeAtNight == lit < 39\n====', '.write'); await type('What to check', 'INIT Init\nNEXT Next\nINVARIANT TheLampIsNeverBrighterThanSomebodyWouldLikeItToBeAtNight', '.write'); await press('Check', '.write'); await see('State 40', '.answer'); ok('forty steps, at most 24 bars', document.querySelectorAll('.answer .chart > *').length <= 24)
const tile = document.querySelector('.answer .tile'), box = tile.getBoundingClientRect(); for (const el of tile.querySelectorAll('p, b')) { const r = document.createRange(); r.selectNodeContents(el); const q = r.getBoundingClientRect(); ok(el.textContent + ' stays inside', q.left >= box.left && q.right <= box.right && q.bottom <= box.bottom) } await shot('practice-5')
//// a very large spec can be stopped
await type('Spec', '---- MODULE Lamp ----\nEXTENDS Naturals\nVARIABLES a, b\nInit == a = 0 /\\ b = 0\nNext == (a\' = a + 1 /\\ b\' = b) \\/ (b\' = b + 1 /\\ a\' = a)\n====', '.write'); await type('What to check', 'INIT Init\nNEXT Next', '.write'); await press('Check', '.write'); await see(/states\s*so far/, '.answer'); await press('Stop', '.answer'); await see('Stopped', '.answer'); return text('.answer')
//// a deleted spec can be put back
await press('Delete Lamp', '.files'); await gone('Lamp', '.files ul'); await see('Deleted “Lamp”', '.files'); await press('Undo', '.files'); await see('Lamp', '.files ul')
//// two deleted specs can both be put back
await press('New spec'); await type('Name', 'Door', '.write'); await sleep(400); await press('Delete Door', '.files'); await press('Delete Lamp', '.files'); await see('Deleted “Lamp”', '.files'); await press('Undo', '.files'); await see('Deleted “Door”', '.files'); await press('Undo', '.files'); await see('Door', '.files ul'); await see('Lamp', '.files ul'); return text('.files')
//// the specs are still there after closing and opening the course [reload]
await go('practice'); await see('Lamp', '.files ul'); await see('My first spec', '.files ul'); return text('.files')
//// Open in Practice brings a spec from a lesson
await go('lesson/13'); await see('The last ticket'); await press('Open in Practice', '.bench .ctl'); await see(/Split/i, '.files ul'); await press('Check', '.write'); await until('an answer', () => document.querySelector('.answer .res:not(.busy)')); await shot('practice-4'); return text('.answer .tile')
