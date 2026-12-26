// The figures of the longer text, drawn from their data: graphs of states, letters between people, rows of states, regions and bars.
import { esc } from './show.js'

const wide = (t, size = 13, mono = false) => t.length * (mono ? 7.9 : 7) * size / 13
const words = (x, y, t, { cls = '', anchor = 'middle', gap = 17 } = {}) => { const rows = String(t).split('\n'); return `<text class="${cls}" text-anchor="${anchor}">${rows.map((r, i) => `<tspan x="${x}" y="${y + 4.5 + (i - (rows.length - 1) / 2) * gap}">${esc(r)}</tspan>`).join('')}</text>` }
const box = (x, y, w, h, tone = '', r = 4) => `<rect class="${tone || 'solid'}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`
const way = (d, tone = '', dash = false) => `<path class="e ${tone}${dash ? ' dash' : ''}" d="${d}" marker-end="url(#tip${tone === 'bad' || tone === 'good' ? '-' + tone : ''})"/>`
const tips = '<defs>' + ['', '-bad', '-good'].map(t => `<marker id="tip${t}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" style="fill:var(${{ '': '--ink-2', '-bad': '--red', '-good': '--ok' }[t]});stroke:none"/></marker>`).join('') + '</defs>'
const edge = (b, hw, hh, tx, ty) => { const dx = tx - b.x, dy = ty - b.y, s = Math.min(dx ? hw / Math.abs(dx) : 1e9, dy ? hh / Math.abs(dy) : 1e9); return dx || dy ? [b.x + dx * s, b.y + dy * s] : [b.x, b.y] }

