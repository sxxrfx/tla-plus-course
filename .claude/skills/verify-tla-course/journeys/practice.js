// The reader's own specs.

//// a first spec is there, and Check runs it
await go('practice'); await press('Check', '.write'); await until('an answer', () => document.querySelector('.answer .res:not(:has(.busy))')); await shot('practice-1'); return text('.answer')
//// a new spec that breaks its promise shows the run and the line
await press('New spec'); await type('Name', 'Lamp', '.write')
await type('Spec', '---- MODULE Lamp ----\nEXTENDS Naturals\nVARIABLE lit\nInit == lit = 0\nNext == lit\' = (lit + 1) % 4\nDim == lit < 3\n====', '.write'); await type('What to check', 'INIT Init\nNEXT Next\nINVARIANT Dim', '.write')
await press('Check', '.write'); await see('Dim', '.answer'); await see('state 4', '.answer'); await shot('practice-2'); return text('.answer .head')
//// the line in the answer selects that line in the spec
const w = document.querySelector('.answer .where'); await press(name(w), '.answer'); const t = document.querySelector('.text textarea'); return t.value.slice(t.selectionStart, t.selectionEnd)
//// a repaired spec holds, with the number of states
await type('Spec', document.querySelector('.text textarea').value.replace('% 4', '% 3'), '.write'); await press('Check', '.write'); await see('3 states', '.answer'); await see('Lamp', '.files'); return text('.answer .head')
//// part of TLA+ that this checker can't do is refused by name
await type('What to check', 'INIT Init\nNEXT Next\nINVARIANT Dim\nSYMMETRY Perms', '.write'); await press('Check', '.write'); await see(/SYMMETRY|symmetr/i, '.answer'); await see('This is a gap in this checker', '.answer'); await shot('practice-3'); await press(name(document.querySelector('.answer .where')), '.answer'); const t = document.activeElement; ok('its line is chosen', t.value.slice(t.selectionStart, t.selectionEnd) === 'SYMMETRY Perms'); return text('.answer')
//// a very large spec can be stopped
await type('Spec', '---- MODULE Lamp ----\nEXTENDS Naturals\nVARIABLES a, b\nInit == a = 0 /\\ b = 0\nNext == (a\' = a + 1 /\\ b\' = b) \\/ (b\' = b + 1 /\\ a\' = a)\n====', '.write'); await type('What to check', 'INIT Init\nNEXT Next', '.write'); await press('Check', '.write'); await see(/states so far/, '.answer'); await press('Stop', '.answer'); await see('Stopped', '.answer'); return text('.answer')
//// a deleted spec can be put back
await press('Delete Lamp', '.files'); await gone('Lamp', '.files ul'); await see('Deleted “Lamp”', '.files'); await press('Undo', '.files'); await see('Lamp', '.files ul')
//// two deleted specs can both be put back
await press('New spec'); await type('Name', 'Door', '.write'); await sleep(400); await press('Delete Door', '.files'); await press('Delete Lamp', '.files'); await see('Deleted “Lamp”', '.files'); await press('Undo', '.files'); await see('Deleted “Door”', '.files'); await press('Undo', '.files'); await see('Door', '.files ul'); await see('Lamp', '.files ul'); return text('.files')
//// the specs are still there after closing and opening the course [reload]
await go('practice'); await see('Lamp', '.files ul'); await see('My first spec', '.files ul'); return text('.files')
//// Open in Practice brings a spec from a lesson
await go('lesson/13'); await see('The last ticket'); await press('Open in Practice', '.bench .ctl'); await see(/Split/i, '.files ul'); await press('Check', '.write'); await until('an answer', () => document.querySelector('.answer .res:not(:has(.busy))')); await shot('practice-4'); return text('.answer .head')
