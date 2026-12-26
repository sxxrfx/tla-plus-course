# My place

My place shows where to go on, which paragraphs the reader marked, which questions wait and what is solved.

## Sub-features

- `place-mark` lists a marked paragraph.
- `place-back` leads to it.
- `place-progress` shows how many lessons are solved, and names each lesson.
- `place-carry` opens the course where the reader stopped.

## How to get to it (user POV)

- Choose `My place` at the top.
- Choose the number beside a paragraph to mark it.
- Choose `Carry on` on the first screen.

## Driving it

Preconditions: Empty data.

- **Run it.** `test/app/run.sh place`. The last line says how many steps ran and that 0 were wrong.
- **Mark.** Press the number 6.2. My place shows the paragraph.
- **Back.** Follow it and press the number again. The mark is gone.
- **Progress.** Point at a cell, or use the arrow keys, Home and End. The line below names the lesson and says if it is solved, ready or needs others first. Enter opens it.
- **Carry on.** Read to paragraph 6.5, go to the first screen and press `Carry on`. Paragraph 6.5 is at the top.

## Gotchas

- The place is stored a moment after scrolling stops.
