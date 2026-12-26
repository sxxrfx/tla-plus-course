// The bench: a drawing, a spec and a run, always in the same state. Every move is worked out by the checker.
import { $, $$, code, esc, prose, count } from './show.js'
import { bare, filesOf, gloss, places } from './text.js'
import { answer, graph } from '../checker/graph.js'
import { tell } from './judge.js'
import { paint, paper } from './draw.js'
import { DRAWINGS } from './drawings.js'

const timers = new Set()
export const stopAll = () => { timers.forEach(clearInterval); timers.clear() }
const calm = () => document.documentElement.classList.contains('still')

/** "Look(Ada)" in the lesson's own words. */
export function named(spec, step) {
  if (!step) return 'Start'
  const [, name, args = ''] = /^(\w+)(?:\((.*)\))?$/s.exec(step) ?? [, step], t = spec.labels[name]
  return t ? t.replace(/\$(\d)/g, (_, n) => args.split(', ')[n - 1] ?? '').replace(/\$([a-z]+)/g, (_, part) => new RegExp(part + ' \\|-> "?([^",\\]]*)').exec(args)?.[1] ?? '') : step
}

export function drawing(host, name) {
  const d = DRAWINGS[name]
  if (!d) return null
  host.innerHTML = paper(d)
  const svg = $('svg', host)
  return { svg, draw(see, step, bad, more) { try { paint(svg, d.draw(see, step ?? '', !!bad, more ?? {})); host.hidden = false } catch { host.hidden = true } } }
}

// which lines of a spec the bench shows: all definitions, or the ones it is asked for
function linesOf(spec, only) {
  const lines = spec.text.split('\n'), where = places(spec.text)
  const keep = only ? new Set(only.split(',').flatMap(n => { const [a, b] = where[n] ?? [0, -1]; return Array.from({ length: b - a + 1 }, (_, i) => a + i) })) : null
  const out = []
  lines.forEach((l, i) => {
    if (keep ? !keep.has(i + 1) : !bare(l).trim() || /^(EXTENDS|VARIABLES?|CONSTANTS?|vars) ?/.test(l)) return
    out.push({ n: i + 1, text: bare(l), says: gloss(l), gap: out.length > 0 && !!lines[i - 1]?.trim() === false })
  })
  return out
}

/**
 * o: { spec, draw, run, code, words, hello, bad, good, end } from the lesson, or { trace, loop, names } for a run that is known.
 * With run=check the bench shows the bad run the checker found. With run=A;B it plays those steps. Otherwise, and when there is no bad run, the reader moves.
 */
