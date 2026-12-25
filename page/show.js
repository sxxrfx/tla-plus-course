// How spec text and prose look on the page.
import { bare } from './text.js'
export const $ = (s, r = document) => r.querySelector(s)
export const $$ = (s, r = document) => [...r.querySelectorAll(s)]
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
export const cap = s => s[0].toUpperCase() + s.slice(1)
export const count = (n, one, many = one + 's') => `${n.toLocaleString('en')} ${n === 1 ? one : many}`

// shown, typed, said, first lesson
export const SYMBOLS = [
  ['≜', '==', 'is defined as', 4], ['∧', '/\\', 'and', 2], ['∨', '\\/', 'or', 2], ['¬', '~', 'not', 2], ['⇒', '=>', 'if … then', 2], ['≡', '<=>', 'exactly when', 11], ['′', "'", 'after the step', 4],
  ['≠', '/=', 'is not equal to', 2], ['≤', '<=', 'is at most', 3], ['≥', '>=', 'is at least', 3], ['∈', '\\in', 'is in', 3], ['∉', '\\notin', 'is not in', 3],
  ['∪', '\\cup', 'together with', 3], ['∩', '\\cap', 'in both', 20], ['∖', '\\', 'without', 3], ['⊆', '\\subseteq', 'is a part of', 3], ['∀', '\\A', 'for all', 11], ['∃', '\\E', 'for some', 11],
  ['⟨', '<<', 'a list begins', 5], ['⟩', '>>', 'a list ends', 5], ['↦', '|->', 'gets the value', 12], ['→', '->', 'every box from … to …', 12], ['∘', '\\o', 'followed by', 15], ['□', '[]', 'always', 23], ['◇', '<>', 'in the end', 24], ['↝', '~>', 'leads to', 24],
]
const SHOWN = Object.fromEntries(SYMBOLS.map(([a, b]) => [b, a]))
const TOKEN = /"[^"]*"|={4,}|-{4,}|\\notin\b|\\subseteq\b|\\cup\b|\\cap\b|\\in\b|\\[AEo]\b|\/\\|\\\/|<=>|\|->|->|=>|==|\/=|<=|>=|<<|>>_?|<>|~>|\[\]|'|~|\\(?=[\s{(])/g
export const look = { maths: true }

/** Spec text with maths symbols. Each symbol takes the room of what is typed, so the columns stay in line. */
export function code(text) {
  let out = '', i = 0
  for (const m of text.matchAll(TOKEN)) {
    const typed = m[0].replace('_', ''), s = look.maths && SHOWN[typed]
    out += esc(text.slice(i, m.index))
    out += s ? `<span class="sy" style="width:${typed.length}ch" data-sym="${esc(typed)}"><i>${s}</i></span>${m[0].endsWith('_') ? '_' : ''}` : esc(m[0])
    i = m.index + m[0].length
  }
  return out + esc(text.slice(i))
}
/** Prose: `spec text`, {a word from the list}, {line 7} of the first spec, *strong*. */
export const prose = s => s.split(/(`[^`]+`)/).map((p, i) => i % 2 ? `<code>${code(p.slice(1, -1))}</code>`
  : esc(p).replace(/\{line (\d+)\}/g, '<button class="in" data-do="light" data-line="$1">line $1</button>')
    .replace(/\{lesson (\d+)\}/g, '<a href="#lesson/$1">lesson $1</a>')
    .replace(/\{([^}|]+)(?:\|([^}]+))?\}/g, (_, w, shown) => `<button class="w" data-do="word" data-w="${w}">${shown ?? w}</button>`)
    .replace(/\*([^*]+)\*/g, '<b>$1</b>')).join('')
export const plainProse = s => s.replace(/\{([^}|]+)(?:\|([^}]+))?\}/g, (_, w, t) => t ?? w).replace(/[`*]/g, '')

/** A spec as numbered lines. */
export const listing = (text, { from = 1, mark = {} } = {}) => text.split('\n').map((l, i) => `<div class="ln${mark[i + from] ? ' ' + mark[i + from] : ''}"><b>${i + from}</b><span>${code(bare(l))}</span></div>`).join('')
