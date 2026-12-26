# What a reader can do, and how it is proven

One file for each thing a reader can reach. Read this page first, then the file you need.

## Before you start

- `test/app/run.sh` builds the course into a folder of its own, `work/tested`, and opens it there. It needs a Mac with Xcode’s command line tools.
- Each feature starts with empty data in hidden windows. No browser of the user is touched.
- The logic behind the screens is proven without a page: `node test/run.mjs`.

## How a feature is written

- All features are in `test/app/features.js`. A step has a name that says what must be so.
- Buttons and fields are found by the name a screen reader would say.
- `press` presses what lies on top at that place, so a covered button fails.
- `reload` opens the page again. `two` is a second tab with the same data.
- A step waits for what must happen, never for a time. The page’s clock stands still until `tick` moves it.

## What counts

- A step passes when the action and what came after it were both seen. An error in the page fails the step, even when the words are right.
- What can’t be driven is named under `Gotchas` in its file. Report it as not proven.

## Features

- [The first screen](./start.md) A new reader sees what the course is, a door they can break, and all 36 lessons.
- [A lesson and its machine](./lesson.md) A lesson has text, a drawing, the spec beside it and buttons for the steps that can happen now.
- [Questions in the text](./questions.md) A question asks before the text answers.
- [Exercises](./exercises.md) The reader writes a part of a spec.
- [The map](./map.md) The map shows which lesson needs which.
- [Practice](./practice.md) The reader writes their own specs.
- [Words and signs](./words.md) Every special word and every sign has one place that explains it, with an example and the lesson where it comes first.
- [Search](./search.md) Search looks through lessons, words and paragraphs, and opens the place that was found.
- [My place](./place.md) My place shows where to go on, which paragraphs the reader marked, which questions wait and what is solved.
- [Settings](./settings.md) The reader chooses colours, size of the text, moving drawings and how signs in specs look.
- [Copies and lost work](./copies.md) The reader can save a copy, bring it back and start again, and can undo each of these.
- [The longer text](./longer.md) The text of the first version is kept whole: 103 places with figures, questions and problems, in a file that is read only when it is asked for.
- [Two tabs](./tabs.md) The course may be open in two tabs.
- [On a phone](./phone.md) On a narrow screen the course has a menu, nothing is wider than the screen, and the machines work with a thumb.
- [The command line](./command-line.md) An agent can do everything with the course that a reader can.
