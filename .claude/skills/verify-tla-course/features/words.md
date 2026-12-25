# Words and signs

Every special word and every sign has one place that explains it, with an example and the lesson where it comes first.

## Sub-features

- `words-one` shows one word.
- `words-find` narrows the list.
- `words-signs` says how to type a sign.
- `words-pop` opens a small window from a spec.

## How to get to it (user POV)

- Choose `Words` at the top.
- Choose an underlined word or a sign in a lesson, then the link in the small window.

## Driving it with drive

Preconditions: Empty data.

- **Run it.** `.claude/skills/verify-tla-course/run.sh PROOF words`. Every line starts with `ok`, and the command ends with 0.
- **Word.** Open `fairness`. Meaning, example and first lesson are there.
- **Find.** Type `dead`, then `zzz`. The first finds deadlock, the second says that no word fits.
- **Sign.** Choose `Signs`. It says what to type.
- **Proof.** words-1.png and words-2.png in the folder you gave.

## Gotchas

- Signs in a spec are pressed at the sign itself and not at the line around it.
