# What was checked

Checked on 27 December 2026, with `./check --fresh`. The 11,700 random specs in the first table ran at commit `f805684`, before the look changed. All other rows ran on the finished version.

**The promise:** the page never says a spec holds when it breaks, and never says it breaks when it holds. What it can't read it names, and then it gives no verdict.

No disagreement with TLC 1.7.4, the original checker, was left in anything below. That is evidence for these specs. It isn't a proof for every spec.

## The checker against TLC

For each spec both had to give the same verdict, the same number of states and a shortest failing run of the same length.

| Which specs | How many | Same | No comparison | Different |
| --- | --- | --- | --- | --- |
| Every spec, answer and wrong answer in the 36 lessons | 611 | 606 | 5 | 0 |
| Every spec in `course/specs`, some also without `SYMMETRY` | 453 | 428 | 25 | 0 |
| Written by hand, for rare parts of the language and for typing mistakes | 1,154 | 1,103 | 51 | 0 |
| Faults found once | 49 | 44 | 5 | 0 |
| Made at random, at commit `f805684` | 11,700 | 11,649 | 51 | 0 |
| Made at random, and run again with every change to the checker | 2,700 | 2,685 | 15 | 0 |

"No comparison" has three causes:

- The page said that it can't read a part or that the spec is too big or too deep. For the course's own specs that is mostly `SYMMETRY`.
- TLC stopped before the end or couldn't read the promise.
- Both found a fault, but not the same one first.

TLC's answers are kept in `test/answers.txt`, each under a hash of its question. So a spec that hasn't changed isn't asked about again, and one that has changed fails until TLC was asked. Which specs have no comparison is kept too, so a new one fails.

Also compared: 4,000 random values, all 9,245 pairs of signs written without brackets, and the translation of each PlusCal program in the lessons.

- **Runs that never end** are held to a weaker rule: the page's must not be longer than TLC's. TLC doesn't look for the shortest one. In 2,283 random cases a much longer search found no shorter run than the page's.
- **Every failing run is walked again.** It must begin where the spec begins, take only steps the spec allows, and go wrong at its end and not before.
- **TLC is wrong in nine small cases**, and the page isn't copied from it there. `SLIPS` in `test/checker.mjs` lists them with a reason that needs no tool. 3,000 random promises of the same kind have a value that is known without TLC.
- **The states of each step** are the bars in the chart. In each of these specs they add up to the number of states, no step is empty, and there are as many steps as the deepest state needs.

## The lessons

- At least one plausible wrong answer to each exercise is tried, and each one fails. Five of them never end, so there is nothing to compare.
- Two reviewers read the lessons, tried wrong answers and looked for false sentences. They reported 24 things, and all 24 are repaired and tested where a test is possible.
- The worst: eight exercises accepted a wrong answer (lessons 7, 14, 16, 18, 23, 25, 28 and 36). Seven refused a right one. Lessons 9, 13 and 16 had a false sentence. A spec passed though a constant had no value. Work could be lost with two tabs open or a full store.
- Five more faults in the checker came to light after the reviews. All are repaired and tested:
  - It looked past a function that has no value somewhere.
  - It said that a function which calls itself 1,500 times never ends. Now it says that this is too deep for it.
  - In a spec with no first state it called a promise broken where TLC finds nothing to check. The promise named a variable and never used it.
  - It stopped at a part without a value when every variable already had its next value and the part no longer mattered.
  - A failing run that never ends was sometimes one state longer than TLC's.

  The last three showed up in 5 of 19,800 random specs. So the random specs were made anew after the last repair, and only those are counted above.

- The new tests found four slips in the lessons. The word list named the wrong lesson for "prime" and "model", and no lesson used the word "element". Eleven specs that exercises are tried in had no wrong answer that needed them. All are repaired, and two new rules look for more.

## What must be so

Each line is one test or more. The names are printed when something is wrong.

| What | Proven by |
| --- | --- |
| No command, power cut, full disk, second tab or damaged file loses the reader's work | `work`: every command is stopped after each single write |
| A copy comes back whole, and each of these steps can be undone | `work`, `app` |
| Only a right answer of the reader's own counts as solved | `work`, `app` |
| Every lesson can be reached and solved in the order of the map | `work` |
| Search finds lessons, words and paragraphs, and leads to the right place | `work`, `app` |
| The command line does all that the page does, and says what is wrong | `work` |
| Each lesson's specs do what the text says, and every sum has a value | `course` |
| Each exercise takes our answer and every other right one, and refuses each wrong one with a reason | `course` |
| Every link, word, drawing, film and older text that a lesson names is there | `course` |
| Every screen of the page works with pointer and keys, and is there again after closing | `app` |
| No word leaves its drawing in any state of any machine, on a computer or a phone | `app` |
| Nothing is wider than the window from 320 to 1920 points | `app` |
| All 115 old addresses open the same text | `app` |

The app is opened in hidden windows. @@APP@@ The page's own clock is held still, and each step waits for what must happen, never for a time.

## Are the tests any good?

@@FAULTS@@

## Faults that the new tests found

- A list that doubles with every step filled the memory. Now the page says that it is too long.
- "Choose a file" sometimes did nothing, because the browser had thrown the field away before a file was chosen.
- A link to an older problem showed the top of its page when that page was already open.
- A tab that had been loaded again didn't notice what another tab saved. Now it looks when the reader comes back to it.

## How long it takes

@@TIMES@@

## Not proven

- Specs with more than a few thousand states, apart from a few in `course/specs`, and random runs longer than about 15 steps.
- Lesson 31's proofs. The tool that checks them, TLAPS, isn't on this Mac.
- A real phone, and Safari, Chrome and Firefox themselves. The hidden windows use Safari's engine.
- The colour setting "Like my computer", because that would change the Mac's own setting.
- The memory of the old Mac app with its server. The installed app wasn't started.
- The older texts under "The longer text". They are kept word for word, and the reviewers didn't read them in full.
- `cua-driver`. There is no Mac app to drive, so an agent uses the command line.

## Do it again

```sh
./check --fresh
node test/ask.mjs random 734000 1000     # new random specs, with TLC
node test/faults.mjs                     # every planted mistake
```
