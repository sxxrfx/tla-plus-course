# Budget

The aim was a tenth of the first version, and never more than half. Opening a lesson just misses the half. This is what came out on 26 December 2026, on the Mac both were made on.

| What a reader notices | First version | A tenth | Now | Smaller or faster by |
| --- | --- | --- | --- | --- |
| Read when the course opens | 1,997 kB | 200 kB | 194 kB | 10.3 |
| Kept on disk | 3,152 KiB | 315 KiB | 580 KiB | 5.4 |
| Time until text shows | 78 ms (66 to 125) | 8 ms | 38 ms (32 to 80) | 2.1 |
| Time until a lesson shows | 110 ms (83 to 164) | 11 ms | 62 ms (49 to 86) | 1.8 |
| Memory of the page | 132.3 MB (96.4 to 135.4) | 13 MB | 51.6 MB (41.9 to 53.5) | 2.6 |
| Elements in the page | 22,046 | 2,205 | 425 | 52 |

The times and the memory are the middle of nine runs each, with the lowest and highest in brackets.

## Where ten times was missed

**Time.** An empty page already takes 24 ms (16 to 32) to show one word in the same browser. That is the floor. Without it the first version takes 54 ms and this one 14 ms. What is left is unpacking the script and drawing the first screen. A trial that waited with that until the text was there reached 22 ms, but only for a very first visit. [DECISIONS.md](DECISIONS.md) says why it was left out.

**Memory.** An empty page holds 42.7 MB (26.9 to 43.9). Without it the first version takes 89.6 MB and this one 8.9 MB.

**Disk.** 390 kB of the 585 kB is `longer.js`, the older text with its 61 problems. It was to be kept, so its size is a floor. Without it the course is 195 kB. The first version is measured as the installed Mac app. This one needs no app.

**Lines of code.** They grew, from 5,459 to 6,756. The first version sent specs to TLC. This one has its own checker (2,596 lines), and tests (1,465 lines), most of which hold it against TLC. The page, its look and its drawings are 1,924 lines. Both counts take every program, script, style and test in the repository, and the first one also its page template. Lessons and specs are not counted.

## What made it small

- The first version put everything into one page before showing anything: 22,046 elements. Now only the open screen exists.
- Drawings were 775 kB of finished pictures. Now each is a few lines that draw any state, so the same ones also show the reader's own failing runs.
- The fonts took 171 kB and the styles 201 kB. Now there is no font inside, and the styles are 32 kB before packing.
- The Mac app was a web server and a launcher around the page. The page opens without them.

What the 194 kB hold, packed: lessons 74, checker 43, page and drawings 54, styles 9, words 4. The other 13 kB are the first screen and what unpacks the rest. The parts were packed one by one to measure them, so they add up to 3 kB more than the file.

## How it was measured

```sh
swiftc -O -parse-as-library tools/measure.swift -o work/measure
work/measure 9 1280x800 EMPTY.html OLD.html dist/index.html 'OLD.html#counter' 'dist/index.html#lesson/13'
```

It opens each page in a hidden window of WebKit, the engine of Safari, with empty data. The pages take turns, so a busy moment falls on all of them. The first round is thrown away. Text means the first moment at which the browser reports that it has drawn some. Memory is that of the page's own process three seconds later. The number of elements shows that each page had really opened.

The Mac was busy with other work: its load was 13 to 15 for 10 cores. So compare the two columns and don't take one time by itself as the speed of this Mac.

The table is the round with the finished build. An earlier round, with a build that differed only in the checker and two of its messages, gave these:

| | Empty page | First version | This one | Times less |
| --- | --- | --- | --- | --- |
| Time until text shows | 19 ms | 90 ms | 41 ms | 2.2 |
| Time until a lesson shows | not measured | 103 ms | 52 ms | 2.0 |
| Memory of the page | 18.9 MB | 69.7 MB | 28.1 MB | 2.5 |

The memory of every page, also the empty one, was about half as large in that round. The reason was not found. It changes in steps of 8 and 16 MB, and one picture of the window is 16 MB, so macOS may keep more or fewer of those. Because of that, only pages from the same round are compared here.

Not measured: the memory of the old Mac app with its server, because the installed app was not to be started, and any phone or other browser.
