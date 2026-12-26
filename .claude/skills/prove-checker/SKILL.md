---
name: prove-checker
description: Holds the course's own TLA+ checker (checker/*.js) against TLC, the original one, and shows whether it ever says a spec holds when it breaks, or breaks when it holds. Use it after any change to checker/, to the specs or answers in course/, or to page/judge.js, and when somebody doubts a verdict the page gave.
---

# Prove the checker

**The promise.** The page never says a spec holds when it breaks, and never says it breaks when it holds. What it can't read it names, and it gives no verdict.

**The harm.** A reader is learning what a spec means from the page's answers. One wrong answer teaches something false, and nobody is there to notice.

## Run it

```sh
.claude/skills/prove-checker/prove.sh               # under a minute, only Node
.claude/skills/prove-checker/prove.sh --tlc         # some minutes, asks TLC itself about new random specs
.claude/skills/prove-checker/prove.sh --tlc 412345  # the same random specs again
```

Both end with 0 and “The checker and TLC agree.”, or with 1 and the specs they disagree on. Run the first after every change under `checker/`. Run the second before a release, or when a change adds something the checker can read.

The second needs Java and `tla2tools.jar` 1.7.4 (<https://github.com/tlaplus/tlaplus/releases/tag/v1.7.4>, SHA-256 `936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88`). It looks in `~/.cache/tla/tla2tools-1.7.4.jar`, or where `TLA_JAR` points.

## How it works

No verifier runs on this JavaScript, so the real code is tested against a second checker written by other people. For each spec three things must be the same: the verdict, the number of states, and the length of the shortest failing run. A run that never ends may be shorter here than TLC's, because TLC doesn't look for the shortest one. `test/judge.mjs` decides that, and says what each word in the output means.

| What | Which specs | How many |
| --- | --- | --- |
| `test/corners.mjs` | written by hand, for the rare parts of the language and for mistakes in the writing | 1,154 |
| `test/random.mjs` | small random ones: values, steps, promises (`grow.mjs`), from seed 1,000,000 on machines that run deeper (`deep.mjs`), and from 2,000,000 on functions that have no value in some place (`gaps.mjs`) | as many as you ask for |
| `test/lessons.mjs` | every spec, answer and wrong answer in the 36 lessons | all |
| `test/corpus.mjs` | every spec in `course/specs` | 402 |
| `test/values.mjs`, `test/grouping.mjs` | random values, and every pair of signs without brackets | 40 values a module, 9,245 pairs |
| `test/cases.mjs` | faults found once, each with the answer it must give | 48 |
| `test/known.mjs` | TLC's kept answers to corners and random specs, so no Java is needed | about 3,800 |
| `test/broken.mjs` | the checker with one deliberate mistake at a time (`test/faults.mjs`). Each must be noticed | 40 |

## What a pass doesn't say

- It covers the specs that were run, not every spec. A new sort of mistake could hide in a part none of them uses.
- Specs are small: up to a few thousand states, and random runs up to about 15 steps.
- TLC is the measure. Where TLC is wrong, `test/tlc-slips.mjs` lists the case with a reason that needs no tool.
- `declined` means the page named something it can't read, or stopped because a spec was too big or too deep for it (a function that calls itself more than about 1,100 times). That keeps the promise, and it is counted so it can't grow unseen.
- Proofs (`THEOREM … PROOF`) are stepped over. Nothing here checks them.

## Which code it covers

| Files | What | Checked by |
| --- | --- | --- |
| `read.js` | text to tree, and the settings | grouping, corners, cases |
| `mean.js` | what each part of the language means | corners, random, values |
| `value.js`, `order.js` | sets, functions, rows, and the order CHOOSE looks in | values, random, cases |
| `run.js` | `prepare`, `explore`, `check`: all states, invariants, steps, being stuck | random, deep, corpus, lessons |
| `live.js` | `liveness`, `Watch`: promises about whole runs, and fairness | random, deep, tlc-slips |
| `graph.js` | `answer`, `graph`, `worth`: the same answers as data for the page | lessons |

**Last confirmed at commit:** `f805684`

Look at what has changed since with `git diff f805684 -- checker/ page/judge.js`. Move the commit forward only after `prove.sh --tlc` has passed and this table still says what the files do.

## When it fails

1. `DIFFERENT` prints the spec and both answers. Cut the spec down by hand until nothing more can go. Any two lines of it can be tried with `node tools/tla-course.mjs check SPEC.tla SETTINGS.cfg`.
2. Work out the true answer from the meaning of TLA+, without either tool. A spec this small can be followed on paper.
3. If the page is wrong, fix `checker/`. Put the small spec into `test/cases.mjs` with its answer, and into `test/corners.mjs` if a whole kind of spec was missing. See it fail first.
4. If TLC is wrong, add it to `test/tlc-slips.mjs` with the reason. If the test itself read TLC's output wrongly, fix `test/tlc.mjs`. Never loosen `test/judge.mjs` to make a line go away.
5. A mistake that no test noticed belongs in `test/faults.mjs`, so that it is always tried.

`fails before anything is broken` from `broken.mjs` means the plain checker is wrong. `NOT TRIED` means the line a fault breaks has changed: write the fault again for the new line.

## When a change is meant

- The checker learns to read something new: add specs that use it to `corners.mjs`, run that file, then `node test/known.mjs --save corners`.
- The random specs change: `node test/known.mjs --save 1 1000`, `--save 1100000 1000` and `--save 2300000 700` ask TLC again. This takes some minutes.
- Kept answers come from TLC. Never write one by hand.
