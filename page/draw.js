// Pen and paper. A drawing is a function from a state to a list of things, and the paper moves what is already there.
// A thing is [key, tag, attributes, words, x, y, shown, how tall].
const NS = 'http://www.w3.org/2000/svg'
export const line = (key, d, cls = 'line') => [key, 'path', { d, class: cls }]
export const box = (key, x, y, w, h, cls = 'solid', on = true) => [key, 'rect', { width: w, height: h, class: cls }, null, x, y, on]
export const dot = (key, x, y, r, cls = 'solid', on = true) => [key, 'circle', { r, class: cls }, null, x, y, on]
export const say = (key, x, y, t, cls = 'val', anchor = 'middle', on = true) => [key, 'text', { class: cls, 'text-anchor': anchor }, String(t), x, y, on]
export const shape = (key, d, x = 0, y = 0, cls = 'solid', on = true) => [key, 'path', { d, class: cls }, null, x, y, on]
/** A card with words on it. It keeps its key, so it slides to its new place. */
export const card = (key, x, y, t, cls = '', on = true, w = Math.max(28, String(t).length * 8 + 14)) => [key, 'g', { class: 'card ' + cls }, [['rect', { x: -w / 2, y: -13, width: w, height: 26 }], ['text', { y: 5, 'text-anchor': 'middle' }, String(t)]], x, y, on]
/** Water that rises from y to a part of its full height. */
export const water = (key, x, y, w, h, part) => [key, 'rect', { x: 0, y: -h, width: w, height: h, class: 'water' }, null, x, y, true, part]
/** An envelope, for messages. */
export const letter = (key, x, y, t = '', cls = '', on = true) => [key, 'g', { class: 'card letter ' + cls }, [['path', { d: 'M-19 -12H19V12H-19zM-19 -12L0 3L19 -12' }], ['text', { y: 27, 'text-anchor': 'middle' }, String(t)]], x, y, on]
/** Somebody, standing on y. */
export const person = (key, x, y, name, cls = '') => [key, 'g', { class: 'person ' + cls }, [['path', { d: 'M-22 0V-26a20 20 0 0 1 20-20h4a20 20 0 0 1 20 20V0z' }], ['circle', { cy: -62, r: 14 }], ['text', { y: 19, class: 'name', 'text-anchor': 'middle' }, name]], x, y]
/** The red ring of the teacher, drawn round what broke the promise. */
export const ring = (key, x, y, rx, ry, on) => [key, 'path', { class: 'ring' + (on ? ' on' : ''), pathLength: 1, d: `M${rx * .5} ${-ry * .98}C${-rx * .6} ${-ry * 1.35} ${-rx * 1.25} ${-ry * .4} ${-rx} ${ry * .3}C${-rx * .7} ${ry * 1.25} ${rx * .7} ${ry * 1.2} ${rx} ${ry * .2}C${rx * 1.2} ${-ry * .7} ${rx * .3} ${-ry * 1.3} ${-rx * .2} ${-ry * .95}` }, null, x, y]

function make(tag, attrs, inside) {
  const el = document.createElementNS(NS, tag)
  for (const k in attrs) el.setAttribute(k, attrs[k])
  if (Array.isArray(inside)) for (const x of inside) el.append(make(...x))
  else if (inside != null) el.textContent = inside
  return el
}

export const paper = ({ w = 460, h = 300, name }) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${name}"><rect class="squares" width="${w}" height="${h}" fill="url(#squares)"/></svg>`

export function paint(svg, things) {
  const known = svg.things ??= new Map(), left = new Set(known.keys())
  for (const t of flat(things)) {
    const [key, tag, attrs, inside, x, y, on = true, tall] = t
    left.delete(key)
    let k = known.get(key)
    const now = JSON.stringify([attrs, inside])
    if (!k) { k = { el: make(tag, attrs, inside), was: now }; svg.append(k.el); known.set(key, k) }
    else if (k.was !== now) {
      for (const a in attrs) k.el.setAttribute(a, attrs[a])
      if (Array.isArray(inside)) k.el.replaceChildren(...inside.map(x => make(...x)))
      else if (inside != null) k.el.textContent = inside
      k.was = now
    }
    if (x !== undefined) k.el.style.transform = `translate(${x}px,${y}px)` + (tall === undefined ? '' : ` scaleY(${tall})`)
    k.el.style.opacity = on ? '' : 0
  }
  for (const key of left) known.get(key).el.style.opacity = 0
}
const flat = list => list.flatMap(t => !t ? [] : typeof t[0] === 'string' && typeof t[1] === 'string' ? [t] : flat(t))
