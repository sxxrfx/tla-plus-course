#!/bin/sh
# Every command of tools/tla-course.mjs, on work of its own. Prints one line for each step.
#   command-line.sh OUT_FOLDER
root=$(cd "$(dirname "$0")/../../../.." && pwd); out=${1:?command-line.sh OUT_FOLDER}; mkdir -p "$out"; out=$(cd "$out" && pwd)
dir=$(mktemp -d); trap 'rm -rf "$dir"' EXIT; export TLA_COURSE_DATA="$dir/work.json"; bad=0
c() { node "$root/tools/tla-course.mjs" "$@"; }
# step WHAT EXIT_CODE WORDS COMMAND…: the command must end with this code and print these words
step() { what=$1 code=$2 words=$3; shift 3; got=$(c "$@" 2>&1); is=$?
  if [ $is = "$code" ] && printf %s "$got" | grep -qF -- "$words"; then echo "ok    $what"; else bad=1; echo "FAIL  $what: ended with $is and said $(printf %s "$got" | tr '\n' ' ' | cut -c1-200)"; fi; }
step 'state'                     0 '"lessons": 36' state
step 'lessons'                   0 'Fair turns' lessons
step 'lesson'                    0 '"exercises"' lesson 25
ex=$(c lesson 25 | node -e 'let t="";process.stdin.on("data",d=>t+=d).on("end",()=>{const l=JSON.parse(t);console.log(l.exercises[0].id,l.questions[0].id)})')
step 'answer, a wrong one'       1 'never ends' answer 25 "${ex% *}" 'Fair == TRUE'
step 'answer, a right one'       0 '"ok": true' answer 25 "${ex% *}" 'Fair == \A p \in Kids : TRUE /\ SF_swing(GetOn(p)) /\ WF_swing(GetOff(p))'
step 'state keeps it'            0 "25/${ex% *}" state
step 'show'                      0 'SF_swing' show 25 "${ex% *}"
step 'ask'                       0 'right' ask 25 "${ex#* }" 0
step 'mark'                      0 '25.1' mark 25 1
step 'longer'                    0 'fairness' longer fairness
step 'look'                      0 'dark' look theme dark
step 'look, an unknown value'    1 'error' look theme pink
step 'search'                    0 'Fair turns' search fair
printf -- '---- MODULE Up ----\nEXTENDS Naturals\nVARIABLE n\nInit == n = 0\nNext == n < 3 /\\ n%s = n + 1\nSmall == n < 3\n====\n' "'" > "$dir/Up.tla"; printf 'INIT Init\nNEXT Next\nINVARIANT Small\n' > "$dir/Up.cfg"
step 'check'                     1 '"kind": "invariant"' check "$dir/Up.tla"
step 'new'                       0 '"id"' new Up "$dir/Up.tla" "$dir/Up.cfg"
id=$(c specs | node -e 'let t="";process.stdin.on("data",d=>t+=d).on("end",()=>console.log(JSON.parse(t).find(s=>s.name=="Up").id))')
step 'write'                     0 "$id" write "$id" "$dir/Up.tla"
step 'specs'                     0 'MODULE Up' specs
step 'backup'                    0 'saved' backup "$out/command-line-copy.json"
step 'remove'                    0 'removed' remove "$id"
step 'undo'                      0 'undone' undo
step 'and the spec is back'      0 '"name": "Up"' state
step 'forget'                    0 'undo' forget
step 'look-at'                   0 '"marks": 1' look-at "$out/command-line-copy.json"
step 'restore'                   0 '"marks": 1' restore "$out/command-line-copy.json"
step 'and the mark is back'      0 '25.1' state
step 'page'                      0 '"built": true' page
step 'screenshot'                0 'command-line.png' screenshot lesson/25 "$out/command-line.png"
[ -s "$out/command-line.png" ] || { bad=1; echo 'FAIL  the picture is empty'; }
step 'help'                      0 'state' help
step 'an unknown command'        2 'error' dance
step 'a command that lacks something' 2 'look NAME VALUE' look theme
exit $bad
