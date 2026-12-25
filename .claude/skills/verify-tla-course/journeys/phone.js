// On a phone. Drive it with 390x844.

//// the menu opens every screen
await shot('phone-1'); for (const t of ['Map', 'Practice', 'Words', 'My place', 'Settings', 'Lessons']) { await press('Menu', 'header'); await press(t, '.sheetnav'); await sleep(150); ok(t + ' has no sideways scroll', document.documentElement.scrollWidth <= innerWidth) }
//// no lesson is wider than the screen
const wide = []; for (let n = 1; n <= 36; n++) { await go('lesson/' + n); await sleep(30); if (document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('.lines')].some(x => x.scrollWidth > x.clientWidth)) wide.push(n) } ok('too wide: ' + wide, !wide.length)
//// a bench works with a thumb
await go('lesson/13'); await press('Ada looks', '.bench .acts'); await see('state 2', '.bench .run'); await shot('phone-2'); const small = all(/./, '.bench', 'button').filter(b => b.getBoundingClientRect().height < 28).length; return small + ' buttons lower than 28 pixels'
