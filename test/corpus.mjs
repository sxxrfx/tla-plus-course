// Every spec of the course, through the page's checker and through TLC.
import fs from 'node:fs'
import path from 'node:path'
import { ours, rest } from './ours.mjs'
import { judge, tell } from './judge.mjs'
import { tlc, warm, pool } from './tlc.mjs'

const ROOT = path.resolve(import.meta.dirname, '../course/specs')

// settings whose name doesn't begin with the name of their module
const ROOTS = {}
const root = (module, names) => { for (const n of names.split(' ')) ROOTS[n] = module }
root('ScaleTwoPhase', 'Scale2 Scale3 Scale4 Scale5 Scale6 Scale7 Scale8 ScaleS2 ScaleS3 ScaleS4 ScaleS5 ScaleS6 ScaleS7 ScaleS8')
root('MCAB2', 'ab2empty ab2fair ab2refine ab2safety ab2string ab2wrong')
root('AB2H', 'ab2h'); root('MCAB2P', 'ab2p'); root('MCAB2Pw', 'ab2pw')
root('MCAB3', 'ab3fair ab3safety'); root('MCAB', 'abfair abnofair absafety abweak abwfnext')
root('ABNoAckBit', 'acknobit'); root('ABNoBit', 'rcvnobit')
root('MCABSpec', 'eq1 eq2 fair nofair one safety wfb wfb2')
root('SimpleProgram', 'sp-deadlock sp-fair sp-hack sp-nofair')
root('TwoPhaseBad', 'bad'); root('MCTwoPhase', 'implements nostutter typeok'); root('MCTrace', 'trace')

export function corpus() {
  const jobs = []
  for (const sub of ['.', 'ab', 'impl']) {
    const dir = path.join(ROOT, sub), names = fs.readdirSync(dir), files = {}
    for (const f of names) if (f.endsWith('.tla')) files[f.slice(0, -4)] = fs.readFileSync(path.join(dir, f), 'utf8')
    for (const f of names) if (f.endsWith('.cfg')) {
      const cfg = f.slice(0, -4)
      const root = ROOTS[cfg] ?? Object.keys(files).filter(m => cfg === m || cfg.startsWith(m)).sort((a, b) => b.length - a.length)[0]
      const id = sub === '.' ? cfg : sub + '/' + cfg, settings = fs.readFileSync(path.join(dir, f), 'utf8')
      jobs.push({ id, root, files, settings })
      if (/^SYMMETRY.*$/m.test(settings)) jobs.push({ id: id + ' without SYMMETRY', root, files, settings: settings.replace(/^SYMMETRY.*$/m, '') })
    }
  }
  return jobs
}

const needed = (files, root) => {
  const out = {}, add = n => { if (!files[n] || out[n]) return; out[n] = files[n]; for (const m of files[n].matchAll(/EXTENDS\s+([\w\s,]+?)\n(?=\S|\s*\n|\s*[A-Z\\-])|INSTANCE\s+(\w+)/g)) for (const x of (m[1] ?? m[2]).split(/[\s,]+/)) add(x) }
  add(root)
  return out
}

if (process.argv[1] === import.meta.filename) {
  const only = process.argv[2], jobs = corpus().filter(j => !only || j.id.includes(only)), rows = []
  warm()
  await pool(jobs, 4, async j => {
    const files = needed(j.files, j.root)
    const [mine, real] = await Promise.all([ours(files, j.root, j.settings, { most: 400000, seconds: 100 }), tlc(files, j.root, j.settings)])
    rows.push({ id: j.id, ours: mine, theirs: { ...real, log: undefined, trace: undefined } })
  })
  rest()
  rows.sort((a, b) => a.id < b.id ? -1 : 1)
  const sorted = Object.groupBy(rows, r => judge(r.ours, r.theirs))
  for (const [sort, list] of Object.entries(sorted)) {
    console.log(`${sort}: ${list.length}`)
    if (sort !== 'same') for (const r of list) console.log(tell(r))
  }
  fs.writeFileSync(path.resolve(import.meta.dirname, '../work/corpus.json'), JSON.stringify(rows, null, 1))
  if (sorted.DIFFERENT) process.exitCode = 1
}
