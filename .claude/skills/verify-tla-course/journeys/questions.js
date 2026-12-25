// Questions in the text.

//// a wrong choice says why, and waits in My place
await go('lesson/25'); await see('Why don’t we just write SF everywhere'); const q = document.querySelector('[data-q=why]')
const pick = right => [...q.querySelectorAll('[data-opt]')]
let wrong = null, right = null
for (const o of pick()) { o.scrollIntoView({ block: 'center' }); await press(name(o), '[data-q=why]'); const t = text('[data-q=why]'); ok('there is a reason', q.querySelector('.why').textContent.length > 10); if (/ Right/.test(t)) right = name(o); else { wrong = q.querySelector('.why').textContent; await shot('questions-1') } }
ok('one is right', right); const first = pick().find(o => !/Right$/.test(name(o))); await press(name(first), '[data-q=why]'); await go('place'); await see('Why don’t we just write SF everywhere'); await shot('questions-2'); return [wrong, right]
//// the link in My place leads back to the question
await press(/Why don’t we just write SF/); await see('Fair turns'); ok('the question is in view', Math.abs(document.getElementById('q-why').getBoundingClientRect().top) < 700)
//// the right choice takes it off the list
for (const o of [...document.querySelectorAll('[data-q=why] [data-opt]')]) { await press(name(o), '[data-q=why]'); if (/Right$/.test(name(o))) break }
await go('place'); await see('Nothing here. A question you got wrong waits here')
//// and it stays off the list after closing and opening the course [reload]
await go('place'); await see('Nothing here. A question you got wrong waits here')
