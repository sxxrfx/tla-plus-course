// Writing a part of a spec, and what the page says about it.

//// a wrong answer is refused, with the run that shows why
await go('lesson/25'); await see('The fairness line'); await type('Your answer', 'Fair == \\A p \\in Kids : WF_swing(GetOn(p)) /\\ WF_swing(GetOff(p))', '.ex'); await press('Check', '.ex')
await until('an answer', () => document.querySelector('.ex .res')); ok('it is refused', document.querySelector('.ex .res.no')); await shot('exercises-1'); return text('.ex .res .head')
//// a hint helps
await press('Give me a hint', '.ex'); await see(/\w/, '.ex .hints'); return text('.ex .hints')
//// an answer that can't be read names the line
await type('Your answer', 'Fair == \\A p \\in Kids : WF_swing(GetOn(p)', '.ex'); await press('Check', '.ex'); await see(/bracket|expected|read/i, '.ex .res'); return text('.ex .res')
//// our own answer works, and doesn't count as solved
await press('Show the answer', '.ex'); await press('Check', '.ex'); await see('That is our answer', '.ex'); await shot('exercises-2'); ok('lesson 25 is not solved', !text('.next').includes('What it opens up'))
//// an answer of the reader's own counts
const own = document.querySelector('.ex textarea').value.replace('Fair ==', 'Fair == TRUE /\\'); await type('Your answer', own, '.ex'); await press('Check', '.ex'); await see(/You can now/, '.ex .res'); await see('What it opens up', '.next'); await shot('exercises-3'); return own
//// the keys above the box write signs
await type('Your answer', 'x', '.ex'); const k = document.querySelector('.ex .keys button'); await press(name(k), '.ex .keys'); ok('it was typed', document.querySelector('.ex textarea').value.startsWith('x' + k.dataset.key))
//// an exercise with pictures to choose from
await go('lesson/1'); await until('the pictures', () => document.querySelector('[data-pick]')); const n = document.querySelectorAll('[data-pick]').length; let good = 0
for (let i = 0; i < n; i++) { const b = document.querySelectorAll('[data-pick]')[i]; b.scrollIntoView({ block: 'center' }); await sleep(60); b.click(); if (b.className === 'right') good++; ok('a reason', document.querySelector('.ex .why').textContent.length > 5) }
ok('one is right', good === 1); await shot('exercises-4')
//// solved lessons are still solved after closing and opening the course [reload]
ok('1 and 25', JSON.stringify(course.state().solved) === '[1,25]'); await go('home'); await shot('exercises-5'); return course.state().solved
//// half an answer is still there after a look at another page
await go('lesson/7'); await see('Your answer', 'main').catch(() => 0); await type('Your answer', 'Safe == my half answer', '.ex'); await go('words/invariant'); await go('lesson/7'); await until('the lesson', () => document.querySelector('.ex textarea')); ok('it is there', document.querySelector('.ex textarea').value === 'Safe == my half answer'); await type('Your answer', 'Safe == my other half', '.ex')
//// and after closing and opening the course [reload]
await go('lesson/7'); await until('the lesson', () => document.querySelector('.ex textarea')); ok('it is there', document.querySelector('.ex textarea').value === 'Safe == my other half'); ok('it is not solved', !course.state().solved.includes(7)); return document.querySelector('.ex textarea').value
