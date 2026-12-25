#!/bin/sh
# Drives the built course through every journey, in hidden windows with their own empty data.
#   run.sh OUT_FOLDER [JOURNEY…]     prints one line for each step, and fails if any step fails
#   run.sh --doctor                  says whether there is something worth driving, and changes nothing
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/../../.." && pwd); page=${TLA_COURSE_PAGE:-$root/dist/index.html}
if [ "$1" = --doctor ]; then
  bad=0; no() { echo "$1"; bad=1; }
  for f in index.html longer.js; do [ -s "$(dirname "$page")/$f" ] || no "$f is not built. Run node tools/build.mjs"; done
  new=$(find "$root/page" "$root/course" "$root/checker" "$root/tools/build.mjs" -type f -newer "$page" 2>/dev/null | head -1); [ -z "$new" ] || no "The build is older than ${new#$root/}. Run node tools/build.mjs"
  command -v swiftc > /dev/null || no 'swiftc is missing. It comes with Xcode’s command line tools.'
  command -v webshot > /dev/null || no 'webshot is missing, so the command line can’t take pictures.'
  [ $bad = 0 ] && echo ready; exit $bad
fi
out=${1:?run.sh OUT_FOLDER [JOURNEY…]}; shift
[ -f "$page" ] || { echo "There is no course at $page. Build it first: node tools/build.mjs"; exit 2; }
mkdir -p "$out" "$root/work"; out=$(cd "$out" && pwd); drive=$root/work/drive
[ "$drive" -nt "$here/drive.swift" ] || swiftc -O -parse-as-library -enable-bare-slash-regex "$here/drive.swift" -o "$drive" || exit 2
cp "$here/journeys/not-a-copy.json" "$here/journeys/old-app.json" "$out/"
[ $# -gt 0 ] || set -- $(cd "$here/journeys" && ls *.js *.sh | sed 's/\.[a-z]*$//')
one() {
  if [ "$1" = command-line ]; then "$here/journeys/command-line.sh" "$out" > "$out/$1.txt" 2>&1 || echo "$1" >> "$out/failed"; return; fi
  size=1280x800; [ "$1" = phone ] && size=390x844; "$drive" "$page" "$here/journeys/$1.js" "$out" $size > "$out/$1.txt" 2>&1 || echo "$1" >> "$out/failed"; }
rm -f "$out/failed"
# three at a time
for j; do one "$j" & n=$((${n:-0} + 1)); [ $((n % 3)) = 0 ] && wait; done; wait
for j; do echo "== $j"; grep -v '^sandbox_extension' "$out/$j.txt"; done
[ ! -f "$out/failed" ]
