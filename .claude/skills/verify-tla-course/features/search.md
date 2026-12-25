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

## Driving it with drive

Preconditions: Empty data.

- **Run it.** `.claude/skills/verify-tla-course/run.sh PROOF search`. Every line starts with `ok`, and the command ends with 0.
- **Find.** Type `fair`. Lessons, words and paragraphs appear in groups.
- **Keyboard.** Press the down arrow and Enter. The second hit opens.
- **Paragraph.** Search `bigger demand` and choose it. Lesson 25 opens with paragraph 4 at the top.
- **Proof.** search-1.png in the folder you gave.

## Gotchas

- / writes a / while the reader is in a text field.
