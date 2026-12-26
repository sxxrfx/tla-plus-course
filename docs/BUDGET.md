# Budget

The aim was a tenth of the first version, and never more than half. The time until text shows just misses the half, on the first screen and in a lesson. This is what came out on 26 December 2026, on the Mac both were made on.

| What a reader notices | First version | A tenth | Now | Smaller or faster by |
| --- | --- | --- | --- | --- |
| Read when the course opens | 1,997 kB | 200 kB | 198 kB | 10.1 |
| Kept on disk | 3,152 KiB | 315 KiB | 584 KiB | 5.4 |
| Time until text shows | 67 ms (54 to 111) | 7 ms | 38 ms (33 to 61) | 1.8 |
| Time until a lesson shows | 85 ms (59 to 139) | 9 ms | 46 ms (42 to 52) | 1.8 |
| Memory of the page | 133.2 MB (111.5 to 134.3) | 13 MB | 52.2 MB (52.0 to 53.6) | 2.6 |
| Memory in a lesson | 136.3 MB (114.4 to 138.4) | 14 MB | 68.8 MB (52.7 to 69.6) | 2.0 |
| Elements in the page | 22,046 | 2,205 | 425 | 52 |

The times and the memory are the middle of nine runs each, with the lowest and highest in brackets.

## Where ten times was missed

**Time.** An empty page already takes 18 ms (14 to 27) to show one word in the same browser. That is the floor. Without it the first version takes 49 ms and this one 20 ms. In a lesson it is 67 ms and 28 ms. What is left is unpacking the script and drawing the first screen. A trial in an earlier round waited with that until the text was there. It reached 22 ms, where an empty page took 24, but only for a very first visit. [DECISIONS.md](DECISIONS.md) says why it was left out.

**Memory.** An empty page holds 42.7 MB (28.4 to 42.8). Without it the first version takes 90.5 MB and this one 9.5 MB. In a lesson WebKit draws parts of the page ahead that are still off the screen. It does that sooner now, because the lesson is ready sooner. After seven seconds the memory was the same as before that change.

**Disk.** 390 kB of the 589 kB is `longer.js`, the older text with its 61 problems. It was to be kept, so its size is a floor. Without it the course is 199 kB. The first version is measured as the installed Mac app. This one needs no app.

**Lines of code.** They grew, from 5,459 to 6,905. The first version sent specs to TLC. This one has its own checker (2,598 lines), and tests (1,467 lines), most of which hold it against TLC. The page, its look and its drawings are 2,026 lines. Both counts take every program, script, style and test in the repository, and the first one also its page template. Lessons and specs are not counted.

## What made it small

- The first version put everything into one page before showing anything: 22,046 elements. Now only the open screen exists.
- Drawings were 775 kB of finished pictures. Now each is a few lines that draw any state, so the same ones also show the reader's own failing runs.
- The fonts took 171 kB and the styles 201 kB. Now there is no font inside, and the styles are 36 kB before packing.
- The Mac app was a web server and a launcher around the page. The page opens without them.

What the 198 kB hold, packed: lessons 74, checker 44, page and drawings 57, styles 10, words 4. The rest is the first screen and what unpacks the other parts. The large tiles, the charts and the new colors cost 4 kB.

## How it was measured

```sh
swiftc -O -parse-as-library tools/measure.swift -o work/measure
work/measure 9 1280x800 EMPTY.html OLD.html dist/index.html 'OLD.html#counter' 'dist/index.html#lesson/13'
```

It opens each page in a hidden window of WebKit, the engine of Safari, with empty data. The pages take turns, so a busy moment falls on all of them. The first round is thrown away. Text means the first moment at which the browser reports that it has drawn some. Memory is that of the page's own process three seconds later. The number of elements shows that each page had really opened.

The Mac was shared with other work, so compare the two columns and don't take one time by itself as the speed of this Mac.

The table is one round with the new look. After it, two small things were added: the words "stuck here" in a chart, and the way from an old address to its text. They made the file 0.1 kB larger, and the times weren't measured again.

Two earlier rounds, before the new look, gave these:

| | Empty page | First version | This one | Times less |
| --- | --- | --- | --- | --- |
| Time until text shows | 24 ms | 78 ms | 38 ms | 2.1 |
| Time until a lesson shows | not measured | 110 ms | 62 ms | 1.8 |
| Memory of the page | 42.7 MB | 132.3 MB | 51.6 MB | 2.6 |
| Time until text shows | 19 ms | 90 ms | 41 ms | 2.2 |
| Time until a lesson shows | not measured | 103 ms | 52 ms | 2.0 |
| Memory of the page | 18.9 MB | 69.7 MB | 28.1 MB | 2.5 |

The new look didn't make lessons slower. In a round with both builds of this version, on a busy Mac, a lesson showed after 65 ms before the new look and after 58 ms with it.

The memory of every page, also the empty one, was about half as large in the last of these rounds. The reason was not found. It changes in steps of 8 and 16 MB, and one picture of the window is 16 MB, so macOS may keep more or fewer of those. Because of that, only pages from the same round are compared here.

Not measured: the memory of the old Mac app with its server, because the installed app was not to be started, and any phone or other browser.
