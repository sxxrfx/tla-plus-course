// Copies of the reader's work, and what happens when it is damaged.

//// some work to lose
await go('lesson/25'); await see('Fair turns'); await press('Mark paragraph 25.1', '.body'); await go('practice'); await press('New spec'); await type('Name', 'Mine', '.write'); await sleep(100)
//// Save a copy writes a file
await go('settings'); await press('Save a copy'); await sleep(500); const f = (await files()).find(x => /^tla-course-\d/.test(x)); ok('a file with today as its date', f?.includes(new Date().toLocaleDateString('sv-SE'))); await give(f); return f
//// Start again forgets the marks and keeps the specs, and Undo brings everything back
await press('Start again'); await see('The course starts again from lesson 1.'); ok('no marks', course.state().marks.length === 0); ok('the spec is there', course.state().specs.some(s => s.name === 'Mine')); await shot('copies-1'); await press('Undo', '.told'); await see('Everything is as it was before.'); ok('the mark is back', course.state().marks[0] === '25.1')
//// a copy says what is in it before anything changes
await go('lesson/25'); await press('Mark paragraph 25.1', '.body'); ok('no marks now', course.state().marks.length === 0); await go('settings'); await press('Choose a file'); await see('1 marked paragraph'); ok('nothing changed yet', course.state().marks.length === 0); await shot('copies-2'); return text('.told')
//// Bring it back does, and can be undone
await press('Bring it back', '.told'); await see('Your copy is back.'); ok('the mark is back', course.state().marks[0] === '25.1'); await press('Undo', '.told'); await sleep(100); ok('undone', course.state().marks.length === 0)
//// a file that isn't a copy is refused and changes nothing
const was = JSON.stringify(course.state()); await give('not-a-copy.json'); await press('Choose a file'); await see('Nothing has changed.', '.told'); ok('nothing changed', JSON.stringify(course.state()) === was); await shot('copies-3'); return text('.told')
//// the file of the old Mac app adds its notes, and can be undone
await give('old-app.json'); await press('Choose a file'); await see('You read 2 lessons and wrote 1 note.', '.told'); await press('Add them', '.told'); await go('place'); await see('a note from the old app'); await see('Sets', 'main'); await shot('copies-5'); ok('the specs are still there', course.state().specs.some(s => s.name === 'Mine')); await go('settings'); return course.state().read
//// saved work that is damaged is put aside and offered as a file
localStorage.setItem('tla-course-2', '{"v":2,"solved":{"1/dr')
//// and the course opens and says so [reload]
await see('Your saved work can’t be read.', '.bar'); ok('the text is kept', localStorage.getItem('tla-course-2.broken') === '{"v":2,"solved":{"1/dr'); await shot('copies-4'); await press('Save the damaged text', '.bar'); await sleep(500); ok('a file', (await files()).includes('tla-course-damaged.txt')); await press('Go on without it', '.bar'); ok('the bar is gone', !text('.bar'))
//// lessons and notes of the first version come over once
localStorage.clear(); localStorage.setItem('tla-course-v1', JSON.stringify({ done: { diehard: true }, notes: { diehard: 'my old note' } })); return true
//// and are shown in My place [reload]
await go('place'); const s = course.state(); return [s.read, text('main')]
