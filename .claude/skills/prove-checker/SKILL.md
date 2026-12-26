---
name: prove-checker
description: Holds the course's own TLA+ checker (checker/*.js) against TLC, the original one, and shows whether it ever says a spec holds when it breaks, or breaks when it holds. Use it after any change to checker/, to the specs or answers in course/, or to page/judge.js, and when somebody doubts a verdict the page gave.
---

# Prove the checker

**The promise.** The page never says a spec holds when it breaks, and never says it breaks when it holds. What it can't read it names, and it gives no verdict.

**The harm.** A reader is learning what a spec means from the page's answers. One wrong answer teaches something false, and nobody is there to notice.

## Run it

```sh
node test/run.mjs checker long          # against the kept answers of TLC. Only Node
node test/ask.mjs                       # asks TLC about specs that are new or changed, and keeps its answers
node test/ask.mjs random 734000 300     # new random specs, which TLC and the page both answer now
node test/ask.mjs values 5000 50        # new random values, 40 to a spec
```

`./check` runs the first when something under `checker/`, a spec or a kept answer has changed. Run new random specs before a release, or when a change adds something the checker can read. Below 1,000,000 the random specs are small, from there on they are machines that run deeper, and from 2,000,000 on they have functions without a value in some place.

`ask.mjs` needs Java and `tla2tools.jar` 1.7.4 (<https://github.com/tlaplus/tlaplus/releases/tag/v1.7.4>, SHA-256 `936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88`). It looks in `~/.cache/tla/tla2tools-1.7.4.jar`, or where `TLA_JAR` points.

## How it works

No verifier runs on this JavaScript, so the real code is tested against a second checker written by other people. For each spec three things must be the same: the verdict, the number of states, and the length of the shortest failing run. A run that never ends may be shorter here than TLC's, because TLC doesn't look for the shortest one. `test/judge.mjs` decides that.

TLC's answers are kept in `test/answers.txt`, each under a hash of its question. A spec that hasn't changed is never asked about again. One that has changed has no answer, and that fails until TLC was asked.

| What is asked | Written in | How many |
| --- | --- | --- |
| rare parts of the language, and mistakes in the writing | `test/make/corners.mjs` | 1,154 |
| random specs | `test/make/small.mjs`, `deep.mjs`, `gaps.mjs` | 2,700 kept |
| every spec, answer and wrong answer in the 36 lessons | `course/lessons` | 579 |
| every spec of the first version, some also without `SYMMETRY` | `course/specs` | 453 |
| faults found once | `test/make/cases.mjs` | 49 |
| random values, and every pair of signs without brackets | `test/checker.mjs` | 4,000 and 9,245 |
| programs in PlusCal, against the real translator | `course/lessons` | all |

Four things are proven without TLC. Each failing run is one the spec allows, step by step, and goes wrong at its end and not before. The numbers in the chart add up. Promises about a run in which nothing changes have a value that needs no tool, and TLC itself is wrong about nine of them. A spec with 313,600 states gives a number that can be worked out by hand.

## What a pass doesn't say

- It covers the specs that were run, not every spec. A new sort of mistake could hide in a part none of them uses.
- Specs are small: up to a few thousand states, and random runs up to about 15 steps.
- `declined` means the page named something it can't read, or stopped because a spec was too big or too deep for it (a function that calls itself more than about 1,100 times). That keeps the promise. Each case is kept by name, so a new one fails.
- Proofs (`THEOREM … PROOF`) are stepped over. Nothing here checks them.

## When it fails

1. `not what TLC says` prints both answers. Cut the spec down by hand until nothing more can go. Any two lines of it can be tried with `node tools/tla-course.mjs check SPEC.tla SETTINGS.cfg`.
2. Work out the true answer from the meaning of TLA+, without either tool. A spec this small can be followed on paper.
3. If the page is wrong, fix `checker/`. Put the small spec into `test/make/cases.mjs` with its answer, and into `test/make/corners.mjs` if a whole kind of spec was missing. See it fail first.
4. If TLC is wrong, add it to `SLIPS` in `test/checker.mjs` with the reason. If the test itself read TLC's output wrongly, fix `test/make/tlc.mjs`. Never loosen `test/judge.mjs` to make a line go away.
5. A mistake that no test noticed belongs in `test/faults.mjs`, so that it is always tried.

`TLC was never asked about this` means that a spec or the way it is made has changed. Run `node test/ask.mjs`. Never write an answer by hand.
