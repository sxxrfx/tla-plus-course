// Text to syntax tree, for modules and for the settings file.
// Anything outside the grammar below throws Unreadable, so no later stage has to guess.

export class Unreadable extends Error {
  constructor(message, at, unsupported = false) {
    super(message)
    this.at = at
    this.unsupported = unsupported
  }
}

const SAME = {
  '\\land': '/\\', '\\lor': '\\/', '\\lnot': '~', '\\neg': '~', '\\equiv': '<=>', '\\leq': '<=', '=<': '<=', '\\geq': '>=',
  '/=': '#', '\\circ': '\\o', '\\intersect': '\\cap', '\\union': '\\cup', '\\times': '\\X',
  '\\oplus': '(+)', '\\ominus': '(-)', '\\odot': '(.)', '\\otimes': '(\\X)', '\\oslash': '(/)',
}

// operator: lowest and highest precedence, and whether it may be chained
export const INFIX = {}
const infix = (lo, hi, chain, ops) => { for (const op of ops.split(' ')) INFIX[op] = { op, lo, hi, chain } }
infix(1, 1, 0, '=>')
infix(2, 2, 0, '<=> ~> -+->')
infix(3, 3, 1, '/\\ \\/')
infix(5, 5, 0, '= # < > <= >= \\in \\notin \\subseteq \\subset \\supseteq \\supset \\prec \\preceq \\succ \\succeq \\sqsubseteq \\sqsupseteq \\sqsubset \\sqsupset \\sim \\simeq \\approx \\cong \\doteq \\ll \\gg \\asymp \\propto |- |= -| =| := ::=')
infix(6, 6, 1, '@@')
infix(7, 7, 0, ':> <:')
infix(8, 8, 0, '\\')
infix(8, 8, 1, '\\cap \\cup')
infix(9, 9, 0, '.. ...')
infix(9, 13, 1, '## $ $$ ?? \\sqcap \\sqcup \\uplus')
infix(9, 13, 0, '!!')
infix(9, 14, 0, '\\wr')
infix(10, 10, 1, '+ ++ (+)')
infix(10, 11, 0, '%')
infix(10, 11, 1, '%% | ||')
infix(10, 13, 1, '\\X')
infix(11, 11, 1, '- -- (-)')
infix(13, 13, 1, '* ** & && (.) (\\X) \\o \\bullet \\bigcirc \\star')
infix(13, 13, 0, '/ // (/) \\div')
infix(14, 14, 0, '^ ^^')
infix(5, 14, 1, '\\cdot')

export const PREFIX = {
  '~': [4, 4], ENABLED: [4, 15], UNCHANGED: [4, 15], '[]': [4, 15], '<>': [4, 15],
  SUBSET: [10, 13], UNION: [10, 13], DOMAIN: [10, 13], '-': [12, 12],
}
for (const op in PREFIX) PREFIX[op] = { op, lo: PREFIX[op][0], hi: PREFIX[op][1], prefix: true }

const SYMBOLS = ('-+-> ::= <=> |-> ... ]_ >>_ /\\ \\/ == => =< <= >= /= ## $$ ?? %% ++ ** // ^^ ^+ ^* ^# && || |- |= -| =| := :: :> <: .. !! @@ << >> [] <> -> <- ~> -- '
  + '(+) (-) (.) (/) (\\X) \\ ~ # = < > + - * / % ^ & | $ @ ! . , : ; ( ) [ ] { } \' _').split(' ')
  .sort((a, b) => b.length - a.length)

const WORDS = new Set(`ASSUME ASSUMPTION AXIOM BOOLEAN BY CASE CHOOSE CONSTANT CONSTANTS DEF DEFINE DEFS DOMAIN ELSE ENABLED EXCEPT EXTENDS FALSE
  HAVE HIDE IF IN INSTANCE LAMBDA LEMMA LET LOCAL MODULE NEW OBVIOUS OMITTED ONLY OTHER PICK PROOF PROPOSITION PROVE QED RECURSIVE STRING SUBSET SUFFICES
  TAKE TEMPORAL THEN THEOREM TRUE UNCHANGED UNION USE VARIABLE VARIABLES WITH WITNESS COROLLARY ACTION STATE`.split(/\s+/))

