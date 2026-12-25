// The map of the lessons.

//// the map shows 36 lessons and picks the one that is next
await go('map'); await see('States and steps', '.map aside'); ok('36', document.querySelectorAll('.map .node').length === 36); await shot('map-1')
//// a press on a lesson tells what it needs and lights the way to it
await press(/^Lesson 25,/, '.map'); await see('Fair turns', '.map aside'); ok('lines are lit', document.querySelectorAll('.map .edge.on').length > 3); await shot('map-2'); return text('.map aside')
//// the keyboard can do the same
const n = document.querySelector('.node[data-n="14"]'); n.focus(); await key('Enter'); await see('One key, two people', '.map aside')
//// the button opens the lesson, and the lesson leads back to its place on the map
await press('Open lesson 14', '.map aside'); await see('After this lesson you can'); await press('Show on the map', '.side'); await see('One key, two people', '.map aside'); ok('the address', location.hash === '#map/14')
