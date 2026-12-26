# The longer text

The text of the first version is kept whole: 103 places with figures, questions and problems, in a file that is read only when it is asked for.

## Sub-features

- `longer-open` opens from a lesson, with figures.
- `longer-quiz` answers a choice.
- `longer-read` ticks a text as read.
- `longer-problem` opens a problem at its own place.
- `longer-practice` takes a spec to Practice.
- `longer-old-links` opens the same text for a link to the first version's website, such as `#counter`.
- `longer-all` opens every link of every lesson.

## How to get to it (user POV)

- Choose a link under `The longer text` at the end of a lesson.
- Choose a link inside another longer text.

## Driving it

Preconditions: Empty data. `longer.js` is beside `index.html`.

- **Run it.** `test/app/run.sh longer`. The last line says how many steps ran and that 0 were wrong.
- **Open.** Choose the longer text of lesson 25. The heading and more than three figures are there.
- **Quiz.** Choose the right answer. `Right.` appears.
- **All.** The feature follows every link of all 36 lessons. Each has its text, no figure is empty and every place exists.

## Gotchas

- Without `longer.js` the lessons still work, and this part says that the file is missing.