const PROVED = new Set(['THEOREM', 'LEMMA', 'PROPOSITION', 'COROLLARY'])

export function tokenise(text) {
  const out = []
  let i = 0, line = 1, start = 0
  const at = n => [line, i - start + 1, line, i - start + n]
  const skipLine = () => { line++; start = i + 1 }
  while (i < text.length) {
    const c = text[i]
    if (c === '\n') { skipLine(); i++; continue }
    if (c === ' ' || c === '\r' || c === '\f') { i++; continue }
    if (c === '\t') throw new Unreadable('This line has a tab in it. Use spaces, because the columns carry meaning.', at(1), true)
    if (text.startsWith('\\*', i)) { while (i < text.length && text[i] !== '\n') i++; continue }
    if (text.startsWith('(*', i)) {
      const from = at(2)
      let depth = 0
      do {
        if (i >= text.length) throw new Unreadable('This comment never ends.', from)
        if (text.startsWith('(*', i)) { depth++; i += 2 }
        else if (text.startsWith('*)', i)) { depth--; i += 2 }
        else { if (text[i] === '\n') skipLine(); i++ }
      } while (depth)
      continue
    }
    if (c === '"') {
      let j = i + 1, s = ''
      while (text[j] !== '"') {
        if (j >= text.length || text[j] === '\n') throw new Unreadable('This text has no closing quote.', at(1))
        if (text[j] === '\\') { s += { n: '\n', t: '\t', r: '\r', f: '\f' }[text[j + 1]] ?? text[j + 1]; j += 2 } else s += text[j++]
      }
      out.push({ k: 'string', v: s, at: at(j + 1 - i) })
      i = j + 1
      continue
    }
    const word = /^[A-Za-z0-9_]*[A-Za-z][A-Za-z0-9_]*/.exec(text.slice(i, i + 200))
    if (word) {
      let v = word[0]
      if (/^[WS]F_/.test(v)) v = v.slice(0, 3)
      out.push({ k: WORDS.has(v) || v === 'WF_' || v === 'SF_' ? 'word' : 'name', v, at: at(v.length) })
      i += v.length
      continue
    }
    const number = /^[0-9]+/.exec(text.slice(i, i + 40))
    if (number && Number(number[0]) > 2147483647) throw new Unreadable('This number is too big. The largest one here is 2147483647, as in the TLA+ tools.', at(number[0].length))
    if (number) { out.push({ k: 'number', v: number[0], at: at(number[0].length) }); i += number[0].length; continue }
    const based = /^\\(?:([hH])[0-9a-fA-F]+|([oO])[0-7]+|[bB][01]+)/.exec(text.slice(i, i + 40))
    if (based) {
      const v = parseInt(based[0].slice(2), based[1] ? 16 : based[2] ? 8 : 2)
      if (v > 2147483647) throw new Unreadable('This number is too big. The largest one here is 2147483647, as in the TLA+ tools.', at(based[0].length))
      out.push({ k: 'number', v: String(v), at: at(based[0].length) }); i += based[0].length; continue
    }
    const rule = /^(-{4,}|={4,})/.exec(text.slice(i, i + 400))
    if (rule) { out.push({ k: rule[0][0] === '-' ? 'rule' : 'end', v: rule[0], at: at(rule[0].length) }); i += rule[0].length; continue }
    const named = /^\\[A-Za-z]+/.exec(text.slice(i, i + 30))
    if (named) { out.push({ k: 'op', v: SAME[named[0]] ?? named[0], at: at(named[0].length) }); i += named[0].length; continue }
    const sym = SYMBOLS.find(s => text.startsWith(s, i))
    if (!sym) throw new Unreadable(`I don’t know the sign ${c}.`, at(1), true)
    out.push({ k: 'op', v: SAME[sym] ?? sym, at: at(sym.length) })
    i += sym.length
  }
  out.push({ k: 'eof', v: 'the end of the text', at: at(1) })
  return out
}

const join = (a, b) => [a[0], a[1], b[2], b[3]]

