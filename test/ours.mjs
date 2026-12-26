// Runs the page's checker on its own thread, so a spec that takes too long can be stopped.
import { Worker, isMainThread, parentPort } from 'node:worker_threads'
import { check } from '../checker/run.js'

if (!isMainThread) parentPort.on('message', ({ files, root, settings, most }) => {
  const t = performance.now()
  let r
  try { r = check(files, root, settings, { most }) } catch (x) { r = { verdict: 'crash', message: x.stack, states: 0, trace: [] } }
  // the chart of the page: every state is counted once, and no step from the start is left out
  if (r.levels && (r.levels.length !== r.depth || r.levels.some(n => !n) || r.levels.reduce((a, b) => a + b, 0) !== r.states)) r = { verdict: 'crash', message: `${r.states} states, ${r.depth} deep, but by steps ${r.levels}`, states: 0, trace: [] }
  parentPort.postMessage({ ms: performance.now() - t, verdict: r.verdict, kind: r.kind, name: r.name, states: r.states, made: r.made, depth: r.depth, message: r.message, at: r.at, module: r.module, unsupported: r.unsupported, long: r.trace.length, loop: r.loop })
})

const idle = []
export async function ours(files, root, settings, { most = 60000, seconds = 30 } = {}) {
  const w = idle.pop() ?? new Worker(import.meta.filename)
  return new Promise((done, fail) => {
    const timer = setTimeout(() => { w.terminate(); done({ verdict: 'unfinished', message: `stopped after ${seconds} seconds`, states: 0, long: 0, ms: seconds * 1000 }) }, seconds * 1000)
    w.once('error', fail)
    w.once('message', r => { clearTimeout(timer); w.removeAllListeners('error'); idle.push(w); done(r) })
    w.postMessage({ files, root, settings, most })
  })
}
export const rest = () => idle.splice(0).forEach(w => w.terminate())
