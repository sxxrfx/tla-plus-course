# Two tabs

The course may be open in two tabs. What one tab stores, the other shows, and nothing is lost.

## Sub-features

- `tabs-seen` shows an answer from the other tab.
- `tabs-both` keeps marks made in both.

## How to get to it (user POV)

- Open the page in a second tab.

## Driving it with drive

Preconditions: Empty data that both tabs share.

- **Run it.** `.claude/skills/verify-tla-course/run.sh PROOF tabs`. Every line starts with `ok`, and the command ends with 0.
- **Seen.** Solve lesson 25 in the second tab. The first tab shows it without a press.
- **Both.** Mark a paragraph in one tab and another in the other. Both tabs have all of them.
- **Proof.** tabs-1.png in the folder you gave.

## Gotchas

- Both windows are hidden, so their own timers are slow. The driver waits with its own clock.