// these run on as far as they can, so nothing after them belongs to them
const OPEN = new Set(['quant', 'choose', 'if', 'case', 'let', 'lambda', 'and', 'or', 'prefix'])

class Reader {
  constructor(tokens) { this.tokens = tokens; this.i = 0; this.edges = [] }
  raw() { return this.tokens[this.i] }
  // a token on or left of the column of the surrounding list belongs to that list, so the expression stops there
  peek() {
    const t = this.raw(), edge = this.edges.at(-1)
    return edge !== undefined && t.at[1] <= edge ? { k: 'edge', v: t.v, at: t.at } : t
  }
  is(v) { const t = this.peek(); return t.v === v && t.k !== 'string' && t.k !== 'edge' && t.k !== 'eof' }
  after(n) { return this.tokens[Math.min(this.i + n, this.tokens.length - 1)] }
  take() { const t = this.peek(); if (t.k !== 'edge') this.i++; this.last = t; return t }
  eat(v) { return this.is(v) ? this.take() : null }
  need(v, why) { return this.eat(v) ?? this.fail(`I expected ${v} here${why ? ' ' + why : ''}, and found ${this.raw().v}.`) }
  name(why = 'a name') { const t = this.peek(); return t.k === 'name' ? this.take() : this.fail(`I expected ${why} here, and found ${t.v}.`) }
  fail(message, at = this.raw().at) { throw new Unreadable(message, at) }
  refuse(message, at = this.raw().at) { throw new Unreadable(message, at, true) }
  attempt(f) {
    const i = this.i, edges = this.edges.length
    try { return f() } catch (e) { if (!(e instanceof Unreadable)) throw e; this.i = i; this.edges.length = edges; return null }
  }

  expr(left = null) {
    let a = this.operand(left)
    for (;;) {
      const t = this.peek()
      if (t.k === 'edge' || t.k === 'string' || t.k === 'eof') return a
      if (t.v === '^+' || t.v === '^*' || t.v === '^#') this.refuse(`I can’t read the sign ${t.v}.`)
      const op = INFIX[t.v]
      if (!op) return a
      if (left) {
        if (left.lo > op.hi) return a
        if (left.hi >= op.lo) {
          if (left.op === op.op && op.chain) return a
          this.fail(`${left.op} and ${op.op} stand side by side here, and TLA+ doesn’t say which comes first. Add brackets.`)
        }
      }
      this.take()
      if (op.op === '\\X') {
        const parts = [a, this.expr(op)]
        while (this.eat('\\X')) parts.push(this.expr(op))
        a = { t: 'product', parts, at: join(a.at, parts.at(-1).at) }
        continue
      }
      const b = this.expr(op)
      a = { t: 'infix', op: op.op, a, b, at: join(a.at, b.at), sign: t.at }
    }
  }

  operand(left) {
    if (left && left.lo > PREFIX['-'].hi && this.is('-')) this.fail(`Put brackets around the number after ${left.op}, like this: ${left.op} (-1).`)
    let a = this.atom()
    if (OPEN.has(a.t)) return a
    for (;;) {
      const t = this.peek()
      if (t.k === 'op' && t.v === "'") {
        if (left?.prefix && left.hi >= 15) this.fail(`${left.op} and ' stand side by side here, and TLA+ doesn’t say which comes first. Add brackets.`)
        this.take()
        a = { t: 'prime', a, at: join(a.at, t.at) }
      } else if (this.is('[')) {
        this.take()
        const args = this.list(() => this.free(), ']')
        a = { t: 'apply', f: a, args, at: join(a.at, this.last.at) }
      } else if (t.k === 'op' && t.v === '.') {
        this.take()
        const n = this.peek()
        if (n.k !== 'name' && n.k !== 'word') this.fail('I expected the name of a field after the dot.')
        this.take()
        a = { t: 'field', f: a, name: n.v, at: join(a.at, n.at) }
      } else return a
    }
  }

  // inside brackets an expression starts afresh, but the column of a surrounding list still counts
  free() { return this.expr() }
  list(item, close) {
    const out = []
    if (this.eat(close)) return out
    do out.push(item()); while (this.eat(','))
    this.need(close)
    return out
  }

