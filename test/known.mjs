// The page's checker against TLC's own answers, kept from an earlier run, so this takes seconds and needs no Java.
//   node test/known.mjs [--first]           compare; with --first it stops at the first difference
//   node test/known.mjs --save FIRST MANY   ask TLC for the answers again, after a change to test/grow.mjs
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { growSpec } from './grow.mjs'
import { judge, tell } from './judge.mjs'
import { ours, rest } from './ours.mjs'

const FILE = path.join(import.meta.dirname, 'known.json')
const grown = createHash('sha256').update(fs.readFileSync(path.join(import.meta.dirname, 'grow.mjs'))).digest('hex').slice(0, 12)

if (process.argv[2] === '--save') {
  const { tlc, warm, pool } = await import('./tlc.mjs'), [first, many] = process.argv.slice(3).map(Number), answers = {}
  warm()
  await pool(Array.from({ length: many }, (_, i) => first + i), 5, async seed => {
    const { files, root, settings } = growSpec(seed), b = await tlc(files, root, settings, { seconds: 40, memory: 200, keep: false })
    if (!['unfinished', 'refused'].includes(b.verdict)) answers[seed] = [b.verdict, b.kind, b.states, b.long, b.depth]
  })
  const lines = Object.entries(answers).map(([seed, a]) => `"${seed}":${JSON.stringify(a)}`)
  fs.writeFileSync(FILE, `{"grown":"${grown}","answers":{\n${lines.join(',\n')}\n}}\n`)
  console.log(`${lines.length} answers from TLC saved`)
} else {
  const kept = JSON.parse(fs.readFileSync(FILE, 'utf8'))
  if (kept.grown !== grown) { console.log('test/grow.mjs has changed, so these answers belong to other specs. Run this with --save.'); process.exit(1) }
  const tally = {}
  for (const [seed, [verdict, kind, states, long, depth]] of Object.entries(kept.answers)) {
    const { files, root, settings } = growSpec(+seed), theirs = { verdict, kind, states, long, depth }
    const mine = await ours(files, root, settings, { most: 20000, seconds: 20 }), sort = judge(mine, theirs)
    tally[sort] = (tally[sort] ?? 0) + 1
    if (sort === 'DIFFERENT') { process.exitCode = 1; if (tally[sort] < 4) console.log(sort + tell({ id: `seed ${seed}`, ours: mine, theirs })); if (process.argv[2] === '--first') break }
  }
  rest()
  console.log(`${Object.keys(kept.answers).length} answers from TLC: ${Object.entries(tally).map(([k, n]) => `${n} ${k}`).join(', ')}`)
}
