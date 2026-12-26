// Reads a lesson file into data. docs/WRITING.md says how such a file looks.
const words = s => s.trim().split(/\s+/).filter(Boolean)

/** The lines above the first blank one, and the names of the exercises. Enough for a list of lessons. */
export function readHead(text) {
  const lines = text.slice(0, text.indexOf('\n\n')).split('\n'), l = { title: lines[0], needs: [], longer: [], problems: [] }
  for (const line of lines.slice(1)) {
    const [, k, v] = /^(\w+) (.*)$/.exec(line)
    l[k] = ['needs', 'longer', 'problems', 'film'].includes(k) ? words(v) : v
  }
  return { ...l, needs: l.needs.map(Number), chapter: Number(l.chapter) - 1, exercises: [...text.matchAll(/^@exercise (\w+):/gm)].map(m => m[1]) }
}

export function readLesson(text, id) {
  const lines = text.split('\n'), l = { id, ...readHead(text), specs: {}, blocks: [] }
  let i = lines.indexOf('')
  const until = end => { const out = []; while (i < lines.length && !end(lines[i])) out.push(lines[i++]); i++; return out }
  const blank = s => !s.trim(), closed = s => s === '@end'
  while (i < lines.length) {
    if (blank(lines[i])) { i++; continue }
    const head = /^@(\w+) ?(.*)$/.exec(lines[i])
    if (!head) {
      if (lines[i].startsWith('= ')) l.blocks.push({ k: 'h', text: lines[i++].slice(2) })
      else l.blocks.push({ k: 'p', text: until(blank).join(' ') })
      continue
    }
    i++
    const [, k, rest] = head
    if (k === 'spec') l.specs[rest] = readSpec(rest, until(closed), l.specs)
    else if (k === 'exercise') l.blocks.push(readExercise(rest, until(closed)))
    else l.blocks.push(BLOCK[k](rest, until(blank), k))
  }
  return l
}

function readSpec(name, lines, others) {
  const s = { name, module: name[0].toUpperCase() + name.slice(1), set: '', labels: {}, with: [], expect: null, title: '' }
  let i = 0
  for (; lines[i]?.startsWith('@'); i++) {
    const [, k, v] = /^@(\w+) ?(.*)$/.exec(lines[i])
    if (k === 'set') s.set += v + '\n'
    else if (k === 'label') { const [n] = words(v); s.labels[n] = v.slice(n.length + 1) }
    else if (k === 'with') s.with = words(v)
    else s[k] = v
  }
  s.text = lines.slice(i).join('\n')
  if (!s.from) return s
  const [first, ...gaps] = words(s.from), b = others[first]
  return { ...s, set: s.set || b.set, labels: { ...b.labels, ...s.labels }, text: change(b.text, s.text, gaps) }
}

// A spec that is another one with some definitions changed, some added before the changed one they come before, and one gap where the first of the named ones stood.
function change(base, fresh, gaps) {
  const put = new Map(gaps.map((n, i) => [n, i ? null : '%%'])), lines = fresh.split('\n')
  for (const [n, [a, b]] of Object.entries(places(fresh))) put.set(n, lines.slice(a - 1, b).join('\n'))
  const old = places(base), order = [...put.keys()]
  let out = base
  for (const [n, t] of put) {
    const next = old[n] ? n : order.slice(order.indexOf(n)).find(x => old[x]), at = places(out)[next], all = out.split('\n')
    if (!old[n] && gaps.includes(n)) throw new Error(`There is no ${n} to take out.`)
    out = [...all.slice(0, at ? at[0] - 1 : all.length), ...t === null ? [] : [t], ...at ? all.slice(old[n] ? at[1] : at[0] - 1) : []].join('\n')
  }
  return out
}

const options = lines => {
  const o = {}, rest = []
  for (const l of lines) { const m = /^(\w+): (.*)$/.exec(l); if (m && ['hello', 'bad', 'good', 'end', 'found', 'left', 'right'].includes(m[1])) o[m[1]] = m[2]; else rest.push(l) }
  return { ...o, cap: rest.join(' ') }
}
const flags = rest => Object.fromEntries(words(rest).filter(w => w.includes('=')).map(w => w.split('=')).concat(words(rest).slice(1).filter(w => !w.includes('=')).map((w, i) => [i ? w : 'draw', i ? true : w])))
const choices = lines => lines.filter(x => /^[-+] /.test(x)).map(x => { const [a, ...why] = x.slice(2).split(' | '); return { text: a, why: why.join(' | '), right: x[0] === '+' } })

