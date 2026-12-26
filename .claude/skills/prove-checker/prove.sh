#!/bin/sh
# Holds the page's checker against TLC, the original checker for TLA+. Ends with 1 when they disagree.
#   prove.sh                    against the kept answers of TLC, then with the deliberate mistakes in test/faults.mjs. Half a minute, no Java
#   prove.sh --tlc [SEED]       asks TLC itself, on every spec of the course and 900 new random ones. Some minutes
cd "$(dirname "$0")/../../.." || exit 2
bad=0; run() { echo "== $*"; "$@" || bad=1; }
if [ "$1" = --tlc ]; then
  jar=${TLA_JAR:-$HOME/.cache/tla/tla2tools-1.7.4.jar}
  [ -f "$jar" ] || { echo "TLC is not at $jar. Set TLA_JAR to tla2tools.jar, version 1.7.4."; exit 2; }
  command -v java > /dev/null || { echo 'Java is missing.'; exit 2; }
  seed=${2:-$(($(date +%s) % 800000 + 100000))}; echo "seeds $seed, $((seed + 1000000)) and $((seed + 2000000))"
  run node test/cases.mjs --tlc
  run node test/corners.mjs
  run node test/random.mjs "$seed" 300
  run node test/random.mjs $((seed + 1000000)) 300
  run node test/random.mjs $((seed + 2000000)) 300
  run node test/lessons.mjs
  run node test/corpus.mjs
else
  run node test/cases.mjs
  run node test/known.mjs
  run node test/lessons.mjs --quick
  run node test/broken.mjs
fi
[ $bad = 0 ] && echo 'The checker and TLC agree.' || echo 'NOT PROVEN. See the lines above.'
exit $bad
