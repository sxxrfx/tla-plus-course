// One drawing for each machine. draw(state, step, bad, more) gives the things on the paper; see draw.js.
import { box, card, dot, letter, line, person, ring, say, shape, water } from './draw.js'

const floor = line('floor', 'M0 260H460')
const PEOPLE = ['Ada', 'Ben', 'Cem']

export const DRAWINGS = {
  door: {
    name: 'A door in its frame, with a bolt', crop: '110 10 260 262',
    draw: ({ door, bolt }, step, bad, { small }) => {
      const open = door === 'open', x = open ? -112 : 0
      return [floor, box('frame', 136, 26, 168, 234), box('hole', 150, 40, 140, 220, 'deep'), box('slot', 290, 138, 14, 20, 'deep'),
        ['leaf', 'g', { class: 'leaf' + (open ? ' open' : '') }, [['rect', { x: 0, y: 40, width: 140, height: 220, class: 'solid' }], ['rect', { x: 18, y: 58, width: 104, height: 62, class: 'thin' }], ['rect', { x: 18, y: 176, width: 104, height: 66, class: 'thin' }]], 150, 0],
        box('bolt', (open ? 134 : 262) + (bolt === 'out' ? 22 : 0), 142, 28, 12, 'metal'), box('case', open ? 116 : 244, 134, 40, 28), dot('knob', open ? 130 : 258, 148, 6, 'metal'),
        ring('ring', open ? 140 : 256, 150, 60, 34, bad),
        !small && [line('lead', 'M80 90H150M340 148H304', 'lead'), say('n1', 76, 86, 'door', '', 'end'), say('vd', 76, 104, door, 'val', 'end'), say('n2', 346, 144, 'bolt', '', 'start'), say('vb', 346, 162, bolt, 'val', 'start')]]
    },
  },
  lift: {
    name: 'A lift in its shaft', w: 140, h: 150,
    draw: ({ move, doors }) => {
      const y = move === 'moving' ? 14 : 40
      return [line('shaft', 'M30 0V150M110 0V150M0 110H30M110 110H140'), box('cab', 36, y, 68, 70, 'deep'), shape('one', 'M57 70V56a11 11 0 0 1 26 0v14zM62 32a8 8 0 1 0 16 0a8 8 0 1 0-16 0', 0, y, 'solid', doors === 'open'),
        box('l', 36, y, doors === 'open' ? 9 : 34, 70), box('r', doors === 'open' ? 95 : 70, y, doors === 'open' ? 9 : 34, 70), shape('up', 'M122 74V34M115 43l7 -9 7 9', 0, 0, 'line', move === 'moving')]
    },
  },
  lamp: {
    name: 'Three switches and one lamp', wants: ['Lamp'],
    draw: ({ a, b, c, Lamp }, step, bad) => [floor, line('wire', 'M110 200V160H350V200M230 200V96'),
      [['a', a, 110], ['b', b, 230], ['c', c, 350]].map(([k, on, x]) => [box('p' + k, x - 24, 190, 48, 60), box('s' + k, x - 12, on ? 196 : 222, 24, 22, on ? 'lit' : 'metal'), say('t' + k, x, 284, k, 'name'), say('v' + k, x + 34, 224, on ? 'on' : 'off', '', 'start')]),
      dot('glow', 230, 62, 46, 'glow', Lamp), dot('bulb', 230, 62, 26, Lamp ? 'lit' : 'solid'), shape('neck', 'M218 88h24v12h-24z', 0, 0, 'metal'), ring('ring', 230, 62, 62, 48, bad)],
  },
  cutter: {
    name: 'A paper cutter with two buttons', wants: ['Down'],
    draw: ({ left, right, Down }, step, bad) => [box('table', 90, 200, 280, 20), shape('legs', 'M110 220V260M350 220V260', 0, 0, 'line'), floor, box('sheet', 170, 192, 120, 8, 'water'),
      box('blade', 180, Down ? 128 : 56, 100, 64, 'metal'), shape('rail', 'M170 30V200M290 30V200', 0, 0, 'line'),
      box('bl', 104, 184, 40, 16, left ? 'lit' : 'solid'), box('br', 316, 184, 40, 16, right ? 'lit' : 'solid'),
      shape('hl', 'M0 0v-34a9 9 0 0 1 18 0v34z', left ? 115 : 202, left ? 184 : 192, 'hand'), shape('hr', 'M0 0v-34a9 9 0 0 1 18 0v34z', right ? 327 : 242, right ? 184 : 192, 'hand'),
      say('t1', 124, 284, 'left', 'name'), say('t2', 336, 284, 'right', 'name'), ring('ring', left ? 251 : 211, 170, 44, 36, bad)],
  },
  coats: {
    name: 'A coat rack with name tags',
    draw: ({ rack, count }, step, bad) => [floor, line('rail', 'M60 60H400M80 60V260M380 60V260'),
      PEOPLE.map((p, i) => { const on = rack.includes(p), x = 140 + i * 90; return [shape('h' + p, 'M0 0v14', x, 60, 'line'), shape('c' + p, 'M-12 0L-34 22L-26 84H26L34 22L12 0L0 10z', x, on ? 74 : 300, 'coat', on), card('t' + p, x, on ? 124 : 236, p, on ? 'on' : '')] }),
      count !== undefined && [card('paper', 410, 30, `paper: ${count}`, bad ? 'bad' : ''), ring('ring', 410, 30, 50, 24, bad)]],
  },
  party: {
    name: 'A party, seen from above', wants: ['Here'],
    draw: ({ came, left, Here }, step, bad) => [box('room', 140, 40, 200, 200, 'deep'), shape('gap', 'M140 120v40M340 120v40', 0, 0, 'open'), say('r', 240, 32, 'the party', 'name'), say('o', 66, 32, 'not yet here', 'name'), say('g', 402, 32, 'went home', 'name'),
      PEOPLE.map((p, i) => { const gone = left.includes(p), inn = came.includes(p); return card(p, gone ? 402 : inn ? 240 : 66, 84 + i * 56, p, Array.isArray(Here) && Here.includes(p) ? 'on' : '') }),
      say('h', 230, 284, Array.isArray(Here) ? `Here = {${Here.join(', ')}}` : '')],
  },
  basins: {
    name: 'Two taps over two basins',
    draw: ({ left, right }, step) => [floor, [['left', left, 130], ['right', right, 330]].map(([k, n, x]) => [
      line('t' + k, `M${x} 20h-40M${x} 20v24`, 'pipe'), shape('s' + k, 'M0 0V160', x, 48, 'stream' + (step === 'Fill' + (k === 'left' ? 'Left' : 'Right') ? ' flow' : '')),
      water('w' + k, x - 60, 220, 120, 100, (typeof n === 'number' ? Math.max(0, Math.min(n, 2)) : 0) * .42),
      line('b' + k, `M${x - 66} 120L${x - 60} 220H${x + 60}L${x + 66} 120`), line('l' + k, `M${x - 30} 220v40M${x + 30} 220v40`), say('n' + k, x, 252, n ?? '?', 'val on'), say('m' + k, x, 284, k, 'name')])],
  },
  jugs: {
    name: 'Two jugs under a tap',
    draw: ({ small, big }, step, bad, { found }) => [line('ground', 'M20 260H440'), [1, 2, 3, 4, 5].map(n => [say('m' + n, 52, 264 - n * 40, n, '', 'end'), line('k' + n, `M58 ${260 - n * 40}h8`, 'thin')]), line('pipe', 'M20 14H290V28M150 14V28', 'pipe'),
      [['FillSmall', 'M150 30V256'], ['FillBig', 'M290 30V256'], ['EmptySmall', 'M150 262V300'], ['EmptyBig', 'M290 262V300'], ['SmallToBig', 'M190 134C220 20 270 20 290 70V256'], ['BigToSmall', 'M250 56C230 20 170 20 150 80V256']].map(([k, d]) => line(k, d, 'stream' + (step === k ? ' flow' : ''))),
      [['small', small, 110, 3], ['big', big, 250, 5]].map(([k, n, x, full]) => { const h = full * 40, top = 260 - h; return [box('g' + k, x, top, 80, h, 'glass'), water('w' + k, x + 2, 260, 76, h, (n ?? 0) / full), line('o' + k, `M${x - 6} ${top - 8}L${x} ${top}V260H${x + 80}V${top}L${x + 86} ${top - 8}`), say('v' + k, x + 40, 252 - (n ?? 0) * 40, n ?? '?', 'val on'), say('t' + k, x + 40, 284, k, 'name')] }),
      line('goal', 'M340 100H400', 'goal'), say('four', 404, 104, 4, '', 'start'), ring('ring', 290, 98, 58, 26, bad || found)],
  },
}
