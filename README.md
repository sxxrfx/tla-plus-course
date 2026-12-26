# TLA+ Course

A course in [TLA+](https://lamport.azurewebsites.net/tla/tla.html), Leslie Lamport's language for describing how a machine or a program may move. It starts from school maths. In 36 lessons the reader moves a drawing step by step, sees the line of the spec that allowed the step, and writes a part of each spec. A small checker inside the page tries every state and draws the run that went wrong.

**Take the course at [sxxrfx.github.io/tla-plus-course](https://sxxrfx.github.io/tla-plus-course/).** Your work stays in your browser. Links to lessons of the first version still work.

It is one page. After a build, open `dist/index.html` in a browser and it works without the internet. [docs/TRY-IT.md](docs/TRY-IT.md) has the rest.

## Build

You need Node 26. The builder runs the tests first and writes nothing if one fails.

```sh
node tools/build.mjs
```

With Java and [tla2tools 1.7.4](https://github.com/tlaplus/tlaplus/releases/tag/v1.7.4), the page's checker can be compared with the real one, TLC:

```sh
export TLA_JAR=~/tla2tools.jar
node test/lessons.mjs            # every spec and answer in the lessons
node test/corpus.mjs             # every spec of the first version
node test/random.mjs 1 1000      # a thousand random specs
node test/broken.mjs             # breaks the checker on purpose and sees whether the tests notice
```

## The command line

```sh
node tools/tla-course.mjs help
node tools/tla-course.mjs check MySpec.tla
```

It has the same commands as the page and answers in JSON. Its work is kept in `~/.tla-course-2`, apart from the browser's.

## Where things are

| Folder | What is in it |
|---|---|
| `course` | the lessons, the words and the older texts and specs |
| `checker` | reads a spec and tries every state |
| `page` | the screens and drawings |
| `tools` | the builder, the command line and the measuring tool |
| `test` | the tests |
| `docs` | [how to write a lesson](docs/WRITING.md), [decisions](docs/DECISIONS.md), [sizes](docs/BUDGET.md) and [what was verified](docs/VERIFIED.md) |

The code of the first version is in git history, up to commit `5db1dac`.

[MIT](LICENSE). TLA+ and its tools are the work of Leslie Lamport and others. The course follows his [video lectures](https://lamport.azurewebsites.net/video/videos.html) and links to them.
