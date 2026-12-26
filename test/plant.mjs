// Puts one deliberate mistake into a file, in memory only: whatever is read or loaded afterwards in this thread gets the text with the mistake.
//   FAULT='{"file":…,"from":…,"to":…}' node --import ./test/plant.mjs …     does the same for a whole program
import fs from 'node:fs'
import path from 'node:path'
import { registerHooks, syncBuiltinESMExports } from 'node:module'
import { pathToFileURL } from 'node:url'

export function plant({ file, from, to }) {
  const target = path.resolve(import.meta.dirname, '..', file), read = fs.readFileSync, before = read(target, 'utf8')
  if (before.split(from).length !== 2) throw new Error(`the line to break isn’t in ${file} exactly once: ${from}`)
  const after = before.replace(from, () => to)
  fs.readFileSync = (f, ...a) => { const t = read(f, ...a); return t === before && path.resolve(String(f)) === target ? after : t }
  syncBuiltinESMExports()
  registerHooks({ load(url, context, next) { const r = next(url, context); return url === pathToFileURL(target).href ? { ...r, source: after } : r } })
}
if (process.env.FAULT) plant(JSON.parse(process.env.FAULT))
