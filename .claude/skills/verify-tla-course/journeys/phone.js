// On a phone. Drive it with 390x844.

//// the menu opens every screen
await shot('phone-1'); for (const t of ['Map', 'Practice', 'Words', 'My place', 'Settings', 'Lessons']) { await press('Menu', 'header'); await press(t, '.sheetnav'); await sleep(150); ok(t + ' has no sideways scroll', document.documentElement.scrollWidth <= innerWidth) }
//// no lesson is wider than the screen
const wide = []; for (let n = 1; n <= 36; n++) { await go('lesson/' + n); await sleep(30); if (document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('.lines')].some(x => x.scrollWidth > x.clientWidth)) wide.push(n) } ok('too wide: ' + wide, !wide.length)
//// a bench works with a thumb
await go('lesson/13'); await press('Ada looks', '.bench .acts'); await see('state 2', '.bench .run'); await shot('phone-2'); const small = all(/./, '.bench', 'button').filter(b => b.getBoundingClientRect().height < 28).length; return small + ' buttons lower than 28 pixels'
//// large words stay inside their tile on the narrowest screen, with the longest name [320x640]
const out = []; const look = where => { if (document.documentElement.scrollWidth > innerWidth) out.push(where + ' scrolls sideways'); for (const el of document.querySelectorAll('.tile .large, .tile .loud, .tile p, .chart b')) { const r = document.createRange(); r.selectNodeContents(el); const a = r.getBoundingClientRect(), b = el.closest('.tile').getBoundingClientRect(); if (a.width && (a.left < b.left || a.right > b.right || a.bottom > b.bottom)) out.push(where + ': ' + el.textContent) } }
const long = course.lessons().reduce((a, b) => a.title.length > b.title.length ? a : b); look('first visit'); await go('lesson/' + long.id); look('end of the lesson'); await go('home'); await see('Carry on'); look('home'); await shot('phone-3'); await go('place'); look('my place')
await go('practice'); await press('Check', '.write'); await until('an answer', () => document.querySelector('.answer .res:not(.busy)')); look('practice'); ok('outside their tile: ' + out.join(', '), !out.length); return long.title
//// and in the widest window [1920x1200]
const out = []; const look = where => { if (document.documentElement.scrollWidth > innerWidth) out.push(where + ' scrolls sideways'); for (const el of document.querySelectorAll('.tile .large, .tile .loud, .tile p, .chart b')) { const r = document.createRange(); r.selectNodeContents(el); const a = r.getBoundingClientRect(), b = el.closest('.tile').getBoundingClientRect(); if (a.width && (a.left < b.left || a.right > b.right || a.bottom > b.bottom)) out.push(where + ': ' + el.textContent) } }
const long = course.lessons().reduce((a, b) => a.title.length > b.title.length ? a : b); look('first visit'); await go('lesson/' + long.id); look('end of the lesson'); await go('home'); await see('Carry on'); look('home'); await shot('phone-4'); await go('place'); look('my place')
await go('practice'); await press('Check', '.write'); await until('an answer', () => document.querySelector('.answer .res:not(.busy)')); look('practice'); ok('outside their tile: ' + out.join(', '), !out.length); return long.title
