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

## Driving it with drive

Preconditions: Empty data.

- **Run it.** `.claude/skills/verify-tla-course/run.sh PROOF map`. Every line starts with `ok`, and the command ends with 0.
- **Way.** Press lesson 25. More than three lines are lit and the text beside the map changes.
- **Keys.** Focus lesson 14 and press Enter. The same happens.
- **There and back.** Press `Open lesson 14`, then `Show on the map`. Lesson 14 is chosen.
- **Proof.** map-1.png and map-2.png in the folder you gave.

## Gotchas

- Look at the picture too: lessons at the edge were once cut off, and no step noticed.
