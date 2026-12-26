// The test program. Everything runs inside it: no other program, no network, no waiting.
//   node test/run.mjs [PART…] [--only WORDS]     the parts are the names below; without one it runs them all
import { availableParallelism } from 'node:os'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'

export const PARTS = ['work', 'course', 'checker', 'long']
const checksOf = async (parts, only) => (await Promise.all(parts.map(async p => (await import(`./${p}.mjs`)).default()))).flat().filter(([name]) => !only || name.includes(only))

/** Runs the checks of these parts. A planted fault ends it at the first check that notices. A check that needs longer than patience seconds counts as wrong. */
export async function runAll({ parts = PARTS, only = null, fault = null, threads = Math.min(4, availableParallelism()), patience = 300 } = {}) {
  // each thread takes the next check that nobody has, and says which one it is at
  const next = new SharedArrayBuffer(4), at = new Int32Array(new SharedArrayBuffer(4 * threads)), bad = [], slow = []
  let done = 0
  await Promise.all(Array.from({ length: threads }, (_, me) => new Promise(end => {
    const w = new Worker(import.meta.filename, { workerData: { parts, only, next, at, me, fault }, resourceLimits: { stackSizeMb: 4 } })
    let was = 0, since = performance.now()
    const watch = setInterval(async () => {
      const now = Atomics.load(at, me)
      if (now !== was) { was = now; since = performance.now(); return }
      if (performance.now() - since < patience * 1000) return
      clearInterval(watch); bad.push(`${(await checksOf(parts, only))[now - 1]?.[0] ?? 'reading the checks'}: no answer after ${patience} seconds`); w.terminate()
    }, 1000)
    w.on('message', m => { done += m.done; bad.push(...m.bad); slow.push(...m.slow) })
    w.on('error', x => bad.push(`a thread stopped: ${x.stack}`)); w.on('exit', () => { clearInterval(watch); end() })
  })))
  if (!done && !bad.length) bad.push('there was nothing to check')
  return { done, bad: bad.sort(), slow: slow.sort((a, b) => b[1] - a[1]) }
}

if (!isMainThread && workerData?.at) {
  const { parts, only, next, at, me, fault } = workerData, bad = [], slow = []
  if (fault) (await import('./plant.mjs')).plant(fault)
  const checks = await checksOf(parts, only), turn = new Int32Array(next)
  let done = 0
  for (let i; (i = Atomics.add(turn, 0, 1)) < checks.length; done++) {
    const [name, f] = checks[i], t = performance.now()
    Atomics.store(at, me, i + 1)
    try { await f() } catch (x) { bad.push(`${name}: ${x.constructor === Error ? x.message : x.stack}`) }
    if (performance.now() - t > 100) slow.push([name, performance.now() - t])
    if (fault && bad.length) Atomics.store(turn, 0, checks.length)
  }
  parentPort.postMessage({ done, bad, slow })
} else if (isMainThread && process.argv[1] === import.meta.filename) {
  const parts = process.argv.slice(2), i = parts.indexOf('--only'), only = i < 0 ? null : parts.splice(i, 2)[1], began = performance.now()
  if (parts.some(p => !PARTS.includes(p))) { console.error(`I know these parts: ${PARTS.join(', ')}.`); process.exit(2) }
  const { done, bad, slow } = await runAll({ parts: parts.length ? parts : PARTS, only, ...only && { threads: 1 } })
  if (process.env.SLOW) console.log(slow.slice(0, +process.env.SLOW).map(([n, ms]) => `${Math.round(ms)} ms  ${n}`).join('\n'))
  bad.slice(0, 40).forEach(b => console.log(`WRONG  ${b}`))
  console.log(`${(parts.length ? parts : PARTS).join(', ')}: ${done} checks, ${bad.length} wrong, ${((performance.now() - began) / 1000).toFixed(2)} s`)
  process.exitCode = bad.length ? 1 : 0
}
