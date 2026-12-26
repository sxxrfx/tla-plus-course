// Loaded before a test by test/broken.mjs: puts one deliberate mistake into the checker, in memory only.
import { registerHooks } from 'node:module'
import { FAULTS } from './faults.mjs'

const fault = FAULTS[process.env.FAULT]
if (fault) registerHooks({
  load(url, context, next) {
    const r = next(url, context)
    if (!url.endsWith('/checker/' + fault.file)) return r
    const text = String(r.source)
    if (text.split(fault.from).length !== 2) throw new Error(`the line to break isn’t in ${fault.file} exactly once: ${fault.from}`)
    return { ...r, source: text.replace(fault.from, () => fault.to) }
  },
})
