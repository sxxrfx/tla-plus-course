// Holds one answer of the page's checker against TLC's answer to the same question.
//   same       both say the same, with the same number of states and equally long failing runs
//              (a run that never ends may be shorter than TLC's, which isn't always the shortest;
//              TLC says that a spec with no first state holds, and the page says there is nothing to check)
//   declined   the page said it can't read the spec, or stopped before the end
//   lost       TLC stopped before the end or can't read the promise, so there is nothing to compare
//   cut        both say the same, but TLC couldn't print the last state of its own failing run
//   order      neither lets the spec pass, and each met another fault first: one a broken promise, one a part without meaning
//   DIFFERENT  the page is wrong, or says something TLC doesn't
const SEARCHED = ['invariant', 'step', 'stuck', 'start'], FAULTY = ['breaks', 'senseless']
export function judge(a, b) {
  const long = a.trace.length
  if (a.verdict === 'unreadable') return ['unreadable', 'senseless', 'refused'].includes(b.verdict) ? 'same' : a.unsupported ? 'declined' : b.verdict === 'unfinished' ? 'lost' : 'DIFFERENT'
  if (a.verdict === 'unfinished') return 'declined'
  if (b.verdict === 'unfinished' || b.verdict === 'refused') return 'lost'
  if (['empty', 'senseless'].includes(a.verdict) && b.verdict === 'holds' && !b.states) return 'same'
  if (b.verdict === 'always') return { holds: 'same', empty: 'lost' }[a.verdict] ?? 'DIFFERENT'   // TLC stops here before it looks for a first state
  if (a.verdict !== b.verdict) return FAULTY.includes(a.verdict) && FAULTY.includes(b.verdict) ? 'order' : 'DIFFERENT'
  if (a.verdict === 'holds') return a.states === b.states ? 'same' : 'DIFFERENT'
  if (a.verdict !== 'breaks') return 'same'
  if (a.kind !== b.kind) return 'DIFFERENT'
  if (SEARCHED.includes(a.kind) && Math.max(long, 1) !== Math.max(b.long, 1)) return long === b.long + 1 && long === b.depth ? 'cut' : 'DIFFERENT'
  return a.kind === 'run' && long > b.long ? 'DIFFERENT' : 'same'
}
const one = (who, r, long) => `    ${who}  ${r.verdict} ${r.kind ?? ''} ${r.states} states, ${long} long  ${(r.message ?? '').replaceAll('\n', ' ').slice(0, 260)}`
export const tell = (a, b) => `${one('page', a, a.trace.length)}\n${one('TLC ', b, b.long)}`
