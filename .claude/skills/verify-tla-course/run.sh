#!/bin/sh
# Drives the built course through every journey, in hidden windows with their own empty data.
#   run.sh OUT_FOLDER [JOURNEY…]     prints one line for each step, and fails if any step fails
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/../../.." && pwd); page=${TLA_COURSE_PAGE:-$root/dist/index.html}
out=${1:?run.sh OUT_FOLDER [JOURNEY…]}; shift
[ -f "$page" ] || { echo "There is no course at $page. Build it first: node tools/build.mjs"; exit 2; }
mkdir -p "$out" "$root/work"; out=$(cd "$out" && pwd); drive=$root/work/drive
[ "$drive" -nt "$here/drive.swift" ] || swiftc -O -parse-as-library -enable-bare-slash-regex "$here/drive.swift" -o "$drive" || exit 2
cp "$here/journeys/not-a-copy.json" "$out/"
[ $# -gt 0 ] || set -- $(cd "$here/journeys" && ls *.js | sed 's/\.js$//')
one() { size=1280x800; [ "$1" = phone ] && size=390x844; "$drive" "$page" "$here/journeys/$1.js" "$out" $size > "$out/$1.txt" 2>&1 || echo "$1" >> "$out/failed"; }
rm -f "$out/failed"
# three at a time
for j; do one "$j" & n=$((${n:-0} + 1)); [ $((n % 3)) = 0 ] && wait; done; wait
for j; do echo "== $j"; grep -v '^sandbox_extension' "$out/$j.txt"; done
[ ! -f "$out/failed" ]
