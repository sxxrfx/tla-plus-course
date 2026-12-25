# The first screen

A new reader sees what the course is, a door they can break, and all 36 lessons. A reader who comes back sees where to go on.

## Sub-features

- `start-new` shows the door, `Start lesson 1` and the list of lessons.
- `start-door` lets the reader get the door into trouble and says so.
- `start-unknown` sends an unknown address to this screen.
- `start-again` offers `Carry on` after a lesson was opened.

## How to get to it (user POV)

- Open the page.
- Choose `Lessons` or the name of the course at the top.
- Follow an address that no longer exists.

## Driving it with drive

Preconditions: Empty data.

- **Run it.** `.claude/skills/verify-tla-course/run.sh PROOF start`. Every line starts with `ok`, and the command ends with 0.
- **Open.** The page opens. It shows the door, `Start lesson 1` and 36 lessons.
- **Break the door.** Press `Push the bolt out` and `Open the door`. The page says the door is in trouble.
- **Come back.** Go to an address that does not exist after a lesson was open. The first screen offers `Carry on`.
- **Proof.** start-1.png, start-2.png and start-3.png in the folder you gave.

## Gotchas

- The first screenful is ready-made HTML. The script puts the same screen over it, so test a press and not only a picture.
