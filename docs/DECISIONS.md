# Decisions

**One page and no Mac app.** The page works offline from a file, keeps the reader's work in the browser and can save a copy of it. The old app only opened that page through a small web server. Without it there is no server, launcher or uninstaller, and four of the seven old faults can't happen.

**Plain JavaScript, and no libraries.** Nothing to update, nothing to load, and the page can be read as it is. The builder is one file that joins the modules, because a bundler would be larger than the course.

**A checker of our own.** The real one, TLC, needs Java. Ours reads the part of TLA+ that the course teaches and refuses the rest by name: SYMMETRY, VIEW, ACTION_CONSTRAINT, ALIAS, modules inside modules, INSTANCE inside LET, sets without an end, and PlusCal that has not been translated. It must never pass a spec that TLC fails, or fail one that TLC passes. [VERIFIED.md](VERIFIED.md) says how that was tested.

**Two files.** `index.html` is the whole course. `longer.js` is the older, longer text, and it is read only when somebody opens it. It is a script and not JSON because a page opened from a file may not fetch.

**Packed text.** The page's script and lessons are compressed, then written seven bits to a character, which is a tenth smaller than base64 and still a valid text file. The browser unpacks them itself. A better compressor would need its own unpacker in the page and saved less than that costs.

**No font inside.** Macs have STIX Two Text. Other devices show their own serif. The font would have been a tenth of the page.

**The first screen is ready-made.** The builder puts the first screenful into the page as plain HTML, so text shows before the script has run.

**A lesson is solved when its exercises are solved.** Nothing stores that separately, so it can't disagree with the exercises, and all tabs show the same.

**The old progress is read once and left alone.** Lessons read and notes come over from `tla-course-v1`. Old ticks don't count as solved, because the exercises are new.

**The builder checks first.** It writes both files into a new folder and swaps the folders only if every check passed.

**Fairness.** Lesson 25 is new. The fairness pilot of the first version was never judged, so only two of its habits are used, where they are clearer: a run that goes wrong comes before the rule that forbids it, and a question comes before its answer. The pilot itself is the longer text of lesson 25, with every word kept.

**Functions are worked out where TLC does it.** `[x \in S |-> …]` may have no value for some x. TLC notices that as soon as the function is written out, unless only one place of it is looked up. The checker follows the same rule, because otherwise it would pass specs that TLC refuses.

**The script doesn't wait for the first picture.** In a trial the wait showed the text at 22 ms instead of 36, which is as fast as an empty page. It helps only on the very first visit, because later the page opens where the reader stopped and needs the script for that. It also cost 3 MB of memory. It was left out.
