// The older, longer text.

//// a lesson links to it, and it opens with its figures
await go('lesson/25'); await see('The longer text'); const a = document.querySelector('.more a'); await press(name(a), '.more'); await see('I have read this'); ok('figures', document.querySelectorAll('.old figure svg').length > 3); await shot('longer-1'); return [text('.old h1'), document.querySelectorAll('.old figure svg').length]
//// links to the lessons and problems of the first version still open the same text
const went = []; for (const [old, now] of [['counter', 'longer/counter'], ['ps-l1', 'longer/ps-l1'], ['ps-l1-button', 'longer/ps-l1/ps-l1-button']]) { await go(old); await until('the text of ' + old, () => document.querySelector('.old h1, .old h2') && !document.querySelector('.old[aria-busy]')); ok(old + ' leads there', location.hash === '#' + now); went.push(text('.old h1')) } await go('longer/fairness'); return went
//// a quiz answers
const q = document.querySelector('.quiz'), r = [...q.querySelectorAll('input')].find(i => i.value === q.dataset.answer); r.scrollIntoView({ block: 'center' }); r.click(); const b = [...q.querySelectorAll('button')][0]; b.scrollIntoView({ block: 'center' }); b.click(); await see('Right.', '.quiz .quiz-feedback')
//// I have read this is kept
await press('I have read this'); await see('Not read after all'); await go('lesson/25'); await see('Read', '.more')
//// a problem opens at its own place
const p = document.querySelector('.more + .more a') ?? [...document.querySelectorAll('.more a')].at(-1); await press(name(p), '.more:last-of-type'); await sleep(500); return [location.hash, text('.old').length > 1000]
//// a spec in the longer text opens in Practice
const t = await until('a spec', () => all('Open in Practice', '.old')[0]).catch(() => null); if (!t) { await go('longer/diehard'); await see('Open in Practice') } await press('Open in Practice', '.old'); await see('What to check'); return text('.files')
//// every one of the older texts opens
const ids = [...new Set(Array.from({ length: 36 }, (_, i) => i + 1).flatMap(n => { location.hash = 'lesson/' + n; return [] }))]; let n = 0
for (let i = 1; i <= 36; i++) { await go('lesson/' + i); for (const h of [...document.querySelectorAll('.more a')].map(a => a.getAttribute('href'))) { await go(h.slice(1)); await until('the text of ' + h, () => document.querySelector('.old h1, .old h2') && !document.querySelector('.old[aria-busy]')); ok('no empty figure in ' + h, [...document.querySelectorAll('.old figure')].every(f => f.querySelector('svg'))); const at = h.split('/')[2]; ok('the place of ' + h, !at || document.getElementById(at)); n++ } }
return n
