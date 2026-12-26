# Practice

The reader writes their own specs. The checker says that a promise holds, shows the shortest run that breaks it, or says which part it can’t read.

## Sub-features

- `practice-holds` gives the number of states.
- `practice-breaks` shows the run and the line.
- `practice-chart` shows how many new states each step found, and says where it breaks.
- `practice-line` selects the line in the text.
- `practice-refused` names what it can’t read, in the spec or in the settings.
- `practice-stop` stops a search that has no end.
- `practice-delete` deletes a spec and puts it back.
- `practice-kept` keeps specs after closing.
- `practice-from` takes a spec over from a lesson.

## How to get to it (user POV)

- Choose `Practice` at the top.
- Choose `Open in Practice` in a lesson or in the longer text.
- Run `tools/tla-course.mjs check FILE.tla`.

## Driving it with drive

Preconditions: Empty data. The spec `My first spec` is there.

- **Run it.** `.claude/skills/verify-tla-course/run.sh PROOF practice`. Every line starts with `ok`, and the command ends with 0.
- **Breaks.** Write the spec `Lamp` and press `Check`. `Dim` is broken in state 4 and line 6 is marked.
- **Chart.** Point at a bar, or use the arrow keys, Home and End. The line below gives its number. The last bar says `breaks here`, or `stuck here` when no step was possible.
- **Long name.** A promise with a very long name breaks in state 40. No word leaves the tile, and forty steps share at most 24 bars.
- **Repair.** Change `% 4` to `% 3`. It holds with 3 states.
- **Refused.** Add `SYMMETRY Perms`. The page says that this is a gap in the checker and points at the settings.
- **Stop.** Check two counters that grow for ever, then press `Stop`. The page claims nothing.
- **Delete.** Press the × at `Lamp`, then `Undo`. It is back.
- **Proof.** practice-1.png to practice-5.png in the folder you gave.

## Gotchas

- Whether the verdict is right is not proven here. That is the skill `prove-checker`.
