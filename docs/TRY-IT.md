# Try it

```sh
open dist/index.html
```

That is the whole course, and it needs no internet. If `dist` isn't there, run `node tools/build.mjs` first. It needs Node 26 and less than a second.

A new reader starts with lesson 1. These four show what is new:

- **Lesson 13, The last ticket.** Press the steps under the drawing. The line of the spec that allowed each one lights up. Then press "Check every state", and the course shows the shortest run that sells one ticket twice.
- **Its first exercise.** Write a wrong answer on purpose. The checker draws the run that goes wrong.
- **Lesson 25, Fair turns.** This lesson is new. The trial lesson of the first version is under "The longer text" at its end.
- **Practice.** Write a spec of your own and check it. The answer says how many states there are or which state breaks the promise. Point at a bar to see how many new states each step found.

To bring your notes from the old Mac app, open Settings, choose "Choose a file" and pick `~/Library/Application Support/TLA+ Course/progress.json`. The notes are added to what the new page has, and the old file stays as it is.

From the command line, `node tools/tla-course.mjs help` lists the same commands. Its work is kept in `~/.tla-course-2`, apart from the browser's.

Your installed TLA+ Course app is the old version, and nothing here touches it.
