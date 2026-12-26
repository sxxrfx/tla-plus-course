# The map

The map shows which lesson needs which. A press on a lesson lights the way to it and tells what it is about.

## Sub-features

- `map-next` starts at the lesson that is next.
- `map-way` lights every lesson that leads there.
- `map-keys` works with the keyboard.
- `map-back` goes from a lesson to its place on the map.

## How to get to it (user POV)

- Choose `Map` at the top.
- Choose `Show on the map` in a lesson.

## Driving it

Preconditions: Empty data.

- **Run it.** `test/app/run.sh map`. The last line says how many steps ran and that 0 were wrong.
- **Way.** Press lesson 25. More than three lines are lit and the text beside the map changes.
- **Keys.** Focus lesson 14 and press Enter. The same happens.
- **There and back.** Press `Open lesson 14`, then `Show on the map`. Lesson 14 is chosen.

## Gotchas

- Look at the picture too: lessons at the edge were once cut off, and no step noticed.
