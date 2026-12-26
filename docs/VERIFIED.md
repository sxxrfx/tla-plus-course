# What was checked

Checked on 26 December 2026. The 11,700 random specs in the table ran at commit `f805684`. After that the look changed, and the checker got one new thing: it counts how many new states each step finds. So all other rows ran again on the finished version, with 900 new random specs, and nothing differed.

**The promise:** the page never says a spec holds when it breaks, and never says it breaks when it holds. What it can't read it names, and then it gives no verdict.

No disagreement with TLC 1.7.4, the original checker, was left in anything below. That is evidence for these specs. It isn't a proof for every spec.

## The checker against TLC

For each spec both had to give the same verdict, the same number of states and a shortest failing run of the same length.

| Which specs | How many | Same | No comparison | Different |
| --- | --- | --- | --- | --- |
| Every spec, answer and wrong answer in the 36 lessons | 568 | 568 | 0 | 0 |
| Every spec in `course/specs`, some also without `SYMMETRY` | 453 | 428 | 25 | 0 |
| Written by hand, for rare parts of the language and for typing mistakes | 1,154 | 1,103 | 51 | 0 |
| Made at random, at commit `f805684` | 11,700 | 11,649 | 51 | 0 |
| Made at random, on the finished version | 900 | 898 | 2 | 0 |

"No comparison" has three causes:

- The page said that it can't read a part or that the spec is too big or too deep. For the course's own specs that is mostly `SYMMETRY`.
- TLC stopped before the end or couldn't read the promise.
- Both found a fault, but not the same one first. That happened 5 times.

Also compared: 4,000 random values, and all 9,245 pairs of signs written without brackets.

- **Runs that never end** are held to a weaker rule: the page's must not be longer than TLC's. TLC doesn't look for the shortest one. In 2,283 random cases a much longer search found no shorter run than the page's.
- **TLC is wrong in nine small cases**, and the page isn't copied from it there. `test/tlc-slips.mjs` lists them with a reason that needs no tool.
- **The states of each step** are the bars in the chart. In each of these specs they add up to the number of states, no step is empty, and there are as many steps as the deepest state needs.
- **The tests were tested.** The checker was broken on purpose in 40 ways, one at a time. All 40 were noticed.

## The lessons

- At least one plausible wrong answer to each exercise is tried, and each one fails. Five of them never end, so TLC wasn't asked about those.
- Two reviewers read the lessons, tried wrong answers and looked for false sentences. They reported 24 things, and all 24 are repaired and tested where a test is possible.
- The worst: eight exercises accepted a wrong answer (lessons 7, 14, 16, 18, 23, 25, 28 and 36). Seven refused a right one. Lessons 9, 13 and 16 had a false sentence. A spec passed though a constant had no value. Work could be lost with two tabs open or a full store.
- Five more faults in the checker came to light after the reviews. All are repaired and tested:
  - It looked past a function that has no value somewhere.
  - It said that a function which calls itself 1,500 times never ends. Now it says that this is too deep for it.
  - In a spec with no first state it called a promise broken where TLC finds nothing to check. The promise named a variable and never used it.
  - It stopped at a part without a value when every variable already had its next value and the part no longer mattered.
  - A failing run that never ends was sometimes one state longer than TLC's.

  The last three showed up in 5 of 19,800 random specs. So the random specs were made anew after the last repair, and only those are counted above.

## The page

`run.sh` of the skill `verify-tla-course` opened the finished `dist/index.html` in hidden windows, pressed the real buttons and typed. 131 steps passed and none failed. They cover the first screen, lessons, questions, exercises, map, practice, words, search, my place, settings, copies, the longer text, two tabs, a window of a phone's size and the command line. Three old addresses such as `#counter` opened the right text, and all 115 of the first version are known to the page.

The pictures were looked at too, in light and dark. Nothing was cut off in windows from 320 to 1920 points wide, or with very long names.

`test/page.mjs` passed 78 checks on saved work: damaged, full, old and shared by two tabs.

The numbers for size, time and memory are in [BUDGET.md](BUDGET.md), with how they were measured.

## Not proven

- Specs with more than a few thousand states, apart from a few in `course/specs`, and random runs longer than about 15 steps.
- Lesson 31's proofs. The tool that checks them, TLAPS, isn't on this Mac.
- A real phone, and Safari, Chrome and Firefox themselves. The hidden windows use Safari's engine.
- The colour setting "Like my computer", because that would change the Mac's own setting.
- A browser with no room left for saved work. That was tried only without a screen.
- The memory of the old Mac app with its server. The installed app wasn't started.
- The older texts under "The longer text". They are kept word for word, and the reviewers didn't read them in full.
- `cua-driver`. There is no Mac app to drive, so an agent uses the command line.

## Do it again

```sh
node tools/build.mjs
.claude/skills/verify-tla-course/run.sh PROOF
.claude/skills/prove-checker/prove.sh --tlc
```
