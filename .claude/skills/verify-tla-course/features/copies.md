# Copies and lost work

The reader can save a copy, bring it back and start again, and can undo each of these. Damaged work is put aside and never thrown away.

## Sub-features

- `copy-save` writes a file.
- `copy-look` says what is in a copy before anything changes.
- `copy-back` brings it back, with `Undo`.
- `copy-wrong` refuses another file.
- `copy-again` starts again and keeps the specs, with `Undo`.
- `copy-damaged` offers the damaged text as a file.
- `copy-old` takes over lessons read and notes from the first version.
- `copy-old-app` adds them from the file that the old Mac app kept.

## How to get to it (user POV)

- Choose `Settings`, then `Your work`.
- Choose a button in the bar that appears when work is damaged.
- Run `tools/tla-course.mjs backup`, `look-at`, `restore`, `forget` or `undo`.

## Driving it with drive

Preconditions: Empty data, and `not-a-copy.json` and `old-app.json` in the folder for proof. `run.sh` puts them there.

- **Run it.** `.claude/skills/verify-tla-course/run.sh PROOF copies`. Every line starts with `ok`, and the command ends with 0.
- **Save.** Press `Save a copy`. A file with today’s date is in the folder.
- **Bring back.** Press `Choose a file`. The page says what is in the copy, and only `Bring it back` changes anything.
- **Old app.** Choose `old-app.json`. The page says how many lessons and notes it holds, and `Add them` puts the notes in `My place`.
- **Damage.** Write half a file into the storage and open the course again. It says so, keeps the text and offers it as a file.
- **Proof.** copies-1.png to copies-5.png, the copy and tla-course-damaged.txt in the folder you gave.

## Gotchas

- Damage is made by writing into `localStorage`, because a reader has no button for it.
- Full storage and storage that is switched off can’t be made in this window. `node test/page.mjs` covers both without a screen.
