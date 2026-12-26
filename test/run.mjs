// The test program. Everything runs inside it: no other program, no network, no waiting.
//   node test/run.mjs [PART…] [--only WORDS]     the parts are the names below; without one it runs them all
import path from 'node:path'
import { availableParallelism } from 'node:os'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'

export const PARTS = ['work', 'course', 'checker']
const checksOf = async (parts, only) => (await Promise.all(parts.map(async p => (await import(`./${p}.mjs`)).default()))).flat().filter(([name]) => !only || name.includes(only))

if (isMainThread) {
  const args = process.argv.slice(2), i = args.indexOf('--only'), only = i < 0 ? null : args.splice(i, 2)[1], parts = args.length ? args : PARTS, began = performance.now()
  if (parts.some(p => !PARTS.includes(p))) { console.error(`I know these parts: ${PARTS.join(', ')}.`); process.exit(2) }
  // each thread takes the next check that nobody has, and says which one it has begun
  const threads = only ? 1 : Math.min(4, availableParallelism()), next = new SharedArrayBuffer(4), bad = [], slow = []
  let done = 0
  await Promise.all(Array.from({ length: threads }, () => new Promise(end => {
    const w = new Worker(import.meta.filename, { workerData: { parts, only, next }, resourceLimits: { stackSizeMb: 4 } })
    w.on('message', m => { done += m.done; bad.push(...m.bad); slow.push(...m.slow) })
    w.on('error', x => bad.push(`a thread stopped: ${x.stack}`)); w.on('exit', end)
  })))
  if (process.env.SLOW) console.log(slow.sort((a, b) => b[1] - a[1]).slice(0, +process.env.SLOW).map(([n, ms]) => `${Math.round(ms)} ms  ${n}`).join('\n'))
  bad.sort().slice(0, 40).forEach(b => console.log(`WRONG  ${b}`))
  if (!done) bad.push('nothing')
  console.log(`${parts.join(', ')}: ${done} checks, ${bad.length} wrong, ${((performance.now() - began) / 1000).toFixed(2)} s`)
  process.exitCode = bad.length ? 1 : 0
} else {
  const { parts, only, next } = workerData, checks = await checksOf(parts, only), at = new Int32Array(next), bad = [], slow = []
  let done = 0
  for (let i; (i = Atomics.add(at, 0, 1)) < checks.length; done++) {
    const [name, f] = checks[i], t = performance.now()
    try { await f() } catch (x) { bad.push(`${name}: ${x.constructor === Error ? x.message : x.stack}`) }
    if (performance.now() - t > 100) slow.push([name, performance.now() - t])
  }
  parentPort.postMessage({ done, bad, slow })
}
