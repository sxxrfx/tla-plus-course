---
name: verify-tla-course
description: Drives the TLA+ course the way a reader does, in hidden windows, and proves each feature with pictures, files and a line of text. Use it after any change to page/, course/, checker/ or tools/, or when somebody asks whether a screen, a button or a command of the course still works.
---

# Verify the TLA+ course

The course is one web page, `dist/index.html`, with `longer.js` beside it, and a command line, `tools/tla-course.mjs`. There is no server and no Mac app. The driver opens the page in hidden WebKit windows with empty data, so it never touches the screen, the pointer or the reader’s own work. macOS and Xcode’s command line tools are needed.

## Launch

```sh
node tools/build.mjs                                      # checks everything, then writes dist/
.claude/skills/verify-tla-course/run.sh --doctor          # ready when it prints “ready”
```

Nothing keeps running. Each journey opens its windows, and closes them at the end.

## Doctor

`run.sh --doctor` only reads. It says whether the page is built, whether it is older than its source, and whether the compiler and `webshot` are there. Run it first when anything looks wrong.

## Drive

```sh
.claude/skills/verify-tla-course/run.sh PROOF             # every feature, about a minute
.claude/skills/verify-tla-course/run.sh PROOF map tabs    # only these
```

`PROOF` is a folder for what the run leaves behind. The names are the files in `features/`, and `features/README.md` says what each one covers. The command prints a line for each step and ends with 1 if one fails.

To look at something new, write a journey. The words it can use are at the top of `drive.swift`: `press`, `type`, `key`, `see`, `gone`, `text`, `ok`, `go`, `shot`, `give` and `files`.

```js
// The file starts with a line like this one.

//// a step says what happens
await go('lesson/13'); await press('Ada looks', '.bench .acts'); await see('state 2', '.bench .run'); await shot('mine')
```

## Evidence

- `NAME.txt` has the lines of a journey, `NAME-1.png` and so on are its pictures, and saved copies lie beside them.
- A step counts only if it pressed what a reader presses and then saw the result. Setting a value from inside is no proof.
- For stored work, close and open the page with `[reload]` and look again.
- Look at the pictures. A cut-off label fails no step.
- Whether the checker’s answers are right is a different question. The skill `prove-checker` answers it.

## Cleanup

There is nothing to stop. `rm -rf work/drive` removes the compiled driver. The proof folder stays until you delete it.

## Helpers

- `run.sh PROOF [NAME…]` drives, three journeys at a time.
- `run.sh --doctor` looks and changes nothing.
- `drive.swift` is the driver. `run.sh` compiles it into `work/drive` when it has changed.
- `journeys/command-line.sh PROOF` runs every command of the command line.
