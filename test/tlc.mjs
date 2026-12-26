// Runs the real TLC and reads its answer, so the page's checker can be held against it.
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const JAR = process.env.TLA_JAR ?? path.join(os.homedir(), '.cache/tla/tla2tools-1.7.4.jar')
const HERE = path.resolve(import.meta.dirname, '..')
export const WORK = path.join(HERE, 'work')
const CACHE = path.join(WORK, 'tlc')
const FAST = path.join(WORK, 'tlc.jsa')

export function warm() {
  fs.mkdirSync(CACHE, { recursive: true })
  if (fs.existsSync(FAST)) return
  const dir = fs.mkdtempSync(path.join(WORK, 'warm-'))
  fs.writeFileSync(path.join(dir, 'W.tla'), '---- MODULE W ----\nEXTENDS Integers, Sequences, FiniteSets, TLC\nVARIABLE x\nInit == x = 0\nNext == x\' = (x + 1) % 3\nSpec == Init /\\ [][Next]_x /\\ WF_x(Next)\nLive == <>(x = 2)\n====\n')
  fs.writeFileSync(path.join(dir, 'W.cfg'), 'SPECIFICATION Spec\nPROPERTY Live\n')
  spawnSync('java', [`-XX:ArchiveClassesAtExit=${FAST}`, '-XX:+UseSerialGC', '-XX:TieredStopAtLevel=1', '-Xmx300m', '-cp', JAR, 'tlc2.TLC', '-tool', '-workers', '1', '-metadir', path.join(dir, 'm'), 'W'], { cwd: dir })
  fs.rmSync(dir, { recursive: true })
}

// files: module name to text. Gives { verdict, kind, name, states, made, trace, long, log }
export async function tlc(files, root, settings, { seconds = 60, memory = 400, keep = true } = {}) {
  const hash = createHash('sha256').update(JSON.stringify([files, root, settings, seconds])).digest('hex').slice(0, 32)
  const kept = path.join(CACHE, hash)
  if (fs.existsSync(kept)) return read(fs.readFileSync(kept, 'utf8'))
  const dir = fs.mkdtempSync(path.join(WORK, 'run-'))
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(dir, name + '.tla'), text)
  fs.writeFileSync(path.join(dir, root + '.cfg'), settings)
  const log = await new Promise(done => {
    const args = [`-XX:SharedArchiveFile=${FAST}`, '-Xshare:auto', '-XX:+UseSerialGC', '-XX:TieredStopAtLevel=1', `-Xmx${memory}m`, `-Djava.io.tmpdir=${dir}`, '-Xss16m', '-cp', JAR, 'tlc2.TLC', '-tool', '-workers', '1', '-lncheck', 'final', '-metadir', path.join(dir, 'm'), root]
    const p = spawn('java', args, { cwd: dir })
    let out = '', late = false
    const timer = setTimeout(() => { late = true; p.kill('SIGKILL') }, seconds * 1000)
    p.stdout.on('data', d => { if (out.length < 5e6) out += d })
    p.stderr.on('data', d => { if (out.length < 5e6) out += d })
    p.on('close', () => { clearTimeout(timer); done(late ? out + '\nTOO LATE' : out) })
  })
  fs.rmSync(dir, { recursive: true })
  if (keep) fs.writeFileSync(kept, log)
  return read(log)
}

export function read(log) {
  const messages = [...log.matchAll(/@!@!@STARTMSG (\d+):(\d+) @!@!@\n([\s\S]*?)@!@!@ENDMSG \1 @!@!@/g)].map(m => ({ code: Number(m[1]), kind: Number(m[2]), text: m[3].trim() }))
  const has = c => messages.find(m => m.code === c)
  const trace = messages.filter(m => m.code === 2217).map(m => m.text)
  const last = messages.findLast(m => m.code === 2199)
  const nums = last && /([\d,]+) states generated.*?, ([\d,]+) distinct/.exec(last.text)
  const deep = /depth of the complete state graph search is (\d+)/.exec(log)
  const base = { depth: deep ? Number(deep[1]) : null, made: nums ? num(nums[1]) : null, states: nums ? num(nums[2]) : null, trace, log }
  const said = (verdict, kind, m) => ({ verdict, kind, name: m ? /(?:Invariant|property|Property) (\S+) (?:is|was|line)/.exec(m.text)?.[1] ?? null : null, message: m?.text ?? null, ...base, long: ['invariant', 'start'].includes(kind) && !trace.length && m.code !== 2230 ? 1 : trace.length })
  if (log.endsWith('TOO LATE')) return said('unfinished')
  if (has(2230) && !/^The (invariant|property) of .* is equal to FALSE/.test(has(2230).text)) return said('senseless', null, has(2230))
  for (const [code, kind] of [[2104, 'assume'], [2110, 'invariant'], [2107, 'invariant'], [2230, 'invariant'], [2112, 'step'], [2108, 'start'], [2114, 'stuck'], [2116, 'run']]) if (has(code)) return said('breaks', kind, has(code))
  const odd = [2213, 2214, 2115, 2236, 2280].map(has).find(Boolean) ?? messages.find(m => m.code === 1000 && /In evaluation, the identifier \S+ is either undefined/.test(m.text))
  if (odd) return said('refused', null, odd)
  if (has(2253)) return said('always', null, has(2253))   // TLC refuses to test what can't be false
  if (has(2118)) return said('empty')
  if (/Parsing or semantic analysis failed|Could not parse module|\*\*\* (Errors|Parse Error)|Lexical error/.test(log)) return said('unreadable', null, { text: log.slice(-1500) })
  const wrong = messages.find(m => m.kind === 1)
  if (wrong) return said('senseless', null, { text: messages.filter(m => m.kind === 1).map(m => m.code + ': ' + m.text).join('\n') })
  if (has(2193)) return said('holds')
  return said('senseless', null, { text: 'no answer: ' + log.slice(-800) })
}
const num = s => Number(s.replaceAll(',', ''))

export async function pool(jobs, size, work) {
  let next = 0
  await Promise.all(Array.from({ length: size }, async () => { while (next < jobs.length) { const i = next++; await work(jobs[i], i) } }))
}
