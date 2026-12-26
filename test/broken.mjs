// A test that has never failed proves nothing. This breaks the checker on purpose, one mistake at a time, and asks whether the tests notice.
//   node test/broken.mjs [A B]    every mistake, or those from A to B, against the kept answers
//   node test/broken.mjs --tlc N  mistake number N against the real TLC, on 150 new random specs
import { spawn } from 'node:child_process'
import path from 'node:path'
import { FAULTS } from './faults.mjs'

const HERE = path.resolve(import.meta.dirname, '..')
// a broken checker may also never end, and that is noticed too: after ten times as long as the whole checker takes on this machine
const takes = {}
const run = (fault, ...args) => new Promise(done => {
  const p = spawn(process.execPath, ['--import', './test/fault.mjs', ...args], { cwd: HERE, env: { ...process.env, FAULT: fault } })
  let out = ''
  p.stdout.on('data', d => { out += d }); p.stderr.on('data', d => { out += d })
  const began = performance.now(), limit = fault === 'none' ? 300000 : Math.max(20000, 10 * takes[args])
  const timer = args[0] === 'test/random.mjs' ? null : setTimeout(() => { out += 'never ends'; p.kill('SIGKILL') }, limit)
  p.on('close', code => { clearTimeout(timer); if (fault === 'none') takes[args] = performance.now() - began; done({ failed: code !== 0, out }) })
})
const TESTS = [['cases', 'test/cases.mjs'], ['kept answers', 'test/known.mjs', '--first'], ['lessons', 'test/lessons.mjs', '--quick']]

if (process.argv[2] === '--tlc') {
  const n = Number(process.argv[3]), { out, failed } = await run(n, 'test/random.mjs', '1700000', '150')
  console.log(`${FAULTS[n].what}:\n${out}`)
  process.exit(failed ? 0 : 1)
}
for (const [name, ...args] of TESTS) { const r = await run('none', ...args); if (r.failed) { console.log(`${name} fails before anything is broken:\n${r.out}`); process.exit(1) } }
const told = [], [from = 0, to = FAULTS.length - 1] = process.argv.slice(2).map(Number), todo = [...FAULTS.keys()].slice(from, to + 1)
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let i; (i = todo.shift()) !== undefined;) {
    const by = []
    for (const [name, ...args] of TESTS) if (!by.length) {
      const r = await run(i, ...args)
      if (/isn’t in .* exactly once/.test(r.out)) { by.length = 0; by.push('NOT TRIED: ' + /the line to break.*/.exec(r.out)[0]); break }
      if (r.failed) by.push(name + (r.out.endsWith('never ends') ? ', which never ended' : ''))
    }
    told[i] = `${by.length && !by[0].startsWith('NOT') ? 'noticed' : 'MISSED '}  ${FAULTS[i].what}  (${by.join(', ') || 'by nothing'})`
  }
}))
const missed = told.filter(t => t?.startsWith('MISSED')).length
console.log(`${told.filter(Boolean).join('\n')}\n${told.filter(Boolean).length} mistakes, ${missed} missed`)
process.exitCode = missed ? 1 : 0
