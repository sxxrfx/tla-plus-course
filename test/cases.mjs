// Small specs that once went wrong, or could. The page's checker must give the answer written here.
//   node test/cases.mjs         takes a moment, needs nothing else
//   node test/cases.mjs --tlc   asks the real TLC as well
import { check } from '../checker/run.js'
import { judge, tell } from './judge.mjs'

const free = 'CHECK_DEADLOCK FALSE\n', plain = 'INIT Init\nNEXT Next\n'
// name, verdict, kind, states, length of the failing run, settings, spec (without its first lines, or whole), what the message says
const CASES = [
  ['holds', 'holds', null, 3, 0, plain + 'INVARIANT Inv\n', `Init == x = 0\nNext == x' = (x + 1) % 3\nInv == x < 3`],
  ['breaks', 'breaks', 'invariant', 3, 3, plain + 'INVARIANT Inv\n', `Init == x = 0\nNext == x' = (x + 1) % 3\nInv == x < 2`],
  ['broken at the start', 'breaks', 'invariant', 1, 1, plain + 'INVARIANT Inv\n', `Init == x = 5\nNext == x' = x\nInv == x < 5`],
  ['stuck', 'breaks', 'stuck', 3, 3, plain, `Init == x = 0\nNext == x < 2 /\\ x' = x + 1`],
  ['nothing to check', 'empty', null, 0, 0, '', `---- MODULE G ----\nTwo == 2\n====\n`],
  ['only an ASSUME to check', 'holds', null, 0, 0, '', `---- MODULE G ----\nASSUME 1 # 2\n====\n`],
  ['settings that never say where to begin', 'unreadable', null, 0, 0, '', `Init == x = 0\nNext == x' = x`, /^\.cfg line 1: .*INIT and NEXT/],
  ['no first state', 'empty', null, 0, 0, plain, `Init == x = 0 /\\ x = 1\nNext == x' = x`],
  ['a promise broken before a senseless step', 'breaks', 'invariant', 2, 2, plain + 'INVARIANT Inv\n' + free, `Init == x = 0\nNext == \\E i \\in {x, x + 1} : x' = IF i = 0 THEN 5 ELSE CHOOSE q \\in {} : TRUE\nInv == x # 5`],
  ['a senseless step before a broken promise', 'senseless', null, 1, 1, plain + 'INVARIANT Inv\n' + free, `Init == x = 0\nNext == \\E i \\in {x, x + 1} : x' = IF i = 1 THEN 5 ELSE CHOOSE q \\in {} : TRUE\nInv == x # 5`],
  ['a promise broken before a senseless start', 'breaks', 'invariant', 1, 1, plain + 'INVARIANT Inv\n', `Init == x = 5 \\/ x = CHOOSE q \\in {} : TRUE\nNext == x' = x\nInv == x # 5`],
  ['a forgotten next value', 'senseless', null, 1, 1, plain, `Init == x = 0\nNext == x = 0`],
  ['text against a number', 'senseless', null, 1, 1, plain + 'INVARIANT Inv\n', `Init == x = 0\nNext == x' = x\nInv == x = "0"`],
  ['never arrives', 'breaks', 'run', 3, 1, 'SPECIFICATION Spec\nPROPERTY Live\n', `Init == x = 0\nNext == x' = (x + 1) % 3\nSpec == Init /\\ [][Next]_x\nLive == <>(x = 2)`],
  ['arrives with fairness', 'holds', null, 3, 0, 'SPECIFICATION Spec\nPROPERTY Live\n', `Init == x = 0\nNext == x' = (x + 1) % 3\nSpec == Init /\\ [][Next]_x /\\ WF_x(Next)\nLive == <>(x = 2)`],
  ['a step that is not allowed', 'breaks', 'step', 2, 3, 'SPECIFICATION Spec\nPROPERTY Up\n', `Init == x = 0\nNext == x' = (x + 1) % 2\nSpec == Init /\\ [][Next]_x\nUp == [][x' > x]_x`],
  ['a limit keeps the outside states out', 'holds', null, 4, 0, plain + 'CONSTRAINT Small\n', `Init == x = 0\nNext == x' = x + 1\nSmall == x < 4`],
  ['a promise broken just outside the limit', 'breaks', 'invariant', 4, 5, plain + 'CONSTRAINT Small\nINVARIANT Inv\n', `Init == x = 0\nNext == x' = x + 1\nSmall == x < 4\nInv == x < 4`],
  ['a list has no place called n', 'senseless', null, 1, 1, plain + 'INVARIANT Inv\n', `Init == x = <<1, 0>>\nNext == x' = x\nInv == [x EXCEPT !["n"] = 2] = x`],
  ['the names of a function with a senseless value', 'senseless', null, 1, 1, plain + 'INVARIANT Inv\n', `Init == x = 0\nNext == x' = x\nInv == DOMAIN [i \\in {1, 2} |-> 1 % x] = {1, 2}`],
  ['one place changed, the others never asked for', 'holds', null, 1, 0, plain + 'INVARIANT Inv\n', `Init == x = 0\nNext == x' = x\nInv == [[i \\in {1, 2} |-> 1 % (i - 1)] EXCEPT ![2] = 2][2] = 2`],
  ['a function with a senseless value, held against a set of functions with other names', 'senseless', null, 1, 1, plain + 'INVARIANT Inv\n', `Init == x = 0\nNext == x' = x\nInv == [i \\in {1, 2} |-> 1 % (i - 1)] \\notin [{1} -> {0}]`],
  ['a senseless promise in a state that is also stuck', 'senseless', null, 1, 1, 'SPECIFICATION Spec\nPROPERTY Live\n', `Init == x = 0\nNext == x > 0 /\\ x' = x\nSpec == Init /\\ [][Next]_x\nLive == <>((CHOOSE q \\in {} : TRUE) = x)`],
  ['a broken promise and a senseless promise in the same start', 'breaks', 'invariant', 1, 1, 'SPECIFICATION Spec\nPROPERTY Live\nINVARIANT Inv\n', `Init == x = 0\nNext == x' = x\nSpec == Init /\\ [][Next]_x\nLive == [](x = (CHOOSE q \\in {} : TRUE) => [](x = 0))\nInv == x # 0`],
  ['a senseless "again and again" waits until the steps are tested', 'breaks', 'step', 2, 2, 'SPECIFICATION Spec\nPROPERTY Again\nPROPERTY Down\n', `Init == x = 0\nNext == x' = 1\nSpec == Init /\\ [][Next]_x\nAgain == []<>((CHOOSE q \\in {} : TRUE) = x)\nDown == [][x' < x]_x`],
  ['fairness as a promise asks nothing at the start', 'breaks', 'step', 2, 2, 'SPECIFICATION Spec\nPROPERTY Fair\nPROPERTY Down\n', `Init == x = 0\nNext == x' = 1\nSpec == Init /\\ [][Next]_x\nFair == WF_x(x' = 1 /\\ (CHOOSE q \\in {} : TRUE) = x)\nDown == [][x' < x]_x`],
  ['nothing is a part of anything', 'holds', null, 1, 0, plain + 'INVARIANT Inv\n', `Init == x = 0\nNext == x' = x\nInv == {} \\subseteq <<x>>`],
  ['a promise that is a number', 'senseless', null, 0, 0, plain + 'INVARIANT Wrong\nINVARIANT Inv\n', `Init == x = 0\nNext == x' = x\nWrong == x = 1\nInv == 1 + 1`],
  ['symmetry is refused', 'unreadable', null, 0, 0, plain + 'SYMMETRY Perms\n', `Init == x = 0\nNext == x' = x\nPerms == {}`, /^\.cfg line 3: SYMMETRY/],
  ['a promise that is not written anywhere', 'unreadable', null, 0, 0, plain + 'INVARIANT Gone\n', `Init == x = 0\nNext == x' = x`, /^\.cfg line 3: .*Gone/],
  ['a promise about one step only', 'unreadable', null, 0, 0, plain + 'PROPERTY Up\n', `Init == x = 0\nNext == x' = x\nUp == x' = x`, /^G line 6: Up/],
  ['a set with no end is refused', 'unreadable', null, 0, 0, plain + 'INVARIANT Inv\n', `Init == x = 0\nNext == x' = x\nInv == \\A n : n = n`],
  ['a written number past the largest one', 'unreadable', null, 0, 0, plain + 'INVARIANT Inv\n', `Init == x = 0\nNext == x' = x\nInv == 9007199254740993 = 9007199254740992`, /line 6: .*2147483647/],
  ['a setting past the largest number', 'unreadable', null, 0, 0, plain + 'CONSTANT N = 2147483648\nINVARIANT Inv\n', `CONSTANT N\nInit == x = 0\nNext == x' = x\nInv == x < N`, /^\.cfg line 3: .*2147483647/],
  ['the largest number', 'holds', null, 1, 0, plain + 'INVARIANT Inv\n', `Init == x = 0\nNext == x' = x\nInv == 2147483647 > 2147483646`],
  ['a size past the largest number', 'senseless', null, 1, 1, plain + 'INVARIANT Inv\n', `Init == x = 0\nNext == x' = x\nInv == Cardinality(-2147483647..2147483647) > 0`],
  ['CHOOSE takes the text that was met first as a name', 'holds', null, 1, 0, plain + 'INVARIANT Inv\n', `zed == 1\nInit == x = 0\nNext == x' = x\nInv == (CHOOSE s \\in {"abc", "zed"} : TRUE) = "zed"`],
  ['a membership at the front of square brackets', 'unreadable', null, 0, 0, plain, `Init == x = 0\nNext == x' = x\nOdd(p) == [p \\in Nat EXCEPT !.n = 1]`],
  ['a PlusCal program without its translation', 'unreadable', null, 0, 0, 'SPECIFICATION Spec\n', `(* --algorithm Count {\n  variables n = 0;\n  { a: n := n + 1 }\n} *)`, /line 4.*PlusCal/],
  ['a PlusCal program with its translation', 'holds', null, 2, 0, plain, `(* --algorithm Count { { a: x := 1 } } *)\n\\* BEGIN TRANSLATION\nInit == x = 0\nNext == x' = 1\n\\* END TRANSLATION`],
  ['a function that calls itself too often for the page', 'unfinished', null, 0, 0, plain + 'INVARIANT Inv\n', `Init == x = 0\nNext == x' = x\nf[n \\in Nat] == IF n = 0 THEN 0 ELSE f[n - 1]\nInv == f[200000] = 0`, /too deep or too big/],
  ['a false promise that only names a variable, and no first state', 'empty', null, 0, 0, plain + 'INVARIANT Inv\n', `Init == x = 0 /\\ x = 1\nNext == x' = x\nInv == LET k == x IN 1 = 2`],
  ['a value that doubles at every step', 'unfinished', null, 0, 0, plain, `---- MODULE G ----\nEXTENDS Sequences\nVARIABLE x\nInit == x = <<1>>\nNext == x' = x \\o x\n====`],
  ['a part without a value, after every variable has one', 'holds', null, 1, 0, plain, `Init == x = 0 /\\ (TRUE \\/ 1 \\in 5)\nNext == x' = x /\\ (x = 0 \\/ 1 \\div 0 = 1)`],
  ['a part without a value, while a variable is still open', 'senseless', null, 1, 0, plain, `Init == (TRUE \\/ 1 \\in 5) /\\ x = 0\nNext == x' = x`],
  ['two broken promises about runs, and the second has the shorter run', 'breaks', 'run', 2, 1, 'SPECIFICATION Spec\nPROPERTY Rest\nPROPERTY Zero\n', `Init == x = 1\nNext == x' = 1 - x\nSpec == Init /\\ [][Next]_x\nRest == <>[][FALSE]_x\nZero == <>(x = 0)`],
  ['the shortest way into a loop is not the one found first', 'breaks', 'run', 80, 11, 'SPECIFICATION Spec\nPROPERTY Run\nCHECK_DEADLOCK FALSE\n', `---- MODULE G ----\nEXTENDS Integers, Sequences, FiniteSets\nVARIABLES x, y, z\nvars == <<x, y, z>>\nInit == x \\in 0..1 /\\ y = {} /\\ z = <<>>\nTurn == x' = (x + 1) % 5 /\\ UNCHANGED <<y, z>>\nTwo == y' = y \\cup {2} /\\ UNCHANGED <<x, z>>\nGrow == Len(z) < 3 /\\ z' = Append(z, 1) /\\ UNCHANGED <<x, y>>\nDrop == y # {} /\\ y' = y \\ {CHOOSE i \\in y : \\A j \\in y : i <= j} /\\ UNCHANGED <<x, z>>\nThree == y' = y \\cup {3} /\\ UNCHANGED <<x, z>>\nNext == Turn \\/ Two \\/ Grow \\/ Drop \\/ Three\nSpec == Init /\\ [][Next]_vars /\\ SF_vars(Turn) /\\ WF_vars(Drop)\nRun == Cardinality(y) = 1 ~> (Len(z) < 3 \\/ y = {})\n====`],
  ['a definition that calls itself without end', 'unfinished', null, 0, 0, plain + 'INVARIANT Inv\n', `RECURSIVE Down(_)\nDown(n) == Down(n)\nInit == x = 0\nNext == x' = x\nInv == Down(1) = 0`, /too deep or too big/],
]
const real = process.argv[2] === '--tlc' ? await import('./tlc.mjs') : null
real?.warm()
let bad = 0, same = 0
for (const [name, verdict, kind, states, long, settings, body, says] of CASES) {
  const files = { G: body.startsWith('----') ? body : `---- MODULE G ----\nEXTENDS Integers, FiniteSets\nVARIABLE x\n${body}\n====\n` }, r = check(files, 'G', settings)
  const got = [r.verdict, r.kind ?? null, r.states, r.trace.length], want = [verdict, kind, states, long]
  if (String(got) !== String(want)) { bad++; console.log(`WRONG  ${name}: expected ${want}, got ${got} ${r.message ?? ''}`) }
  if (says && !says.test(`${r.module ?? 'G'} line ${r.at?.[0]}: ${r.message}`)) { bad++; console.log(`WRONG  ${name}: it said, on line ${r.at?.[0]}, “${r.message}”`) }
  if (real) {
    const b = await real.tlc(files, 'G', settings), v = judge({ ...r, long: r.trace.length }, b)
    if (['DIFFERENT', 'order'].includes(v)) { bad++; console.log(v + tell({ id: name, ours: { ...r, long: r.trace.length, ms: 0 }, theirs: b })) } else same++
  }
}
console.log(`${CASES.length} cases, ${bad} wrong${real ? `, TLC agrees on ${same}` : ''}`)
process.exitCode = bad ? 1 : 0
