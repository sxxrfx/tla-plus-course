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
