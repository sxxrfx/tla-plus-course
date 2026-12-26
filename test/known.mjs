// The page's checker against TLC's own answers, kept from an earlier run, so this takes seconds and needs no Java.
//   node test/known.mjs [--first]           compare; with --first it stops at the first difference
//   node test/known.mjs --save FIRST MANY   ask TLC for these answers again, after a change to test/grow.mjs, deep.mjs or gaps.mjs
//   node test/known.mjs --save corners      the same after a change to test/corners.mjs
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { CORNERS } from './corners.mjs'
import { grow } from './gaps.mjs'
import { judge, tell } from './judge.mjs'
import { ours, rest } from './ours.mjs'

const file = f => path.join(import.meta.dirname, f), corners = Object.fromEntries(CORNERS.map(c => [c.id, c]))
const spec = id => corners[id] ?? grow(+id)
const print = (...files) => files.reduce((h, f) => h.update(fs.readFileSync(file(f))), createHash('sha256')).digest('hex').slice(0, 12)
const KEPT = { corners: ['known-corners.json', print('corners.mjs')], small: ['known.json', print('grow.mjs')], deep: ['known-deep.json', print('grow.mjs', 'deep.mjs')], gaps: ['known-gaps.json', print('grow.mjs', 'gaps.mjs')] }

if (process.argv[2] === '--save') {
  const { tlc, warm, pool } = await import('./tlc.mjs'), [first, many] = process.argv.slice(3), answers = {}
  const ids = first === 'corners' ? Object.keys(corners) : Array.from({ length: +many }, (_, i) => +first + i)
  warm()
  await pool(ids, 5, async id => {
    const { files, root, settings } = spec(id), b = await tlc(files, root, settings, { seconds: 40, memory: 200, keep: false })
    if (!['unfinished', 'refused'].includes(b.verdict)) answers[id] = [b.verdict, b.kind, b.states, b.long, b.depth]
  })
  const lines = ids.filter(id => answers[id]).map(id => `"${id}":${JSON.stringify(answers[id])}`), [name, grown] = KEPT[first === 'corners' ? first : first < 1e6 ? 'small' : first < 2e6 ? 'deep' : 'gaps']
  fs.writeFileSync(file(name), `{"grown":"${grown}","answers":{\n${lines.join(',\n')}\n}}\n`)
  console.log(`${lines.length} answers from TLC saved`)
} else {
  const answers = Object.values(KEPT).flatMap(([name, grown]) => {
    const kept = JSON.parse(fs.readFileSync(file(name), 'utf8'))
    if (kept.grown !== grown) { console.log(`The specs for ${name} have changed, so its answers belong to other specs. Run this with --save.`); process.exit(1) }
    return Object.entries(kept.answers)
  }), tally = {}
  for (const [id, [verdict, kind, states, long, depth]] of answers) {
    const { files, root, settings } = spec(id), theirs = { verdict, kind, states, long, depth }
    const mine = await ours(files, root, settings, { most: 20000, seconds: 20 }), sort = judge(mine, theirs)
    tally[sort] = (tally[sort] ?? 0) + 1
    if (sort === 'DIFFERENT') { process.exitCode = 1; if (tally[sort] < 4) console.log(sort + tell({ id: corners[id] ? id : `seed ${id}`, ours: mine, theirs })); if (process.argv[2] === '--first') break }
  }
  rest()
  console.log(`${answers.length} answers from TLC: ${Object.entries(tally).map(([k, n]) => `${n} ${k}`).join(', ')}`)
}
