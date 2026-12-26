// The same course open in two tabs.

//// the first tab is on lesson 25
await go('lesson/25'); await see('Fair turns')
//// the second tab solves an exercise and marks a paragraph [tab 2]
await go('lesson/25'); await see('Fair turns'); await press('Mark paragraph 25.2', '.body'); await type('Your answer', 'Fair == \\A p \\in Kids : TRUE /\\ SF_swing(GetOn(p)) /\\ WF_swing(GetOff(p))', '.ex'); await press('Check', '.ex'); await see(/You can now/, '.ex .res')
//// the first tab shows both without being touched
await see('What it opens up', '.next'); ok('the mark', document.querySelector('.pn[data-p="2"]').getAttribute('aria-pressed') === 'true'); await shot('tabs-1')
//// each tab adds a mark, and none is lost
await press('Mark paragraph 25.3', '.body')
//// the second tab has all of them [tab 2]
await until('both marks', () => course.state().marks.length === 2); await press('Mark paragraph 25.4', '.body'); return course.state().marks
//// and so has the first
await until('three marks', () => course.state().marks.length === 3); return course.state().marks
//// the first tab writes a spec
await go('practice'); await press('New spec'); await type('Name', 'Lamp', '.write'); await type('Spec', '---- MODULE Lamp ----\nVARIABLE a', '.write'); await until('it is saved', () => course.state().specs.length === 2 && localStorage.getItem('tla-course-2').includes('VARIABLE a')); return location.hash
//// the second tab writes more in the same spec [tab 2]
await go('practice/' + course.state().specs[1].id); await type('Spec', '---- MODULE Lamp ----\nVARIABLE an_hour_of_work', '.write'); await until('it is saved', () => localStorage.getItem('tla-course-2').includes('an_hour_of_work'))
//// the first tab shows it without being touched, and adds to it
await until('the new text', () => document.querySelector('.text textarea').value.includes('an_hour_of_work')); await type('Spec', document.querySelector('.text textarea').value + '\nmore', '.write'); await sleep(500); ok('nothing is lost', /an_hour_of_work.*more/.test(localStorage.getItem('tla-course-2')))
//// a change in both tabs at the same moment keeps both texts
await type('Spec', 'typed here', '.write'); const kept = JSON.parse(localStorage.getItem('tla-course-2')); kept.specs[1].text = 'typed there'; localStorage.setItem('tla-course-2', JSON.stringify(kept)); await see('is kept as “Lamp 2”', '.files'); const now = localStorage.getItem('tla-course-2'); ok('both', now.includes('typed here') && now.includes('typed there')); await shot('tabs-2'); return text('.files')