  bounds() {
    const out = []
    do {
      if (this.is('<<')) {
        this.take()
        const names = this.list(() => this.name().v, '>>')
        this.need('\\in')
        out.push({ tuple: names, set: this.free() })
      } else {
        const names = [this.name().v]
        while (this.eat(',')) names.push(this.name().v)
        this.need('\\in')
        const set = this.free()
        for (const n of names) out.push({ name: n, set })
      }
    } while (this.eat(','))
    return out
  }

  subscript() {
    const t = this.peek()
    if (t.k === 'name') return this.qualified(false)
    if (this.is('<<') || this.is('(')) return this.atom()
    return this.fail('I expected the variables after the underscore.')
  }

  qualified(args) {
    const first = this.name()
    const path = [{ name: first.v, args: args && this.is('(') ? this.args() : null }]
    while (this.is('!')) {
      this.take()
      const n = this.peek()
      if (n.k !== 'name') this.refuse('I can read M!Name, but not this use of !.')
      this.take()
      path.push({ name: n.v, args: args && this.is('(') ? this.args() : null })
    }
    return { t: 'name', path, at: join(first.at, this.last.at) }
  }

  args() {
    this.need('(')
    return this.list(() => {
      const t = this.peek(), next = this.after(1)
      if (t.k === 'op' && (INFIX[t.v] || PREFIX[t.v]) && (next.v === ',' || next.v === ')')) this.refuse('I can’t read an operator sign handed over as an argument.')
      return this.free()
    }, ')')
  }

  atom() {
    const t = this.peek(), from = t.at
    const done = node => { node.at = join(from, this.last.at); return node }
    if (t.k === 'edge' || t.k === 'eof' || t.k === 'rule' || t.k === 'end') this.fail(`Something is missing before ${t.v}.`)
    if (t.k === 'number') { this.take(); return done({ t: 'number', v: Number(t.v) }) }
    if (t.k === 'string') { this.take(); return done({ t: 'string', v: t.v }) }
    if (t.k === 'name') {
      const e = this.qualified(true)
      if (this.is('::')) this.refuse(`I can’t read a name for a part of a line, such as ${t.v}::.`)
      return e
    }
    switch (t.v) {
      case '/\\': case '\\/': return this.junction(t)
      case 'TRUE': case 'FALSE': this.take(); return done({ t: 'bool', v: t.v === 'TRUE' })
      case 'BOOLEAN': case 'STRING': this.take(); return done({ t: 'builtin', name: t.v })
      case '@': this.take(); return done({ t: 'at' })
      case '(': { this.take(); const e = this.free(); this.need(')'); return done({ t: 'paren', a: e }) }
      case '{': return done(this.set())
      case '[': return done(this.square())
      case '<<': {
        this.take()
        const items = []
        if (!this.is('>>')) do items.push(this.free()); while (this.eat(','))
        if (this.eat('>>_')) {
          if (items.length !== 1) this.fail('Only one step fits between << and >>_.')
          return done({ t: 'angle', a: items[0], v: this.subscript() })
        }
        this.need('>>')
        return done({ t: 'tuple', items })
      }
      case 'IF': {
        this.take()
        const c = this.free(); this.need('THEN')
        const a = this.free(); this.need('ELSE')
        return done({ t: 'if', c, a, b: this.free() })
      }
      case 'CASE': {
        this.take()
        const arms = []
        let other = null
        do {
          if (this.eat('OTHER')) { this.need('->'); other = this.free(); break }
          const c = this.free(); this.need('->')
          arms.push({ c, a: this.free() })
        } while (this.eat('[]'))
        return done({ t: 'case', arms, other })
      }
      case 'LET': {
        this.take()
        const defs = []
        while (!this.is('IN')) {
          if (this.peek().k === 'edge' || this.peek().k === 'eof') this.fail('This LET has no IN.')
          this.definition(defs)
        }
        this.need('IN')
        return done({ t: 'let', defs, a: this.free() })
      }
      case 'CHOOSE': {
        this.take()
        const tuple = this.is('<<') ? (this.take(), this.list(() => this.name().v, '>>')) : null
        const name = tuple ? null : this.name().v
        if (!this.eat('\\in')) this.refuse('CHOOSE needs a set to choose from: CHOOSE x \\in S : P. Without one there is no list to look through.')
        const set = this.free(); this.need(':')
        return done({ t: 'choose', bound: { name, tuple, set }, a: this.free() })
      }
      case '\\E': case '\\A': {
        this.take()
        const bounds = this.attempt(() => { const b = this.bounds(); this.need(':'); return b })
        if (!bounds) {
          const open = this.attempt(() => { do this.name(); while (this.eat(',')); return this.need(':') })
          if (open) this.refuse(`${t.v} needs a set to look through: ${t.v} x \\in S : P.`, from)
          this.bounds(); this.need(':')
        }
        return done({ t: 'quant', all: t.v === '\\A', bounds, a: this.free() })
      }
      case '\\EE': case '\\AA': return this.refuse('I can’t read hidden variables (\\EE and \\AA).')
      case 'LAMBDA': {
        this.take()
        const params = [this.name().v]
        while (this.eat(',')) params.push(this.name().v)
        this.need(':')
        return done({ t: 'lambda', params: params.map(name => ({ name, arity: 0 })), a: this.free() })
      }
      case 'WF_': case 'SF_': {
        this.take()
        const v = this.subscript()
        this.need('(')
        const a = this.free()
        this.need(')')
        return done({ t: 'fair', strong: t.v === 'SF_', v, a })
      }
    }
    const pre = PREFIX[t.v]
    if (pre) {
      this.take()
      const a = this.expr(pre)
      return done({ t: 'prefix', op: pre.op, a })
    }
    return this.fail(`I didn’t expect ${t.v} here.`)
  }

