# A lesson and its machine

A lesson has text, a drawing, the spec beside it and buttons for the steps that can happen now. The reader moves the machine, and drawing, line and values follow.

## Sub-features

- `lesson-step` takes a step.
- `lesson-forbidden` says which line forbids a step.
- `lesson-along` moves along the run with buttons and arrow keys.
- `lesson-check` finds the shortest run that breaks the promise.
- `lesson-play` plays the run and stops when the reader leaves.
- `lesson-line` says what a line of the spec means.
- `lesson-word` explains an underlined word.
- `lesson-jump` jumps to a heading.
- `lesson-all` opens all 36.

## How to get to it (user POV)

- Choose a lesson on the first screen, on the map, in search or in My place.
- Choose `Next` at the end of a lesson.

## Driving it with drive

Preconditions: Empty data.

- **Run it.** `.claude/skills/verify-tla-course/run.sh PROOF lesson`. Every line starts with `ok`, and the command ends with 0.
- **Step.** Press `Ada looks` in lesson 13. The run grows to state 2 and the line for looking is lit.
- **Forbidden step.** Press a step that is off. The page names the line that forbids it.
- **Check.** Press `Check every state`. The run that sells the ticket twice appears with its last state in red.
- **Play and leave.** Press `Play`, then open another screen. Nothing moves and nothing fails after that.
- **All lessons.** The journey opens each lesson after a fresh start of the page. None throws, and every line of a spec fits in its box.
- **Proof.** lesson-1.png to lesson-4.png in the folder you gave.

## Gotchas

- A step that can’t happen is still a button, with `aria-disabled`, because pressing it gives the reason.
- The replay timer of the first version kept running after the reader left. This journey watches for that.
