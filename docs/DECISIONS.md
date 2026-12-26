# Decisions

**One page and no Mac app.** The page works offline from a file, keeps the reader's work in the browser and can save a copy of it. The old app only opened that page through a small web server. Without it there is no server, launcher or uninstaller, and four of the seven old faults can't happen.

**Plain JavaScript, and no libraries.** Nothing to update, nothing to load, and the page can be read as it is. The builder is one file that joins the modules, because a bundler would be larger than the course.

**A checker of our own.** The real one, TLC, needs Java. Ours reads the part of TLA+ that the course teaches and refuses the rest by name: SYMMETRY, VIEW, ACTION_CONSTRAINT, ALIAS, modules inside modules, INSTANCE inside LET, sets without an end, and PlusCal that has not been translated. It must never pass a spec that TLC fails, or fail one that TLC passes. [VERIFIED.md](VERIFIED.md) says how that was tested.

**Two files.** `index.html` is the whole course. `longer.js` is the older, longer text, and it is read only when somebody opens it. It is a script and not JSON because a page opened from a file may not fetch.

**Packed text.** The page's script and lessons are compressed, then written seven bits to a character, which is a tenth smaller than base64 and still a valid text file. The browser unpacks them itself. A better compressor would need its own unpacker in the page and saved less than that costs.

**Large tiles outside the lessons, quiet pages inside.** The overview, my place, the end of a lesson and the checker's answers each say one thing in very large type on a colored tile. Violet is the course, lilac is how far the reader is, mint is a promise that holds and red is a broken one. The color never says it alone: the words say it too, and the bar where a run ends is marked. Reading pages have no colored background, because the text there is long.

**No motion between Check and the answer.** The number and the words are there at once. Only the bars grow afterwards, and with "reduce motion" they simply stand there.

**Drawings further down a lesson are made a moment later.** What the reader sees first is ready at once. The others follow one by one, from top to bottom, and all at once when the reader jumps to a later place. A lesson opens faster that way.

**No font inside. Macs have STIX Two Text. Other devices show their own serif. The font would have been a tenth of the page.

**The first screen is ready-made.** The builder puts the first screenful into the page as plain HTML, so text shows before the script has run.

**A lesson is solved when its exercises are solved.** Nothing stores that separately, so it can't disagree with the exercises, and all tabs show the same.

**Links to the old lessons still work.** The first version named a lesson in the address, like `#counter`. Such an address opens the same text under "The longer text", with a link to the new lesson above it.

**The old progress is read once and left alone.** Lessons read and notes come over from `tla-course-v1`. Old ticks don't count as solved, because the exercises are new.

**The builder only builds.** It takes a quarter of a second, so nobody works with an old page. `./check` proves the course. It is cut into parts, and a part runs again only when something it reads has changed.

**TLC is asked once.** Its answers are kept in `test/answers.txt` under a hash of the question. A spec that hasn't changed has its answer already, and one that has changed fails until TLC was asked again. The old tests started Java for the same questions each time.

**The page's clock stands still in the tests.** A step in a hidden window waits for what must happen, never for a time. That is quicker, and it doesn't fail on a busy computer.

**The 26 largest specs are a part of their own.** They take nearly nine tenths of the checker's time and need nothing but the checker, so a change in a lesson or a screen never waits for them. On GitHub they run after a merge.

**Fairness.** Lesson 25 is new. The fairness pilot of the first version was never judged, so only two of its habits are used, where they are clearer: a run that goes wrong comes before the rule that forbids it, and a question comes before its answer. The pilot itself is the longer text of lesson 25, with every word kept.

**Functions are worked out where TLC does it.** `[x \in S |-> …]` may have no value for some x. TLC notices that as soon as the function is written out, unless only one place of it is looked up. The checker follows the same rule, because otherwise it would pass specs that TLC refuses.

**The script doesn't wait for the first picture.** In a trial the wait showed the text at 22 ms instead of 36, which is as fast as an empty page. It helps only on the very first visit, because later the page opens where the reader stopped and needs the script for that. It also cost 3 MB of memory. It was left out.