  junction(first) {
    const column = first.at[1], items = []
    while (this.raw().v === first.v && this.raw().k === 'op' && this.raw().at[1] === column && this.peek().k !== 'edge') {
      const sign = this.take().at
      this.edges.push(column)
      const a = this.expr()
      this.edges.pop()
      items.push({ a, sign })
    }
    return { t: first.v === '/\\' ? 'and' : 'or', items: items.map(x => x.a), at: join(first.at, items.at(-1).a.at) }
  }

  set() {
    this.need('{')
    if (this.eat('}')) return { t: 'set', items: [] }
    const filter = this.attempt(() => {
      const tuple = this.is('<<') ? (this.take(), this.list(() => this.name().v, '>>')) : null
      const name = tuple ? null : this.name().v
      this.need('\\in')
      const set = this.free()
      this.need(':')
      return { name, tuple, set }
    })
    if (filter) { const a = this.free(); this.need('}'); return { t: 'filter', bound: filter, a } }
    const first = this.free()
    if (this.eat(':')) { const bounds = this.bounds(); this.need('}'); return { t: 'map', bounds, a: first } }
    const items = [first]
    while (this.eat(',')) items.push(this.free())
    this.need('}')
    return { t: 'set', items }
  }

  square() {
    this.need('[')
    const t = this.peek(), next = this.after(1)
    if ((t.k === 'name' || t.k === 'word') && (next.v === '|->' || next.v === ':') && next.k === 'op') {
      const sign = next.v, fields = []
      do {
        const n = this.take()
        if (n.k !== 'name' && n.k !== 'word') this.fail('I expected the name of a field.', n.at)
        this.need(sign)
        if (fields.some(f => f.name === n.v)) this.fail(`The field ${n.v} is here twice.`, n.at)
        fields.push({ name: n.v, a: this.free() })
      } while (this.eat(','))
      this.need(']')
      return { t: sign === ':' ? 'records' : 'record', fields }
    }
    const all = () => { const b = this.bounds(); this.need('|->'); return b }
    // after “[x \in” TLA+ reads a function and nothing else, even where x \in S would do
    const bounds = t.k === 'name' && next.v === '\\in' ? all() : this.attempt(all)
    if (bounds) { const a = this.free(); this.need(']'); return { t: 'function', bounds, a } }
    const a = this.free()
    if (this.eat('->')) { const b = this.free(); this.need(']'); return { t: 'functions', a, b } }
    if (this.eat(']_')) return { t: 'box', a, v: this.subscript() }
    if (this.eat('EXCEPT')) {
      const changes = []
      do {
        const from = this.need('!').at, path = []
        for (;;) {
          if (this.eat('[')) path.push({ args: this.list(() => this.free(), ']') })
          else if (this.eat('.')) path.push({ field: this.take().v })
          else break
        }
        if (!path.length) this.fail('I expected ![…] or !.name here.')
        this.need('=')
        const e = this.free()
        changes.push({ path, a: e, at: join(from, e.at) })
      } while (this.eat(','))
      this.need(']')
      return { t: 'except', f: a, changes }
    }
    return this.fail(`I expected ->, |->, EXCEPT or ]_ here, and found ${this.raw().v}.`)
  }

