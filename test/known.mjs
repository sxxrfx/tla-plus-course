// The page's checker against TLC's own answers, kept from an earlier run, so this takes seconds and needs no Java.
//   node test/known.mjs [--first]           compare; with --first it stops at the first difference
//   node test/known.mjs --save FIRST MANY   ask TLC for these answers again, after a change to test/grow.mjs or test/deep.mjs
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { grow } from './deep.mjs'
import { judge, tell } from './judge.mjs'
import { ours, rest } from './ours.mjs'

const HERE = import.meta.dirname, FILES = ['known.json', 'known-deep.json'], kind = seed => seed < 1e6 ? 0 : 1
const print = createHash('sha256').update(fs.readFileSync(path.join(HERE, 'grow.mjs'))), grown = [print.copy().digest('hex').slice(0, 12), print.update(fs.readFileSync(path.join(HERE, 'deep.mjs'))).digest('hex').slice(0, 12)]

if (process.argv[2] === '--save') {
  const { tlc, warm, pool } = await import('./tlc.mjs'), [first, many] = process.argv.slice(3).map(Number), answers = {}
  warm()
  await pool(Array.from({ length: many }, (_, i) => first + i), 5, async seed => {
    const { files, root, settings } = grow(seed), b = await tlc(files, root, settings, { seconds: 40, memory: 200, keep: false })
    if (!['unfinished', 'refused'].includes(b.verdict)) answers[seed] = [b.verdict, b.kind, b.states, b.long, b.depth]
  })
  const lines = Object.entries(answers).map(([seed, a]) => `"${seed}":${JSON.stringify(a)}`)
  fs.writeFileSync(path.join(HERE, FILES[kind(first)]), `{"grown":"${grown[kind(first)]}","answers":{\n${lines.join(',\n')}\n}}\n`)
  console.log(`${lines.length} answers from TLC saved`)
} else {
  const answers = FILES.flatMap((f, i) => {
    const kept = JSON.parse(fs.readFileSync(path.join(HERE, f), 'utf8'))
    if (kept.grown !== grown[i]) { console.log(`The specs in ${f} are grown differently now, so its answers belong to other specs. Run this with --save.`); process.exit(1) }
    return Object.entries(kept.answers)
  }), tally = {}
  for (const [seed, [verdict, kind, states, long, depth]] of answers) {
    const { files, root, settings } = grow(+seed), theirs = { verdict, kind, states, long, depth }
    const mine = await ours(files, root, settings, { most: 20000, seconds: 20 }), sort = judge(mine, theirs)
    tally[sort] = (tally[sort] ?? 0) + 1
    if (sort === 'DIFFERENT') { process.exitCode = 1; if (tally[sort] < 4) console.log(sort + tell({ id: `seed ${seed}`, ours: mine, theirs })); if (process.argv[2] === '--first') break }
  }
  rest()
  console.log(`${answers.length} answers from TLC: ${Object.entries(tally).map(([k, n]) => `${n} ${k}`).join(', ')}`)
}
