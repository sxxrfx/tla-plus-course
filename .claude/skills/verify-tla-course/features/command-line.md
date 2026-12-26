# The command line

An agent can do everything with the course that a reader can. Every answer is JSON, and work is kept in a file of its own.

## Sub-features

- `cli-read` is `state`, `lessons`, `lesson`, `specs`, `search`, `page` and `help`.
- `cli-do` is `answer`, `show`, `ask`, `mark`, `longer`, `look`, `check`, `new`, `write` and `remove`.
- `cli-copies` is `backup`, `look-at`, `restore`, `forget` and `undo`.
- `cli-picture` is `screenshot`.

## How to get to it (user POV)

- Run `node tools/tla-course.mjs COMMAND`.

## Driving it

Preconditions: Node 26. `screenshot` also needs a built course and the `webshot` command.

- **Run it.** `node test/run.mjs work`. The last line says how many checks ran and that 0 were wrong.
- **All commands.** They run inside the test program, on a disk that is only in memory. Exit code and words are compared.
- **Lost work.** The disk stops after each single write, twelve commands take turns, and the file is damaged. The marks are still there each time.
- **The real program.** One check starts `tools/tla-course.mjs` several times at once with a real file.

## Gotchas

- The page in the browser and the command line keep their work apart. Move it with `backup` and `Choose a file`.
- Without `--data` the work goes to `~/.tla-course-2/work.json`. A test must always give its own file.
