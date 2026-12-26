# Exercises

The reader writes a part of a spec. The page checks it together with the rest and shows a run when it is wrong.

## Sub-features

- `ex-wrong` refuses a wrong answer and shows the run.
- `ex-hint` gives hints one by one.
- `ex-unreadable` names the line it can’t read.
- `ex-ours` shows our answer, and that doesn’t count as solved.
- `ex-own` accepts any answer that does the job.
- `ex-signs` writes maths signs with buttons.
- `ex-pictures` is a choice between drawings.

## How to get to it (user POV)

- Read a lesson to `Your turn`.
- Choose the exercise in the list beside the lesson.
- Run `tools/tla-course.mjs answer N EXERCISE TEXT`.

## Driving it with drive

Preconditions: Empty data.

- **Run it.** `.claude/skills/verify-tla-course/run.sh PROOF exercises`. Every line starts with `ok`, and the command ends with 0.
- **Wrong.** Write weak fairness in lesson 25 and press `Check`. It is refused with a run that never ends.
- **Ours.** Press `Show the answer` and `Check`. The lesson stays unsolved.
- **Own.** Write another right answer. The page says what the reader can do now and which lessons open up.
- **Keep it.** Close and open the course. The lesson is still solved.
- **Proof.** exercises-1.png to exercises-5.png in the folder you gave.

## Gotchas

- An answer is judged by what it does in all states, so an answer that looks different can be right.
- `node test/lessons.mjs --quick` checks every wrong answer of every exercise. This journey only shows that the page passes them on.
