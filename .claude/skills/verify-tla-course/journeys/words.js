// The words and signs of the course.

//// a word shows its meaning and where it comes first
await go('words/fairness'); await see('Fairness', '.one'); await see('First used in', '.one'); await shot('words-1'); return text('.one')
//// the list can be narrowed, and says so when nothing fits
await type('Find in this list', 'dead', '.list'); await see('deadlock', '.list ul'); await type('Find in this list', 'zzz', '.list'); await see('No word fits “zzz”.', '.list')
//// the signs say how to type them
await press('Signs', '.seg'); await see('You type', '.one'); await shot('words-2'); return text('.one')
//// a sign in a spec opens a small window with its name
await go('lesson/13'); await see('The last ticket'); const s = document.querySelector('.ln [data-sym]'); s.scrollIntoView({ block: 'center' }); s.dispatchEvent(new MouseEvent('click', { bubbles: true })); await see('Open it in Signs', '.pop'); return text('.pop')
