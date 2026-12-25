// Makes the course: dist/index.html, which is the whole course, and dist/longer.js, the older and longer text.
// Nothing is written until every check has passed, and then both files are put in place at once.
//   node tools/build.mjs            check, then build
//   node tools/build.mjs --look     build without the checks, into work/look, to see a change quickly
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import { deflateRawSync } from 'node:zlib'
import { openCourse, readFilms, readWords } from '../page/core.js'
import { homePage } from '../page/screens.js'

const HERE = path.resolve(import.meta.dirname, '..'), at = (...p) => path.join(HERE, ...p), read = (...p) => fs.readFileSync(at(...p), 'utf8')
const quick = process.argv.includes('--look'), OUT = quick ? at('work/look') : at('dist')
const fail = t => { console.error(t); process.exit(1) }

if (!quick) {
  const runs = [['test/cases.mjs'], ['test/lessons.mjs', '--quick'], ['test/page.mjs']].filter(([f]) => fs.existsSync(at(f)))
  const done = await Promise.allSettled(runs.map(a => promisify(execFile)(process.execPath, a, { cwd: HERE })))
  const bad = done.flatMap(d => d.status === 'rejected' ? [d.reason.stdout + d.reason.stderr] : [])
  if (bad.length) fail(`Nothing was built, because these checks failed:\n${bad.join('\n')}`)
}

// Joins the modules into one script. Each becomes a function that gives back what it exports, after the ones it needs.
function join(root) {
  const done = new Map(), out = []
  const visit = (file, path0) => {
    if (done.has(file)) return done.get(file)
    if (path0.includes(file)) fail(`These files need each other: ${[...path0, file].join(' → ')}`)
    const name = 'M' + done.size + '_' + path.basename(file, '.js'), names = []
    let s = fs.readFileSync(file, 'utf8')
    s = s.replace(/^import (.+) from '([^']+)'$/gm, (_, what, from) => {
      const m = from === 'texts' ? 'TEXTS_' : visit(path.resolve(path.dirname(file), from), [...path0, file])
      return `const ${what.startsWith('* as ') ? what.slice(5) : what.replace(/ as /g, ': ')} = ${m}`
    })
    s = s.replace(/^export (async function|function\*?|class|const) (.+)$/gm, (_, k, rest) => {
      if (k === 'const') { const m = /^([\w$]+) =/.exec(rest); if (!m) fail(`${file}: I can't join “export const ${rest.slice(0, 40)}”`); names.push(m[1]) }
      else names.push(/^\w+/.exec(rest)[0])
      return `${k} ${rest}`
    })
    if (/^(export|import) /m.test(s)) fail(`${file}: I can't join the line “${/^(export|import) .*/m.exec(s)[0]}”`)
    s = s.replace(/^\s*(\/\/|\/\*\*|\*\/|\* ).*\n/gm, '')
    out.push(`const ${name} = (() => {\n${s}\nreturn { ${names.join(', ')} }\n})()`)
    done.set(file, name)
    return name
  }
  visit(root, [])
  return out.join('\n')
}

const lessons = fs.readdirSync(at('course/lessons')).filter(f => /^\d+\.txt$/.test(f)).sort().map(f => read('course/lessons', f))
// the reader's page doesn't need the wrong answers that only the tests use
const forReader = t => t.replace(/^@wrong [\s\S]*?(?=^@)/gm, '').replace(/^@expect .*\n/gm, '')
const texts = { lessons: lessons.map(forReader), words: read('course/words.txt'), films: read('course/films.txt'), chapters: read('course/chapters.txt'), longer: {} }

// the older text: its pages without the twelve experiments that the benches replaced
const pages = {}
const cutLabs = html => {
  for (let i; (i = html.indexOf('<div class="lab"')) >= 0;) {
    const tag = /<(\/?)div\b[^>]*>/g; tag.lastIndex = i
    let deep = 0, m
    do { m = tag.exec(html); deep += m[1] ? -1 : 1 } while (deep)
    html = html.slice(0, i) + html.slice(tag.lastIndex)
  }
  return html.replace(/<form class="lab"[\s\S]*?<\/form>/g, '')
}
const LEVEL = { '●○○': 'easy', '●●○': 'middling', '●●●': 'hard' }
for (const { id, title } of JSON.parse(read('course/words/order.json'))) {
  const html = cutLabs(read('course/words', id + '.html'))
  pages[id] = { html: html.replace(/●●●|●●○|●○○/g, x => LEVEL[x]), figures: JSON.parse(read('course/words', id + '.figures.json')) }
  texts.longer[id] = [title]
  for (const [, p, meta, name] of html.matchAll(/<article class="problem" id="([^"]+)">\s*<p class="problem-meta">([\s\S]*?)<\/p>\s*<h2>([\s\S]*?)<\/h2>/g)) texts.longer[p] = [name, id, LEVEL[/[●○]{3}/.exec(meta)[0]], /class="domain">([^<]*)/.exec(meta)[1]]
}

// Seven bits in each character, which is a tenth smaller than base64. page/shell.html reads it back.
const HIGH = new Set([0, 10, 13, 39, 60, 92])
function pack(t) {
  let out = '', a = 0, n = 0
  const put = v => { out += String.fromCharCode(HIGH.has(v) ? v + 128 : v) }
  for (const byte of deflateRawSync(Buffer.from(t), { level: 9, memLevel: 9 })) { a = (a << 8 | byte) & 0x7fff; n += 8; while (n > 6) put(a >> (n -= 7) & 127) }
  if (n) put(a << 7 - n & 127)
  return out
}
const font = f => fs.readFileSync(at('page/fonts', f)).toString('base64')
const face = (f, style) => `@font-face{font-family:Stix;font-style:${style};font-display:swap;src:url(data:font/woff2;base64,${font(f)}) format("woff2")}`
const [first, later] = read('page/look.css').split('/* later */\n')
const small = css => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '')
const script = `const TEXTS_ = ${JSON.stringify(texts)}\n${join(at('page/app.js'))}`
const home = homePage(openCourse({ lessons, words: readWords(texts.words), films: readFilms(texts.films), chapters: texts.chapters.trim().split('\n') }, { getItem: () => null, setItem() { } }))
const put = { '%%LOOK%%': face('stix.woff2', 'normal') + face('stix-italic.woff2', 'italic') + small(first), '%%HOME%%': home.replace(/>\s+</g, '><'), '%%PACK%%': pack(small(later ?? '') + '\0' + script) }
const files = {
  'index.html': read('page/shell.html').replace(/%%\w+%%/g, k => put[k]),
  'longer.js': `longer('${pack(JSON.stringify(pages))}')\n`,
}

const fresh = OUT + '.new'
fs.rmSync(fresh, { recursive: true, force: true }); fs.mkdirSync(fresh, { recursive: true })
for (const [n, t] of Object.entries(files)) fs.writeFileSync(path.join(fresh, n), t)
fs.copyFileSync(at('LICENSE'), path.join(fresh, 'LICENSE'))
const old = OUT + '.old'
fs.rmSync(old, { recursive: true, force: true })
if (fs.existsSync(OUT)) fs.renameSync(OUT, old)
fs.renameSync(fresh, OUT)
fs.rmSync(old, { recursive: true, force: true })
console.log(Object.entries(files).map(([n, t]) => `${n} ${(Buffer.byteLength(t) / 1000).toFixed(1)} kB`).join(', '))
