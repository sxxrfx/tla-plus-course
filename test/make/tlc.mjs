// Asks the real TLC, its parser and the PlusCal translator. Only test/ask.mjs does that, so the tests themselves need no Java.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const JAR = process.env.TLA_JAR ?? path.join(os.homedir(), '.cache/tla/tla2tools-1.7.4.jar')
export const ready = () => { if (!fs.existsSync(JAR)) throw new Error(`TLC isn’t here. I looked for ${JAR}. TLA_JAR can name another place.`) }

/** Runs Java in a folder of its own that is gone afterwards. work gets the folder and gives the arguments. */
async function java(files, args, { seconds = 60, memory = 400, after = () => null } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tla-course-ask-'))
  try {
    for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), text)
    const out = await new Promise((done, fail) => {
      const p = spawn('java', ['-XX:+UseSerialGC', '-XX:TieredStopAtLevel=1', '-Xshare:auto', `-Xmx${memory}m`, '-Xss16m', `-Djava.io.tmpdir=${dir}`, '-cp', JAR, ...args(dir)], { cwd: dir })
      let out = '', late = false
      const timer = setTimeout(() => { late = true; p.kill('SIGKILL') }, seconds * 1000), more = d => { if (out.length < 5e7) out += d }
      p.stdout.on('data', more); p.stderr.on('data', more); p.on('error', fail)
      p.on('close', () => { clearTimeout(timer); done(late ? out + '\nTOO LATE' : out) })
    })
    return { out, more: after(dir) }
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
}

export const tlc = async ({ files, root, settings }, limits) => read((await java({ ...Object.fromEntries(Object.entries(files).map(([n, t]) => [n + '.tla', t])), [root + '.cfg']: settings }, dir => ['tlc2.TLC', '-tool', '-workers', '1', '-lncheck', 'final', '-metadir', path.join(dir, 'm'), root], limits)).out)
/** How the real parser groups each line. */
export async function trees(lines, own) {
  const { out } = await java({ 'lines.txt': lines.join('\n') + '\n', 'head.txt': `EXTENDS Integers, Sequences, TLC\nVARIABLES a, b, c, f\n${own.map(op => `x ${op} y == x`).join('\n')}` }, dir => [path.join(import.meta.dirname, 'Tree.java'), dir], { seconds: 600, memory: 500 }), all = out.trim().split('\n')
  if (all.length !== lines.length) throw new Error(`the real parser answered ${all.length} of ${lines.length}: ${out.slice(0, 1000)}`)
  return all
}
export const translate = async ({ root, untranslated }) => (await java({ [root + '.tla']: untranslated }, () => ['pcal.trans', '-nocfg', root + '.tla'], { after: dir => fs.readFileSync(path.join(dir, root + '.tla'), 'utf8') })).more

/** What a log of TLC says: { verdict, kind, message, states, long, depth } */
export function read(log) {
  const messages = [...log.matchAll(/@!@!@STARTMSG (\d+):(\d+) @!@!@\n([\s\S]*?)@!@!@ENDMSG \1 @!@!@/g)].map(m => ({ code: +m[1], kind: +m[2], text: m[3].trim() })), has = c => messages.find(m => m.code === c), num = s => +s.replaceAll(',', '')
  const count = /generated.*?, ([\d,]+) distinct/.exec(messages.findLast(m => m.code === 2199)?.text), deep = /depth of the complete state graph search is (\d+)/.exec(log), steps = messages.filter(m => m.code === 2217).length
  const said = (verdict, kind = null, m = null) => ({ verdict, kind, message: m?.text ?? null, states: count ? num(count[1]) : null, depth: deep ? +deep[1] : null, long: ['invariant', 'start'].includes(kind) && !steps && m.code !== 2230 ? 1 : steps })
  if (log.endsWith('TOO LATE')) return said('unfinished')
  const never = has(2230)   // a promise with no variable in it: it is false, or it has no value
  if (never && !/^The (invariant|property) of .* is equal to FALSE/.test(never.text)) return said('senseless', null, never)
  for (const [code, kind] of [[2104, 'assume'], [2110, 'invariant'], [2107, 'invariant'], [2230, 'invariant'], [2112, 'step'], [2108, 'start'], [2114, 'stuck'], [2116, 'run']]) if (has(code)) return said('breaks', kind, has(code))
  const odd = [2213, 2214, 2115, 2236, 2280].map(has).find(Boolean) ?? messages.find(m => m.code === 1000 && /In evaluation, the identifier \S+ is either undefined/.test(m.text))
  if (odd) return said('refused', null, odd)
  if (has(2253)) return said('always', null, has(2253))   // TLC refuses to test what can't be false
  if (has(2118)) return said('empty')
  if (/Parsing or semantic analysis failed|Could not parse module|\*\*\* (Errors|Parse Error)|Lexical error/.test(log)) return said('unreadable', null, { text: log.slice(-1500) })
  const wrong = messages.find(m => m.kind === 1)
  if (!wrong && has(2193)) return said('holds')
  return said('senseless', null, wrong ?? { text: 'no answer: ' + log.slice(-800) })
}
