// Every pair of operators, side by side without brackets: does the page's reader group them as the real parser does?
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { readExpression, INFIX, PREFIX, Unreadable } from '../checker/read.js'
import { JAR, WORK } from './tlc.mjs'

const NAMES = { '=': '=', '#': '/=', '\\cup': '\\union', '\\cap': '\\intersect', '~': '\\lnot', '/\\': '\\land', '\\/': '\\lor', '<=': '\\leq', '>=': '\\geq', '\\o': '\\o', '<=>': '\\equiv', "'": "'", '-': '-', '(+)': '\\oplus', '(-)': '\\ominus', '(.)': '\\odot', '(\\X)': '\\otimes', '(/)': '\\oslash' }
const infix = Object.keys(INFIX).filter(op => !['-+->', '\\cdot', '::='].includes(op)), prefix = Object.keys(PREFIX)
const KNOWN = '=> <=> ~> /\\ \\/ = # < > <= >= \\in \\notin \\subseteq @@ :> \\ \\cap \\cup .. + - % \\X * \\o \\div ^'.split(' ')
const own = infix.filter(op => !KNOWN.includes(op))
const lines = []
for (const x of infix) for (const y of infix) lines.push(`a ${x} b ${y} c`)
for (const x of prefix) for (const y of infix) lines.push(`${x} a ${y} b`, `a ${y} ${x} b`, `a ${y} ${x} b ${y} c`)
for (const x of prefix) for (const y of prefix) lines.push(`${x} ${y} a`)
for (const x of prefix) lines.push(`${x} a'`, `${x} f[a]`, `${x} f.g'`)
lines.push("f[a]'", "f'[a]", "f.g[a]'", "f[a].g", "a + b'", "a ^ b'", "f'.g")

const dir = fs.mkdtempSync(path.join(WORK, 'tree-'))
fs.writeFileSync(path.join(dir, 'lines.txt'), lines.join('\n') + '\n')
fs.writeFileSync(path.join(dir, 'head.txt'), `EXTENDS Integers, Sequences, TLC\nVARIABLES a, b, c, f\n${own.map(op => `x ${op} y == x`).join('\n')}`)
const run = spawnSync('java', ['-Xmx500m', `-Djava.io.tmpdir=${dir}`, '-cp', JAR, path.join(import.meta.dirname, 'Tree.java'), dir], { encoding: 'utf8', timeout: 300000, maxBuffer: 1e8 })
fs.rmSync(dir, { recursive: true })
const real = run.stdout.trim().split('\n')
if (real.length !== lines.length) { console.log(run.stderr.slice(0, 2000)); throw new Error(`the real parser answered ${real.length} of ${lines.length}`) }

const bare = op => NAMES[op] ?? op
const tree = n => {
  switch (n.t) {
    case 'name': return n.path[0].name
    case 'infix': return `${bare(n.op)}(${tree(n.a)},${tree(n.b)})`
    case 'prefix': return `${n.op === '-' ? '-.' : bare(n.op)}(${tree(n.a)})`
    case 'product': return `$CartesianProd(${n.parts.map(tree).join()})`
    case 'prime': return `'(${tree(n.a)})`
    case 'apply': return `$FcnApply(${tree(n.f)},${n.args.map(tree).join()})`
    case 'field': return `$RcdSelect(${tree(n.f)},${n.name})`
  }
  return '?' + n.t
}
let same = 0
const off = []
lines.forEach((line, i) => {
  let mine
  try { mine = tree(readExpression(line)) } catch (x) { if (!(x instanceof Unreadable)) throw x; mine = x.unsupported ? 'REFUSED' : 'REJECT' }
  if (mine === 'REFUSED') return
  if (mine === real[i]) same++; else off.push(`${line}   page: ${mine}   real: ${real[i]}`)
})
console.log(off.slice(0, 80).join('\n'))
console.log(`${lines.length} expressions, ${same} grouped the same, ${off.length} different, ${real.filter(r => r === 'REJECT').length} rejected by the real parser`)
if (off.length) process.exitCode = 1
