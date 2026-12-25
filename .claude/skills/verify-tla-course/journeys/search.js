// Search, from the keyboard and with a press.

//// the keys ⌘K open it, and it finds lessons, words and paragraphs
document.body.focus(); await key('k', { metaKey: true }); await type('Search the lessons and the words', 'fair', '.over'); await see('Fair turns', '.over'); await see('In the text', '.over'); await shot('search-1')
//// the arrows and Enter open a hit
await key('ArrowDown'); ok('the second is marked', all(/./, '.over .hits', 'a')[1].classList.contains('on')); await key('Enter'); await see('Fairness', '.one'); ok('it is closed', !document.querySelector('.over'))
//// a paragraph is found by its words, and the page goes there
await press(/^Search/, 'header'); await type('Search the lessons and the words', 'bigger demand', '.over'); await press(/bigger demand/, '.over'); await see('Fair turns'); return [location.hash, Math.round(document.getElementById('p4').getBoundingClientRect().top)]
//// nothing found is said, and Escape closes it
await key('/'); await type('Search the lessons and the words', 'qqqq', '.over'); await see('Nothing fits “qqqq”.', '.over'); await key('Escape'); ok('it is closed', !document.querySelector('.over'))
