---
name: verify-tla-course
description: Proves that the TLA+ course works, with one command that runs again only what a change can have broken, and drives single screens in hidden windows, with pictures. Use it after any change to page/, course/, checker/ or tools/, or when somebody asks whether a screen, a button or a command of the course still works.
---

# Verify the TLA+ course

```sh
./check             # what has changed since it last passed
./check --fresh     # everything
```

It prints a line for each part, and what is wrong. It ends with 1 if something is.

| Part | What it proves | Reads |
| --- | --- | --- |
| `work` | the reader’s work is never lost, search, settings, every command of the command line | `page`, `checker`, `course`, `tools` |
| `course` | what the 36 lessons claim, and that each exercise takes right answers and refuses wrong ones | the same |
| `checker` | the checker says what TLC said | `checker`, the lessons, the specs |
| `app` | what only a real page can show | everything but the tests of the core |
| `long` | the twelve largest specs, apart because they take longest | `checker` and the specs |

The course is one web page and a command line. There is no server. The page is opened in hidden WebKit windows with empty data, so it never touches the screen, the pointer or the reader’s own work.

## One part or one feature

```sh
node test/run.mjs work --only search               # checks with this word in their name
test/app/run.sh map tabs                           # only these features
test/app/run.sh --pictures PROOF lesson            # with pictures in the folder PROOF
```

`features/README.md` says what each feature covers, and how a new one is written. Look at the pictures when the change is one of looks: a cut-off label fails no step unless somebody thought of it.

## Is a test worth anything?

```sh
node test/faults.mjs             # plants 100 mistakes, one after another, and says which test notices each
node test/faults.mjs work        # only those of one part
```

A mistake is planted in memory, or in a build of its own. No file of the course changes. When you repair something that no test noticed, add it to the list first and see it called `MISSED`.

## Good to know

- Whether the checker’s answers are right is a question of its own. The skill `prove-checker` answers it.
- `./check` uses `mission` to remember what passed. On a computer without it, everything runs each time.
- Without a Mac the part `app` is left out, and `./check` says so.
- Nothing keeps running. The builds are in `work/`, which git ignores.