  params() {
    const out = []
    if (!this.is('(')) return out
    this.take()
    return this.list(() => {
      const n = this.name('the name of an argument')
      if (!this.eat('(')) return { name: n.v, arity: 0 }
      return { name: n.v, arity: this.list(() => this.need('_'), ')').length }
    }, ')')
  }

  definition(out) {
    const from = this.raw().at
    if (this.is('RECURSIVE')) {
      this.take()
      do {
        const n = this.name()
        out.push({ kind: 'recursive', name: n.v, at: n.at, arity: this.eat('(') ? this.list(() => this.need('_'), ')').length : 0 })
      } while (this.eat(','))
      return
    }
    const next = this.after(1)
    if (this.peek().k === 'name' && next.k === 'op' && INFIX[next.v] && this.after(2).k === 'name' && this.after(3).v === '==') {
      const a = this.take(), op = this.take(), b = this.take()
      this.take()
      const body = this.expr()
      out.push({ kind: 'define', name: op.v, params: [{ name: a.v, arity: 0 }, { name: b.v, arity: 0 }], body, at: join(from, body.at), head: op.at })
      return
    }
    if (this.is('-') || PREFIX[this.peek().v] || this.peek().k === 'name' && ['^+', '^*', '^#'].includes(next.v)) this.refuse('I can’t read a new meaning for this sign.')
    const n = this.name('the name of a definition')
    if (this.is('[')) {
      this.take()
      const bounds = this.bounds()
      this.need(']'); this.need('==')
      const a = this.expr()
      const body = { t: 'function', bounds, a, self: n.v, at: a.at }
      out.push({ kind: 'define', name: n.v, params: [], body, at: join(from, a.at), head: n.at })
      return
    }
    const params = this.params()
    this.need('==', `after ${n.v}`)
    if (this.is('INSTANCE')) {
      const inst = this.instance()
      out.push({ kind: 'instance', name: n.v, params, ...inst, at: join(from, this.last.at), head: n.at })
      return
    }
    const body = this.expr()
    out.push({ kind: 'define', name: n.v, params, body, at: join(from, body.at), head: n.at })
  }

  instance() {
    this.need('INSTANCE')
    const module = this.name('the name of a module'), withs = []
    if (this.eat('WITH')) do {
      const n = this.peek()
      if (n.k !== 'name') this.refuse('I can only read names on the left of <-.')
      this.take(); this.need('<-')
      withs.push({ name: n.v, a: this.expr() })
    } while (this.eat(','))
    return { module: module.v, withs, where: module.at }
  }

  unit(out) {
    const t = this.raw()
    this.last = t
    if (t.k === 'rule') { this.take(); return }
    if (t.k === 'eof') this.fail('The module has no end. It needs a line of ==== at the bottom.')
    const from = t.at, local = !!this.eat('LOCAL')
    const add = d => out.push(local ? { ...d, local } : d)
    if (this.is('INSTANCE')) { add({ kind: 'instance', name: null, params: [], ...this.instance(), at: join(from, this.last.at) }); return }
    switch (this.raw().v) {
      case 'VARIABLE': case 'VARIABLES': {
        this.take()
        do { const n = this.name('the name of a variable'); out.push({ kind: 'variable', name: n.v, at: n.at }) } while (this.eat(','))
        return
      }
      case 'CONSTANT': case 'CONSTANTS': {
        this.take()
        do {
          const n = this.name('the name of a constant')
          const arity = this.eat('(') ? this.list(() => this.need('_'), ')').length : 0
          out.push({ kind: 'constant', name: n.v, arity, at: n.at })
        } while (this.eat(','))
        return
      }
      case 'ASSUME': case 'ASSUMPTION': case 'AXIOM': {
        this.take()
        const label = this.raw().k === 'name' && this.after(1).v === '==' ? (this.i += 2, this.tokens[this.i - 2].v) : null
        const a = this.expr()
        out.push({ kind: 'assume', name: label, a, at: join(from, a.at) })
        return
      }
      case 'MODULE': return this.refuse('I can’t read a module inside a module.')
    }
    if (PROVED.has(this.raw().v)) return this.theorem()
    if (['USE', 'HIDE', 'BY', 'PROOF'].includes(this.raw().v)) return this.skipProof()
    const defs = []
    this.definition(defs)
    defs.forEach(add)
  }

