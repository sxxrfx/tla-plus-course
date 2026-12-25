# Settings

The reader chooses colours, size of the text, moving drawings and how signs in specs look.

## Sub-features

- `set-colours` changes between light and dark.
- `set-size` changes the text.
- `set-motion` stops drawings from moving.
- `set-signs` shows signs as maths or as typed.
- `set-kept` keeps all of it.

## How to get to it (user POV)

- Choose `Settings` at the top.
- Run `tools/tla-course.mjs look NAME VALUE`.

## Driving it with drive

Preconditions: Empty data.

- **Run it.** `.claude/skills/verify-tla-course/run.sh PROOF settings`. Every line starts with `ok`, and the command ends with 0.
- **Colours.** Choose `Blackboard`, then `Paper`. The colour of the page changes each time.
- **Size.** Choose `Large`. The text grows.
- **Signs.** Choose `As typed`. The spec in lesson 13 shows `/\` in place of ∧.
- **Keep it.** Close and open the course. Every choice is still there.
- **Proof.** settings-1.png and settings-2.png in the folder you gave.

## Gotchas

- `Like my computer` follows the Mac. The hidden window can’t change the colours of the Mac, so that choice is only seen, not driven.
