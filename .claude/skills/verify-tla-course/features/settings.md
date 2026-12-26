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

## Driving it

Preconditions: Empty data.

- **Run it.** `test/app/run.sh settings`. The last line says how many steps ran and that 0 were wrong.
- **Colours.** Choose `Dark`, then `Light`. The colour of the page changes each time.
- **Size.** Choose `Large`. The text grows.
- **Signs.** Choose `As typed`. The spec in lesson 13 shows `/\` in place of ∧.
- **Keep it.** Close and open the course. Every choice is still there.

## Gotchas

- `Like my computer` follows the Mac. The hidden window can’t change the colours of the Mac, so that choice is only seen, not driven.