  // a theorem and its proof make no claim that this checker tests, so they are stepped over
  theorem() { const edge = this.take().at[1]; this.skipProof(edge) }
  skipProof(edge = this.raw().at[1]) {
    this.proofs = true
    if (this.raw().k === 'word') this.i++
    for (;;) {
      const t = this.raw(), before = this.tokens[this.i - 1]
      if (t.k === 'eof') this.fail('The module has no end. It needs a line of ==== at the bottom.')
      const fresh = t.at[0] !== before.at[2]
      if (t.k === 'end' || t.k === 'rule' || (fresh && t.at[1] <= edge && (t.k === 'name' || PROVED.has(t.v) || /^(VARIABLES?|CONSTANTS?|ASSUME|ASSUMPTION|AXIOM|LOCAL|RECURSIVE|INSTANCE)$/.test(t.v)))) return
      if (fresh && /^(VARIABLES?|CONSTANTS?|ASSUMPTION|AXIOM|LOCAL|RECURSIVE)$/.test(t.v)) this.refuse('I step over proofs, and I can’t tell whether this line is part of one. Start it in the same column as the theorem.')
      this.i++
    }
  }

  module() {
    while (this.raw().k !== 'eof' && !(this.raw().k === 'rule' && this.after(1).v === 'MODULE')) this.i++
    if (this.raw().k === 'eof') this.fail('I found no module. The first line looks like this: ---- MODULE Name ----', [1, 1, 1, 1])
    this.i += 2
    this.last = this.raw()
    const name = this.name('the name of the module').v
    if (this.raw().k !== 'rule') this.fail('I expected ---- after the name of the module.')
    this.i++
    const extend = []
    if (this.raw().v === 'EXTENDS') {
      this.i++
      do { const n = this.name('the name of a module'); extend.push({ name: n.v, at: n.at }) } while (this.eat(','))
    }
    const units = []
    while (this.raw().k !== 'end') this.unit(units)
    const words = [...new Set(this.tokens.filter(t => t.k === 'name' || t.k === 'number').map(t => t.v))]
    return { name, extend, units, words, proofs: !!this.proofs }
  }
}

export function readModule(text) {
  const start = /-{4,}[ ]*MODULE/.exec(text)
  let lead = ''
  if (start) lead = text.slice(0, start.index).replace(/[^\n]/g, ' ')
  return new Reader(tokenise(start ? lead + cut(text.slice(start.index)) : text)).module()
}

// nothing after the closing line of ==== belongs to the module, whatever it says
function cut(text) {
  let i = 0, depth = 0
  while (i < text.length) {
    if (text.startsWith('(*', i)) { depth++; i += 2 }
    else if (depth && text.startsWith('*)', i)) { depth--; i += 2 }
    else if (depth) i++
    else if (text.startsWith('\\*', i)) { while (i < text.length && text[i] !== '\n') i++ }
    else if (text[i] === '"') { i++; while (i < text.length && text[i] !== '"' && text[i] !== '\n') i += text[i] === '\\' ? 2 : 1; i++ }
    else if (text.startsWith('====', i)) { while (text[i] === '=') i++; return text.slice(0, i) }
    else i++
  }
  return text
}