export function bench(host, lesson, o) {
  const spec = lesson.specs[o.spec], files = o.trace ? null : filesOf(lesson, o.spec), where = places(spec.text), wanted = !!o.found
  const wants = DRAWINGS[o.draw]?.wants, g = o.trace ? null : graph(...files, { wants }), names = o.names ?? g.names
  const lines = o.trace || o.code === 'none' ? [] : linesOf(spec, o.code), promise = g?.promises[0]
  let hist, played = !!o.run, i = 0, loop = null, kind = null, lit = null, note = null, timer = 0

  const pic = !!DRAWINGS[o.draw]
  host.innerHTML = `<div class="top2${pic && lines.length ? '' : ' one'}">${pic ? '<div class="draw"></div>' : ''}${lines.length ? `<div class="codebox"><div class="lines${o.words ? ' plain' : ''}">${o.words
    ? lines.filter(l => l.says).map(l => `<button class="ln" data-l="${l.n}"><span>${esc(l.says)}</span></button>`).join('')
    : lines.map(l => `<button class="ln${l.gap ? ' gap' : ''}" data-l="${l.n}"><b>${l.n}</b><span style="--in:${l.text.search(/\S|$/) + 4}ch">${code(l.text)}</span></button>`).join('')}</div>${o.words ? '' : '<p class="gloss"></p>'}</div>` : ''}</div>
    <div class="acts"></div><p class="say" role="status"></p><div class="run"></div><div class="ctl"></div>`
  const picture = pic ? drawing($('.draw', host), o.draw) : null

  const start = () => ({ ...g.states[g.starts[0]], g: g.starts[0], step: null, name: null })
  const move = (from, step) => ({ ...g.states[step.to], g: step.to, step: step.label, name: step.name })
  function reset() {
    i = 0; loop = kind = lit = note = null
    if (o.trace) { hist = o.trace; loop = o.loop ?? null; kind = o.kind; return }
    hist = [start()]
    if (o.run === 'check') { const r = found(answer(...files, { wants })); played = r.trace.length > 0; if (!played) note = [tell(r), 'good'] }
    else if (o.run) for (const label of o.run.split(';')) { const now = hist.at(-1), step = g.steps[now.g].find(s => s.label === label); if (!step) throw new Error(`${o.spec} can't do ${label}`); hist.push(move(now, step)) }
  }
  function found(r) {
    if (r.trace.length) { hist = r.trace.map(x => ({ ...x, g: g.states.findIndex(s => JSON.stringify(s.say) === JSON.stringify(x.say)) })); loop = r.loop ?? null; kind = r.kind }
    return r
  }
  const wrongAt = k => kind === 'run' ? false : g && hist[k].g >= 0 ? !!g.states[hist[k].g].bad || (!!kind && k === hist.length - 1) : k === hist.length - 1 && !!kind
  const range = name => where[name] ? lines.filter(l => l.n >= where[name][0] && l.n <= where[name][1]).map(l => l.n) : []
  const show = v => o.words ? String(v).replace(/"/g, '') : v

  function draw() {
    const now = hist[i], bad = wrongAt(i), ended = g && !loop && now.g >= 0 && !g.steps[now.g].length
    picture?.draw(now.see, now.step, bad && !wanted, { found: bad && wanted, name: now.name })
    if (lines.length) {
      const hot = lit ?? (now.name ? range(now.name) : range('Init')), red = bad && !wanted && !lit ? range(g.states[now.g]?.bad ?? promise?.name) : []
      for (const el of $$('.ln', host)) { const n = +el.dataset.l; el.classList.toggle('hot', hot.includes(n)); el.classList.toggle('wrong', red.includes(n)) }
      const p = $('.gloss', host); if (p) p.textContent = lines.filter(l => hot.includes(l.n) && l.says).map(l => l.says).join(' ')
    }
    if (g && !played) {
      const can = g.steps[now.g] ?? []
      $('.acts', host).innerHTML = g.actions.flatMap(a => {
        const to = can.filter(s => s.label === a.label), text = esc(named(spec, a.label))
        if (to.length < 2) return [`<button class="btn" data-a="${esc(a.label)}" aria-disabled="${!to.length || (bad && !wanted)}">${text}</button>`]
        return to.map((s, k) => `<button class="btn" data-a="${esc(a.label)}" data-n="${k}" aria-disabled="${bad && !wanted}">${text}: ${esc(names.filter(n => g.states[s.to].say[n] !== now.say[n]).map(n => `${n} = ${show(g.states[s.to].say[n])}`).join(', ') || 'no change')}</button>`)
      }).join('')
    }
    const last = i === hist.length - 1
    const [t, cls] = note ?? (bad ? [wanted ? `${o.found} That took ${count(i, 'step')}.` : kind === 'stuck' && last ? o.bad ?? 'No step is possible here, and the machine has not finished.' : o.bad ?? (promise ? `This state breaks ${promise.name}.` : ''), wanted ? 'good' : 'bad']
      : last && loop !== null ? [o.bad ?? (loop === hist.length - 1 ? 'From here on nothing happens, for ever.' : `From here the run goes back to state ${loop + 1}, again and again.`), 'bad']
        : i === 0 ? [o.hello ?? (played || o.trace ? 'This is the start.' : 'Choose a step.'), ''] : ended ? [o.end ?? 'No step is possible now.', '']
          : [o.good ?? (!promise || o.trace ? '' : wanted ? 'Not yet.' : promise.state ? `${promise.name} holds in this state.` : ''), ''])
    const p = $('.say', host); p.innerHTML = prose(t); p.className = 'say ' + cls
    $('.run', host).innerHTML = `<div aria-hidden="true"><span></span><span></span>${names.map(v => `<span class="v">${v}</span>`).join('')}</div>` + hist.map((h, k) => `<button data-k="${k}" class="${k > i ? 'later ' : ''}${wrongAt(k) && !wanted ? 'bad' : ''}"${k === i ? ' aria-current="step"' : ''}><span class="st">${esc(named(spec, h.step))}</span><span class="no">state ${k + 1}</span>${names.map(v => `<span class="v${k && h.say[v] !== hist[k - 1].say[v] ? ' ch' : ''}">${esc(show(h.say[v] ?? 'no value'))}</span>`).join('')}</button>`).join('')
      + (loop === null ? '' : `<div class="loop"><span>${loop === hist.length - 1 ? 'nothing more happens' : `back to state ${loop + 1}`}</span></div>`)
    const r = $('.run', host), cur = $('[aria-current]', r), lead = r.firstElementChild.offsetWidth
    if (cur.offsetLeft - lead < r.scrollLeft) r.scrollLeft = cur.offsetLeft - lead
    else if (cur.offsetLeft + cur.offsetWidth > r.scrollLeft + r.clientWidth) r.scrollLeft = cur.offsetLeft + cur.offsetWidth - r.clientWidth
    const c = (k, label, off) => `<button class="btn" data-c="${k}"${off ? ' disabled' : ''}>${label}</button>`, focus = document.activeElement?.dataset?.c
    $('.ctl', host).innerHTML = c('back', 'Back', !i) + c('next', 'Next step', last) + (hist.length > 2 ? c('play', timer ? 'Pause' : 'Play') : '') + c('again', 'Start again', !i && hist.length === 1) + (g && !played && g.promises.length + (kind ? 1 : 0) ? c('check', 'Check every state') : '') + (o.trace ? '' : c('open', 'Open in Practice'))
    if (focus && host.contains(document.activeElement) === false) $(`[data-c="${focus}"]`, host)?.focus({ preventScroll: true })
    o.onstate?.(now.say)
  }
  const pause = () => { clearInterval(timer); timers.delete(timer); timer = 0 }
  const to = k => { i = Math.max(0, Math.min(hist.length - 1, k)); lit = note = null; draw() }
  function take(label, n = 0) {
    const now = hist[i], step = g.steps[now.g].filter(s => s.label === label)[n]
    if (wrongAt(i) && !wanted) { note = ['The promise is broken, so this run is over. Go back, or start again.', 'bad']; return draw() }
    if (!step) {
      const at = g.refused[now.g][label], l = at && lines.find(l => l.n === at[0] - 1)
      if (l) lit = [l.n]
      note = [`“${named(spec, label)}” can’t happen now${l && !o.words ? `, because line ${l.n} is false` : ''}.`, 'no']
      return draw()
    }
    hist = [...hist.slice(0, i + 1), move(now, step)]; loop = kind = null; to(i + 1)
  }
  function play() {
    if (timer) { pause(); return draw() }
    if (i === hist.length - 1) to(0)
    timers.add(timer = setInterval(() => { if (!host.isConnected) return pause(); if (i + 1 >= hist.length - 1) pause(); to(i + 1) }, calm() ? 1500 : 1100)); draw()
  }
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || e.target.closest('[data-sym]')) return
    const d = b.dataset
    if (d.a) { pause(); take(d.a, +(d.n ?? 0)) }
    else if (d.l) { lit = [+d.l]; note = null; draw() }
    else if (d.k) { pause(); to(+d.k); $(`[data-k="${d.k}"]`, host).focus() }
    else if (d.c === 'back' || d.c === 'next') { pause(); to(i + (d.c === 'next' ? 1 : -1)) } else if (d.c === 'play') play()
    else if (d.c === 'again') { pause(); reset(); to(0) }
    else if (d.c === 'open') host.dispatchEvent(new CustomEvent('practice', { bubbles: true, detail: { spec, draw: o.draw } }))
    else if (d.c === 'check') { pause(); const r = found(answer(...files, { wants })); if (r.trace.length) i = 0; lit = null; note = [tell(r) + (r.trace.length ? ' Follow the run below.' : ''), r.verdict === 'holds' ? 'good' : wanted ? 'good' : 'bad']; draw() }
  })
  host.addEventListener('keydown', e => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!by || e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault(); const inRun = e.target.dataset?.k; pause(); to(i + by); if (inRun) $('[aria-current]', host).focus()
  })
  reset(); draw()
  return { host, to, light(n) { lit = [n]; note = null; draw() }, get i() { return i }, get length() { return hist.length } }
}