const BLOCK = {
  def: (word, lines) => ({ k: 'def', word, means: lines.filter(x => !x.startsWith('not: ')).join(' '), not: lines.find(x => x.startsWith('not: '))?.slice(5) }),
  bench: (rest, lines) => ({ k: 'bench', spec: words(rest)[0], ...flags(rest), ...options(lines) }),
  all: (rest, lines) => ({ k: 'all', spec: words(rest)[0], ...flags(rest), ...options(lines) }),
  runs: (rest, lines) => ({ k: 'runs', spec: words(rest)[0], ...flags(rest), ...options(lines) }),
  pair: (rest, lines) => { const [a, b, draw] = words(rest).filter(w => !w.includes('=')); return { k: 'pair', ...flags(rest), specs: [a, b], draw, ...options(lines) } },
  read: rest => ({ k: 'read', spec: words(rest)[0], only: words(rest).slice(1) }),
  code: (rest, lines) => ({ k: 'code', code: lines.filter(x => !x.startsWith(':')).join('\n'), say: lines.filter(x => x.startsWith(':')).map(x => x.slice(1).trim()).join(' ') }),
  calc: (rest, lines) => ({ k: 'calc', spec: rest.trim() || null, sums: lines.map(x => { const [a, say] = x.split(' | '); return { text: a, say } }) }),
  table: (rest, lines) => ({ k: 'table', head: rest.split(' | '), rows: lines.map(x => x.split(' | ')) }),
  two: (rest, lines) => {
    const items = []
    for (const x of lines) {
      const last = items.at(-1), good = x[0] === '+'
      if (x[0] === ':') last.say = (last.say ? last.say + ' ' : '') + x.slice(1).trim()
      else if (!last || last.good !== good || last.say) items.push({ good, code: x.slice(1) })
      else last.code += '\n' + x.slice(1)
    }
    return { k: 'two', items }
  },
  ask: (rest, lines) => { const [, id, ask] = /^(\w+): (.*)$/.exec(rest); return { k: 'ask', id, ask, options: choices(lines) } },
}

// @exercise id: Title, then what is asked, then parts that each start with an @ line
function readExercise(rest, lines) {
  const [, id, title] = /^(\w+): (.*)$/.exec(rest), x = { k: 'ex', id, title, ask: [], given: '', start: '', answer: '', hints: [], cases: [], wrong: [], right: [], pick: null }
  const parts = [{ k: 'ask', v: '', lines: [] }]
  for (const line of lines) {
    const m = /^@(\w+) ?(.*)$/.exec(line)
    if (m) parts.push({ k: m[1], v: m[2], lines: [] })
    else parts.at(-1).lines.push(line)
  }
  for (const { k, v, lines } of parts) {
    const text = lines.join('\n').trimEnd()
    if (k === 'ask') x.ask = text.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
    else if (k === 'given' || k === 'start' || k === 'answer') x[k] = text
    else if (k === 'hint') x.hints.push(v)
    else if (k === 'wrong' || k === 'right') x[k].push({ why: v, text })
    else if (k === 'draw' || k === 'keys') x[k] = v
    else if (k === 'same') x.same = { say: v || null }
    else if (k === 'stutter') x.stutter = true
    else if (k === 'pick') x.pick = choices(lines)
    else if (k === 'in') { const [, spec, want, say] = /^(\w+) ([^:]+?)(?:: (.*))?$/.exec(v); const [verdict, kind] = words(want); x.cases.push({ spec, verdict, kind, say }) }
    else throw new Error(`Exercise ${id} has a part called ${k}.`)
  }
  return x
}

/** The files and settings for a spec of a lesson, with the reader's text in the gap (%%) if there is one. */
export function filesOf(lesson, name, put = null) {
  const s = lesson.specs[name], one = s => `---- MODULE ${s.module} ----\n${s.text}\n====\n`, fill = t => put === null ? t : t.split('%%').join(put)
  const files = { [s.module]: fill(one(s)) }
  for (const w of s.with) files[lesson.specs[w].module] = fill(one(lesson.specs[w]))
  return [files, s.module, fill(s.set)]
}

/** The lines of each definition, so a step or a promise can point at its text: name -> [first, last], from 1. A PlusCal program goes by the name “program”. */
export function places(text) {
  const out = {}, lines = text.split('\n')
  let now = null, program = false
  lines.forEach((line, i) => {
    if (/^\(\* *--/.test(line)) { program = true; out.program = [i + 1, i + 1] }
    if (program) { out.program[1] = i + 1; program = !line.includes('*)'); return }
    const m = /^([A-Za-z_]\w*)(\([^=]*\)|\[[^=]*\])? *==(?!=)/.exec(line)
    if (m) out[now = m[1]] = [i + 1, i + 1]
    else if (/^\S/.test(line)) now = null
    else if (now && line.trim()) out[now][1] = i + 1
  })
  return out
}
export const bare = line => line.replace(/\s*\\\*.*$/, '')
export const gloss = line => /\\\*\s*(.*)$/.exec(line)?.[1] ?? ''
