# The command line

An agent can do everything with the course that a reader can. Every answer is JSON, and work is kept in a file of its own.

## Sub-features

- `cli-read` is `state`, `lessons`, `lesson`, `specs`, `search`, `page` and `help`.
- `cli-do` is `answer`, `show`, `ask`, `mark`, `longer`, `look`, `check`, `new`, `write` and `remove`.
- `cli-copies` is `backup`, `look-at`, `restore`, `forget` and `undo`.
- `cli-picture` is `screenshot`.

## How to get to it (user POV)

- Run `node tools/tla-course.mjs COMMAND`.

## Driving it with journeys/command-line.sh

Preconditions: A built course for `page` and `screenshot`, and the `webshot` command for `screenshot`.

- **Run it.** `.claude/skills/verify-tla-course/run.sh PROOF command-line`. Every line starts with `ok`, and the command ends with 0.
- **All commands.** Run `journeys/command-line.sh OUT_FOLDER`. It runs every command and compares exit code and words.
- **Lost work.** Run `node test/page.mjs`. It runs twelve commands at once, stops commands halfway and damages the file.
- **Proof.** command-line.txt, command-line.png and command-line-copy.json in the folder you gave.

## Gotchas

- The page in the browser and the command line keep their work apart. Move it with `backup` and `Choose a file`.
- Without `--data` the work goes to `~/.tla-course-2/work.json`. A test must always give its own file.
