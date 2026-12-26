// Thousands of small random specs, through the page's checker and through the real TLC.
//   node test/random.mjs FIRST HOW_MANY    from a million on they are machines (test/deep.mjs), from two million on functions with gaps (test/gaps.mjs)
import fs from 'node:fs'
import path from 'node:path'
import { grow } from './gaps.mjs'
import { ours, rest } from './ours.mjs'
import { judge, tell } from './judge.mjs'
import { tlc, warm, pool, WORK } from './tlc.mjs'

const first = Number(process.argv[2] ?? 1), many = Number(process.argv[3] ?? 200), at = performance.now()
warm()
const tally = {}, verdicts = {}, odd = []
await pool(Array.from({ length: many }, (_, i) => first + i), 5, async seed => {
  const { files, root, settings } = grow(seed)
  const [mine, real] = await Promise.all([ours(files, root, settings, { most: 20000, seconds: 20 }), tlc(files, root, settings, { seconds: 40, memory: 200, keep: false })])
  const sort = judge(mine, real), what = `${real.verdict} ${real.kind ?? ''}`.trim()
  tally[sort] = (tally[sort] ?? 0) + 1
  if (sort === 'same') verdicts[what] = (verdicts[what] ?? 0) + 1
  else odd.push({ sort, text: tell({ id: `seed ${seed}`, ours: mine, theirs: real }) })
})
rest()
odd.sort((a, b) => a.sort < b.sort ? -1 : 1)
for (const o of odd.filter(o => ['DIFFERENT', 'order'].includes(o.sort) || process.argv[4])) console.log(o.sort + o.text)
console.log(JSON.stringify({ first, many, tally, verdicts, seconds: Math.round((performance.now() - at) / 1000) }))
if (tally.DIFFERENT) process.exitCode = 1