const KIND = {
  graph({ nodes, edges, width, height, mono, plates = [], notes = [] }) {
    const at = Object.fromEntries(Object.entries(nodes).map(([k, [x, y, t, tone]]) => { const rows = t.split('\n'); return [k, { x, y, t, tone, hw: Math.max(...rows.map(r => wide(r, 13, mono))) / 2 + 12, hh: rows.length * 8.5 + 8 }] })), all = Object.values(at)
    const paths = [], labels = []
    for (const [a, b, t = '', o = {}] of edges) {
      const A = at[a], B = at[b]; let lx, ly
      if (a === b) { const { x, y, hh } = A; paths.push(way(`M${x - 14} ${y - hh}C${x - 34} ${y - hh - 34} ${x + 34} ${y - hh - 34} ${x + 14} ${y - hh}`, o.tone, o.dash)); lx = x; ly = y - hh - 36 } else {
        const dx = B.x - A.x, dy = B.y - A.y, far = Math.hypot(dx, dy) || 1, bend = o.bend ?? 0
        let cx = (A.x + B.x) / 2 - dy / far * bend, cy = (A.y + B.y) / 2 + dx / far * bend
        const [x1, y1] = edge(A, A.hw + 1, A.hh + 1, cx, cy), [x2, y2] = edge(B, B.hw + 3, B.hh + 3, cx, cy)
        if (!bend) { cx = (x1 + x2) / 2; cy = (y1 + y2) / 2 }
        paths.push(way(`M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`, o.tone, o.dash)); lx = (x1 + 2 * cx + x2) / 4; ly = (y1 + 2 * cy + y2) / 4
      }
      if (t) labels.push(words(lx + (o.lx ?? 0), ly + (o.ly ?? 0), t, { cls: 'lab', gap: 15 }))
    }
    return [width ?? Math.max(...all.map(b => b.x + b.hw)) + 14, height ?? Math.max(...all.map(b => b.y + b.hh)) + 14,
      plates.map(([x, y, w, h, t, tone]) => box(x, y, w, h, tone) + words(x + 10, y + 14, t, { anchor: 'start', cls: 'lab' })).join('') + paths.join('') + `<g class="${mono ? 'mono' : ''}">${all.map(b => box(b.x - b.hw, b.y - b.hh, b.hw * 2, b.hh * 2, b.tone) + words(b.x, b.y, b.t)).join('')}</g>` + labels.join('') + notes.map(([x, y, t]) => words(x, y, t, { anchor: 'start', cls: 'lab' })).join('')]
  },
  sequence({ actors, msgs, gap, step = 44 }) {
    const n = actors.length, g = gap ?? Math.min(180, 580 / Math.max(1, n - 1)), x0 = n > 1 ? 60 : 260, x = Object.fromEntries(actors.map((a, i) => [a, x0 + i * g])), w = x0 * 2 + (n - 1) * g, h = 68 + step * msgs.length
    const rows = msgs.map((m, i) => {
      const y = 48 + step * (i + .5), o = typeof m[3] === 'object' ? m[3] : {}
      if (m[0] === 'note') { const hw = wide(m[2], 12) / 2 + 8, c = Math.max(hw + 2, Math.min(w - hw - 2, x[m[1]])); return box(c - hw, y - 12, hw * 2, 24, typeof m[3] === 'string' && m[3] || 'muted') + words(c, y, m[2], { cls: 'in' }) }
      const a = x[m[0]], b = x[m[1]], end = o.lost ? a + (b - a) * .62 : b - Math.sign(b - a) * 3
      return way(`M${a} ${y + 7}H${end}`, o.lost ? 'bad' : o.tone, o.dash || o.lost) + (o.lost ? `<path class="e bad" d="M${end - 6} ${y + 1}l12 12m0 -12l-12 12"/>` : '') + words((a + b) / 2, y - 6, m[2], { cls: 'lab' })
    })
    return [w, h, actors.map(a => `<path class="thin" d="M${x[a]} 40V${h - 8}"/>` + box(x[a] - wide(a) / 2 - 9, 14, wide(a) + 18, 26) + words(x[a], 27, a)).join('') + rows.join('')]
  },
  lanes({ rows, cols, cell, labelw = 110, rowh = 34 }) {
    const n = Math.max(...rows.map(r => r[1].length)), text = c => Array.isArray(c) ? c[0] : c, cw = cell ?? Math.max(46, 14 + Math.max(20, ...rows.flatMap(r => r[1].filter(Boolean).map(c => wide(text(c), 13, true))))), top = cols ? 26 : 4
    return [labelw + n * cw + 6, top + rows.length * rowh + 6, (cols ?? []).map((c, i) => words(labelw + (i + .5) * cw, 12, c, { cls: 'lab' })).join('') + rows.map(([name, cells], r) => words(6, top + (r + .5) * rowh, name, { anchor: 'start' })
      + cells.map((c, i) => c ? box(labelw + i * cw + 2, top + r * rowh + 3, cw - 4, rowh - 6, Array.isArray(c) ? c[1] : '', 3) + `<g class="mono">${words(labelw + (i + .5) * cw, top + (r + .5) * rowh, text(c))}</g>` : '').join('')).join('')]
  },
  regions({ boxes, notes = [], width = 680, height = 240 }) {
    return [width, height, boxes.map(([x, y, w, h, t, tone]) => box(x, y, w, h, tone, 8) + words(x + 10, y + 16, t ?? '', { anchor: 'start' })).join('') + notes.map(n => n.length === 5 ? way(`M${n[0]} ${n[1]}L${n[2]} ${n[3]}`) + words(n[0], n[1] + (n[3] < n[1] ? 12 : -10), n[4], { cls: 'lab' }) : words(n[0], n[1], n[2], { cls: 'lab' })).join('')]
  },
  bars({ xs, series, xlabel, width = 680, height = 300 }) {
    const top = Math.log10(Math.max(...series.flatMap(s => s[1]))), w = (width - 40) / xs.length, bw = w / series.length - 8, y = v => height - 46 - Math.log10(v) / top * (height - 90)
    return [width, height, xs.map((x, i) => words(20 + (i + .5) * w, height - 30, `${x}`) + series.map(([, vals, tone], k) => { const bx = 20 + i * w + 4 + k * (bw + 8); return box(bx, y(vals[i]), bw, height - 46 - y(vals[i]), tone, 2) + words(bx + bw / 2, y(vals[i]) - 9, vals[i].toLocaleString('en'), { cls: 'lab' }) }).join('')).join('') + words(width / 2, height - 10, xlabel, { cls: 'lab' }) + series.map(([name, , tone], k) => box(24, 10 + k * 20, 12, 12, tone, 2) + words(42, 16 + k * 20, name, { anchor: 'start', cls: 'lab' })).join('')]
  },
}
export function figure(f) {
  const [w, h, inside] = KIND[f.kind](f)
  return `<div class="draw fig"><svg viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" style="max-width:${Math.ceil(w)}px" role="img" aria-label="${esc(f.label)}">${tips}${inside}</svg></div>`
}