/** Every state a spec can be in, drawn side by side. The ones that break the promise are ringed. */
export function everyState(host, lesson, o) {
  const g = graph(...filesOf(lesson, o.spec)), d = DRAWINGS[o.draw]
  host.innerHTML = `<div class="states">${g.states.map((s, i) => `<div><div class="draw"></div><p>${g.names.map(n => `${n} ${s.say[n].replace(/"/g, '')}`).join(', ')}${s.bad ? `<br><span class="bad">${o.bad ?? 'must never happen'}</span>` : ''}</p></div>`).join('')}</div>`
  $$('.draw', host).forEach((el, i) => { const p = drawing(el, o.draw); p.draw(g.states[i].see, '', g.states[i].bad, { small: true }); if (d.crop) p.svg.setAttribute('viewBox', d.crop) })
}

/** Every complete run of a small spec, as rows of steps. */
export function everyRun(host, lesson, o) {
  const spec = lesson.specs[o.spec], g = graph(...filesOf(lesson, o.spec)), all = []
  const walk = (at, path) => { const next = g.steps[at]; if (!next.length || g.states[at].bad) all.push({ path, bad: g.states[at].bad }); else for (const s of next) walk(s.to, [...path, s]) }
  g.starts.forEach(s => walk(s, []))
  host.innerHTML = `<div class="orders"><ol>${all.map((r, k) => `<li><button data-r="${k}" aria-pressed="false"><span class="toks">${r.path.map(s => `<i class="${/Ben/.test(s.label) ? 'b' : ''}">${esc(named(spec, s.label))}</i>`).join('')}</span><span class="out ${r.bad ? 'bad' : ''}">${esc(r.bad ? o.bad : o.good)}</span></button></li>`).join('')}</ol><div><div class="draw"></div><p role="status">Choose an order to play it.</p></div></div>`
  const p = drawing($('.draw', host), o.draw), first = g.states[g.starts[0]]
  p.draw(first.see, '', false)
  let timer = 0
  host.addEventListener('click', e => {
    const b = e.target.closest('[data-r]'); if (!b) return
    clearInterval(timer); timers.delete(timer)
    for (const x of $$('[data-r]', host)) x.setAttribute('aria-pressed', x === b)
    const { path, bad } = all[b.dataset.r]; let k = 0
    p.draw(first.see, '', false); $('p[role]', host).textContent = 'Start'
    timers.add(timer = setInterval(() => {
      const s = path[k++]
      if (s && host.isConnected) { p.draw(g.states[s.to].see, s.label, g.states[s.to].bad); $('p[role]', host).textContent = named(spec, s.label) }
      else { clearInterval(timer); timers.delete(timer); $('p[role]', host).textContent = bad ? o.bad : o.good }
    }, 900))
  })
}
