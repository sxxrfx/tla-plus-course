// TLC keeps text and names in the order in which it first met them, and CHOOSE takes the first member of a set that
// fits. This gives every word the same place in line: the settings, then each module as it is read, then the text in quotes.
const LIBRARY = {
  Naturals: [[], [], 'Nat a b n'],
  Integers: [['Naturals'], [], 'Int a 0'],
  Sequences: [[], ['Naturals'], 'Seq S 1 n Nat Len s t i Append e Head Tail SubSeq m SelectSeq Test F 0'],
  FiniteSets: [[], ['Naturals', 'Sequences'], 'IsFiniteSet S seq Seq s n 1 Len Cardinality CS T 0 x'],
  TLC: [[], ['Naturals', 'Sequences', 'FiniteSets'], 'Print out val PrintT Assert v JavaTime n Nat TLCGet i TLCSet d e x f g Permutations S w SortSeq s Op Perm p 1 Len j RandomElement Any ToString a b TLCEval'],
}

const quoted = (node, out) => {
  if (Array.isArray(node)) for (const x of node) quoted(x, out)
  else if (node && typeof node === 'object') { if (node.t === 'string') out.push(node.v); else for (const x of Object.values(node)) quoted(x, out) }
}
const instances = units => units.filter(u => u.kind === 'instance').map(u => u.module)

// ast: gives the syntax tree of one of the reader's modules, or null
export function inLine(ast, root, settings) {
  const line = [], text = []
  const given = x => { if (x.set) x.set.forEach(given); else line.push(x.model ?? x.v) }
  for (const c of settings.constants) if (c.value) given(c.value)

  const met = new Map()
  const meet = name => {
    if (met.has(name)) return false
    const own = ast(name), shelf = LIBRARY[name]
    met.set(name, own ? { extend: own.extend.map(x => x.name), inside: instances(own.units), units: own.units } : shelf ? { extend: shelf[0], inside: shelf[1], units: [] } : { extend: [], inside: [], units: [] })
    line.push(...own ? own.words : shelf ? shelf[2].split(' ') : [])
    return true
  }
  const next = way => { for (const m of met.values()) for (const n of m[way]) if (meet(n)) return true; return false }
  meet(root)
  while (next('extend') || next('inside'));

  const done = new Set()
  const speak = name => {
    if (done.has(name)) return
    done.add(name)
    const m = met.get(name)
    m.extend.forEach(speak); m.inside.forEach(speak)
    quoted(m.units, text)
  }
  speak(root)
  return [...line, ...text].filter(x => typeof x === 'string')
}
