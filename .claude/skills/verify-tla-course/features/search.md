# Search

Search looks through lessons, words and paragraphs, and opens the place that was found.

## Sub-features

- `search-open` opens with ⌘K, with / and with a press.
- `search-keys` moves and opens with the keyboard.
- `search-place` goes to one paragraph.
- `search-none` says that nothing fits.

## How to get to it (user POV)

- Press ⌘K, Ctrl K or /.
- Choose `Search` at the top.
- Run `tools/tla-course.mjs search WORDS`.

## Driving it

Preconditions: Empty data.

- **Run it.** `test/app/run.sh search`. The last line says how many steps ran and that 0 were wrong.
- **Find.** Type `fair`. Lessons, words and paragraphs appear in groups.
- **Keyboard.** Press the down arrow and Enter. The second hit opens.
- **Paragraph.** Search `bigger demand` and choose it. Lesson 25 opens with paragraph 4 at the top.

## Gotchas

- / writes a / while the reader is in a text field.
