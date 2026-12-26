// Holds one answer of the page's checker against TLC's answer to the same question.
//   same       both say the same thing, with the same number of states and equally long failing runs
//              (a run that never ends may be shorter than TLC's, which isn't always the shortest;
//              TLC says a spec with no first state holds; the page says there is nothing to check)
//   declined   the page said it can't read the spec, or stopped before the end
//   lost       TLC stopped before the end or can't read the promise, so there is nothing to compare
//   cut        both say the same, but TLC couldn't print the last state of its own failing run
//   order      neither lets the spec pass, and each met another fault first: one a broken promise, one a part without meaning
//   DIFFERENT  the page is wrong, or says something TLC doesn't
export function judge(a, b) {
  if (a.verdict === 'unreadable' && ['unreadable', 'senseless', 'refused'].includes(b.verdict)) return 'same'
  if (a.verdict === 'unreadable' && a.unsupported || a.verdict === 'unfinished') return 'declined'
  if (b.verdict === 'unfinished' || b.verdict === 'refused') return 'lost'
  if (['empty', 'senseless'].includes(a.verdict) && b.verdict === 'holds' && b.states === 0) return 'same'
  if (b.verdict === 'always') return a.verdict === 'holds' ? 'same' : a.verdict === 'empty' ? 'lost' : 'DIFFERENT'   // TLC stops here before it looks for a first state
  if (['breaks', 'senseless'].includes(a.verdict) && ['breaks', 'senseless'].includes(b.verdict) && a.verdict !== b.verdict) return 'order'
  if (a.verdict !== b.verdict) return 'DIFFERENT'
  if (a.verdict === 'breaks') {
    if (a.kind !== b.kind) return 'DIFFERENT'
    if (['invariant', 'step', 'stuck', 'start'].includes(a.kind) && Math.max(a.long, 1) !== Math.max(b.long, 1)) return a.long === b.long + 1 && a.long === b.depth ? 'cut' : 'DIFFERENT'
    return a.kind === 'run' && a.long > b.long ? 'DIFFERENT' : 'same'
  }
  return a.verdict !== 'holds' || a.states === b.states ? 'same' : 'DIFFERENT'
}

export const tell = ({ id, ours: a, theirs: b }) => `  ${id}\n    page  ${a.verdict} ${a.kind ?? ''} ${a.states} states, ${a.long} long, ${Math.round(a.ms)} ms  ${a.module ?? ''} ${a.at ? a.at.slice(0, 2).join(':') : ''} ${(a.message ?? '').split('\n').slice(0, 3).join(' ')}`
  + `\n    TLC   ${b.verdict} ${b.kind ?? ''} ${b.states} states, ${b.long} long  ${(b.message ?? '').replaceAll('\n', ' ').slice(0, 260)}`
