// The first screen: the broken door, and the list of lessons.

//// the first screen shows the door and all 36 lessons
await see('Find the mistake before you build it'); ok('36 rows', all(/./, '.contents', '.row a.t').length === 36); await shot('start-1')
//// the reader opens the door with the bolt out, and the page says it is trouble
await press('Open the door', '.bench'); await press('Push the bolt out', '.bench'); await see('Trouble. The door is open and the bolt sticks out.', '.bench .say'); await shot('start-2')
//// Start lesson 1 opens it
await press('Start lesson 1'); await see('After this lesson you can'); ok('the title', document.title === 'States and steps, TLA+ Course')
//// an address that doesn't exist goes to the first screen
await go('lesson/99'); ok('the list of lessons', all(/./, '.contents', '.row a.t').length === 36)
//// the first screen now offers to go on where the reader was
await shot('start-3'); return text('main > .page > :first-child')