export function readExpression(text) {
  const r = new Reader(tokenise(text))
  const e = r.expr()
  if (r.raw().k !== 'eof') r.fail(`I didn’t expect ${r.raw().v} here.`)
  return e
}

const SETTINGS = {
  INVARIANT: 'invariants', INVARIANTS: 'invariants', PROPERTY: 'properties', PROPERTIES: 'properties', CONSTRAINT: 'constraints', CONSTRAINTS: 'constraints',
  CONSTANT: 'constants', CONSTANTS: 'constants', INIT: 'init', NEXT: 'next', SPECIFICATION: 'spec', CHECK_DEADLOCK: 'deadlock',
  SYMMETRY: 0, VIEW: 0, ACTION_CONSTRAINT: 0, ACTION_CONSTRAINTS: 0, ALIAS: 0, POSTCONDITION: 0, TYPE: 0, TYPE_CONSTRAINT: 0,
}

export function readSettings(text) {
  let tokens
  try { tokens = tokenise(text) } catch (x) { if (x.at) x.at.settings = true; throw x }
  for (const t of tokens) t.at.settings = true
  const out = { spec: null, init: null, next: null, invariants: [], properties: [], constraints: [], deadlock: true, constants: [] }
  let i = 0
  const fail = (message, at = tokens[i].at) => { throw new Unreadable(message, at) }
  const name = () => tokens[i].k === 'name' && !(tokens[i].v in SETTINGS) ? tokens[i++] : fail(`I expected a name here, and found ${tokens[i].v}.`)
  const value = () => {
    const t = tokens[i++]
    if (t.k === 'number') return { v: Number(t.v) }
    if (t.v === '-') fail('A number in the settings can’t be below 0. Write a definition in the spec, such as Low == -2, and use NAME <- Low here.', t.at)
    if (t.k === 'string') return { v: t.v }
    if (t.v === 'TRUE' || t.v === 'FALSE') return { v: t.v === 'TRUE' }
    if (t.k === 'name') return { model: t.v }
    if (t.v === '{' && t.k === 'op') {
      const set = []
      if (tokens[i].v === '}') { i++; return { set } }
      for (;;) { set.push(value()); const s = tokens[i++]; if (s.v === '}') return { set }; if (s.v !== ',') fail('I expected , or } here.', s.at) }
    }
    return fail(`I can’t read ${t.v} as a value here.`, t.at)
  }
  while (tokens[i].k !== 'eof') {
    const t = tokens[i], what = t.k === 'string' ? undefined : SETTINGS[t.v]
    if (what === undefined) throw new Unreadable(`I don’t know the setting ${t.v}.`, t.at, t.k === 'op')
    if (what === 0) throw new Unreadable(t.v === 'SYMMETRY' ? 'SYMMETRY is a shortcut for big specs, and I don’t have it. Take this line out and I check every state one by one.' : `I can’t read the setting ${t.v}.`, t.at, true)
    i++
    if (what === 'spec' || what === 'init' || what === 'next') {
      if (out[what]) fail(`${t.v} is here twice.`, t.at)
      const n = name(); out[what] = { name: n.v, at: n.at }
    } else if (what === 'deadlock') {
      const v = tokens[i++].v
      if (v !== 'TRUE' && v !== 'FALSE') fail('CHECK_DEADLOCK is TRUE or FALSE.')
      out.deadlock = v === 'TRUE'
    } else if (what === 'constants') {
      while (tokens[i].k === 'name' && !(tokens[i].v in SETTINGS)) {
        const n = tokens[i++], sign = tokens[i++]
        if (sign.v === '=') out.constants.push({ name: n.v, value: value(), at: n.at })
        else if (sign.v === '<-') {
          if (tokens[i].v === '[') throw new Unreadable('I can’t read a replacement inside one module only.', tokens[i].at, true)
          out.constants.push({ name: n.v, by: name().v, at: n.at })
        } else if (sign.v === '(') throw new Unreadable('I can’t read a table of values for an operator.', sign.at, true)
        else fail('I expected = or <- here.', sign.at)
      }
    } else while (tokens[i].k === 'name' && !(tokens[i].v in SETTINGS)) out[what].push({ name: tokens[i].v, at: tokens[i++].at })
  }
  return out
}
