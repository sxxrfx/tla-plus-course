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
  shaft: {
    name: 'A lift shaft with three floors',
    draw: ({ at, doors, lit }, step, bad, { small }) => {
      const y = 184 - at * 42, open = doors === 'open'
      return [box('shaft', 170, 14, 120, 256, 'deep'), [0, 1, 2].map(f => [box('slab' + f, 60, 270 - f * 84, 110, 8, 'metal'), say('f' + f, 72, 262 - f * 84, ['ground floor', 'floor 1', 'floor 2'][f], '', 'start'), Array.isArray(lit) && dot('b' + f, 152, 240 - f * 84, 7, lit.includes(f) ? 'lit' : 'solid')]), line('rope', 'M230 14V20', 'thin'),
        box('cab', 180, y, 100, 80), shape('one', 'M-14 0V-26a14 14 0 0 1 28 0V0zM-9 -50a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 230, y + 80, 'solid', open), box('l', 180, y, open ? 10 : 49, 80, 'metal'), box('r', open ? 270 : 231, y, open ? 10 : 49, 80, 'metal'),
        ring('ring', 230, y + 40, 72, 54, bad), !small && [say('n1', 320, 40, 'at', '', 'start'), say('v1', 320, 58, at, 'val', 'start'), doors && [say('n2', 320, 90, 'doors', '', 'start'), say('v2', 320, 108, doors, 'val', 'start')]]]
    },
  },
  rooms: {
    name: 'A house with six rooms',
    draw: ({ seen, todo }) => [[1, 2, 3, 4, 5, 6].map(r => { const x = 60 + (r - 1) % 3 * 115, y = r < 4 ? 30 : 145; return [box('r' + r, x, y, 110, 110, seen.includes(r) ? 'lit' : 'deep'), say('n' + r, x + 55, y + 60, r, seen.includes(r) ? 'val on' : 'val'), dot('t' + r, x + 92, y + 18, 7, 'metal', todo.includes(r))] }),
      [[168, 75, 9, 20], [105, 138, 20, 9], [220, 138, 20, 9], [168, 190, 9, 20], [335, 138, 20, 9], [55, 75, 9, 20]].map(([x, y, w, h], i) => box('d' + i, x, y, w, h, 'gap')), say('in', 48, 90, 'in', '', 'end')],
  },
  garage: {
    name: 'A car park with a sign',
    draw: ({ free, inside }, step, bad) => [line('ground', 'M20 262H440'), box('sign', 24, 40, 96, 92, 'solid'), line('post', 'M72 132V262'), say('s1', 72, 62, 'free', ''), say('s2', 72, 108, free, 'val huge'),
      [0, 1, 2].map(i => box('p' + i, 160 + i * 92, 40, 84, 116, 'deep')), [0, 1, 2, 3].map(i => shape('car' + i, 'M-30 12V0l10-4 8-14h26l10 14 8 4v12zM-20 12a7 7 0 1 0 14 0M8 12a7 7 0 1 0 14 0', i < inside ? i < 3 ? 202 + i * 92 : 300 : -60, i < 3 ? 120 : 230, i > 2 ? 'solid bad' : 'metal', i < inside)),
      say('n', 300, 174, `inside = ${inside}`), ring('ring', free + inside > 3 && inside < 4 ? 72 : 300, free + inside > 3 && inside < 4 ? 86 : 226, 58, 44, bad)],
  },
  corridor: {
    name: 'A narrow corridor between two rooms',
    draw: ({ ada, ben }, step, bad) => {
      const at = (p, first) => p === 0 ? first ? 26 : 70 : p === 6 ? first ? 390 : 434 : 78 + p * 51
      return [box('roomA', 2, 60, 98, 200, 'deep'), box('roomB', 360, 60, 98, 200, 'deep'), [1, 2, 3, 4, 5].map(i => [box('t' + i, 103 + (i - 1) * 51, 214, 49, 46, 'solid'), say('n' + i, 128 + (i - 1) * 51, 252, i, '')]), say('a', 51, 52, 'Ada’s room', ''), say('b', 409, 52, 'Ben’s room', ''),
        person('ada', at(ada, true), 214, 'Ada'), person('ben', at(ben, false), 214, 'Ben', 'b'), ring('ring', (at(ada, true) + at(ben, false)) / 2, 170, 62, 60, bad)]
    },
  },
  lockers: {
    name: 'Three people and two lockers', wants: ['Everyone', 'Shared'],
    draw: ({ keys, Everyone, Shared }) => [PEOPLE.map((p, i) => person(p, 90 + i * 140, 210, p)), [1, 2].map(l => { const x = 80 + (l - 1) * 180; return [box('l' + l, x, 14, 110, 60, 'metal'), say('n' + l, x + 55, 50, l, 'val on')] }),
      PEOPLE.flatMap((p, i) => [1, 2].map(l => { const on = keys.some(k => k[0] === p && k[1] === l); return shape('k' + p + l, `M${90 + i * 140} 130L${135 + (l - 1) * 180} 76`, 0, 0, 'key', on) })),
      typeof Everyone === 'boolean' && [say('e', 24, 262, `Everyone  ${Everyone ? 'TRUE' : 'FALSE'}`, 'val', 'start'), say('s', 24, 284, `Shared    ${Shared ? 'TRUE' : 'FALSE'}`, 'val', 'start')]],
  },
  bus: {
    name: 'A bus at a stop',
    draw: ({ bus, gone }, step, bad) => [floor, box('body', gone ? 190 : 130, 60, 260, 170, 'solid'), dot('w1', gone ? 250 : 190, 236, 22, 'metal'), dot('w2', gone ? 390 : 330, 236, 22, 'metal'), line('stop', 'M20 40V260', 'pipe'), say('sign', 34, 48, 'stop', '', 'start'),
      PEOPLE.map((p, i) => { const on = bus.includes(p); return card(p, on ? (gone ? 240 : 180) + i * 78 : 72, on ? 130 : 110 + i * 48, p, on ? 'on' : gone ? 'bad' : '') }), ring('ring', 72, 160, 56, 78, bad)],
  },
  boxes: {
    name: 'Three post boxes',
    draw: ({ box: b }, step, bad) => [PEOPLE.map((p, i) => { const x = 40 + i * 135; return [box('b' + p, x, 50, 110, 150), shape('s' + p, 'M20 26H90', x, 50, 'line'), say('t' + p, x + 55, 226, p, 'name'), say('n' + p, x + 55, 106, b[p] ?? '?', 'val'), [0, 1].map(k => ['e' + p + k, 'path', { d: 'M-34 -14H34V14H-34zM-34 -14L0 5L34 -14', class: 'solid' }, null, x + 55, 180 - k * 34, b[p] > k])] }), line('wall', 'M20 206H440', 'line'), ring('ring', 230, 130, 200, 90, bad)],
  },
  tickets: {
    name: 'Two buyers and one ticket on a hook',
    draw: ({ tickets, owners, saw = [] }, step, bad) => [floor, box('shop', 160, 30, 140, 116), line('hook', 'M230 30v22a8 8 0 1 0 8 8'), say('t', 230, 166, `tickets = ${tickets}`),
      [['Ada', 76], ['Ben', 384]].map(([p, x]) => [person(p, x, 260, p), ['note' + p, 'g', { class: 'card' }, [['rect', { x: -34, y: -16, width: 68, height: 32 }], ['text', { y: 5, 'text-anchor': 'middle' }, '1 left']], x, 150, saw.includes(p)]]),
      ['Ben', 'Ada'].map(p => { const has = owners.includes(p); return ['seat' + p, 'g', { class: 'card on' }, [['path', { d: 'M-30 -18H30V-6a6 6 0 0 0 0 12V18H-30V6a6 6 0 0 0 0-12z' }], ['text', { y: 5, 'text-anchor': 'middle' }, '12A']], has ? p === 'Ada' ? 76 : 384 : 230, has ? 232 : 88, has || tickets > 0] }), ring('r1', 76, 232, 46, 30, bad), ring('r2', 384, 232, 46, 30, bad && owners.length > 1)],
  },
  tank: {
    name: 'A tank room with one key',
    draw: ({ key, inside }, step, bad) => [floor, box('room', 152, 84, 156, 176, 'solid'), box('tank', 176, 94, 108, 44, 'deep'), water('w', 178, 137, 104, 30, 1), say('t', 230, 74, 'tank room', ''), box('door', 152, 176, 8, 84, 'metal'), dot('hook', 118, 112, 4, 'metal'), say('h', 118, 96, 'hook', ''),
      [['Ada', 62, 196], ['Ben', 398, 264]].map(([p, out, at]) => [person(p, inside.includes(p) ? at : out, 260, p)]),
      ['key', 'path', { d: 'M-18 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M-2 0H20V9M12 0V7', class: 'key' }, null, key === 'hook' ? 118 : (key === 'Ada' ? inside.includes('Ada') ? 196 : 62 : inside.includes('Ben') ? 264 : 398), key === 'hook' ? 130 : 222], ring('ring', 230, 214, 78, 66, bad)],
  },
  chute: {
    name: 'A chute that holds three parcels',
    draw: ({ n, chute, out }, step, bad) => {
      const parcel = (i, x, y, lost) => ['p' + i, 'g', { class: 'card' + (lost ? ' bad' : '') }, [['rect', { x: -21, y: -17, width: 42, height: 34 }], ['path', { d: 'M-21 -7H21', class: 'line' }], ['text', { y: 11, 'text-anchor': 'middle' }, i]], x, y]
      return [line('chute', 'M110 66V96L330 206H352', 'line'), line('side', 'M110 30L330 140H352V150', 'line'), box('bin', 344, 224, 110, 52, 'deep'), say('a', 50, 24, 'to send', ''), say('b', 399, 294, 'out', ''), say('c', 226, 252, `chute has ${chute.length}`),
        [1, 2, 3, 4, 5].map(i => { const at = chute.indexOf(i), gone = out.indexOf(i)
          if (at >= 0) return parcel(i, 306 - at * 62, 170 - at * 31)
          if (gone >= 0) return parcel(i, 364 + gone * 20, 246)
          return i > n ? parcel(i, 50, 44 + (i - n) * 38) : parcel(i, 60, 252, true) }).slice(0, Math.max(4, n)), ring('ring', 60, 252, 40, 34, bad)]
    },
  },
  recipe: {
    name: 'Two buyers, each with a recipe card and a bookmark',
    draw: ({ tickets, owners, pc }, step, bad) => [floor, box('shop', 180, 30, 100, 80), say('t', 230, 134, `tickets = ${tickets}`), [['Ada', 76], ['Ben', 384]].map(([p, x]) => {
      const at = pc[p], row = at === 'Done' ? 2 : at === 'Take' || at === 'GiveBack' ? 1 : 0
      return [person(p, x, 260, p), box('c' + p, x - 56, 24, 112, 112, 'solid'), [0, 1, 2].map(i => line('l' + p + i, `M${x - 40} ${52 + i * 34}H${x + 40}`, 'line')), card('m' + p, x, 46 + row * 34, at, 'on')]
    }), ['Ben', 'Ada'].map(p => { const has = owners.includes(p); return ['seat' + p, 'g', { class: 'card on' }, [['path', { d: 'M-30 -18H30V-6a6 6 0 0 0 0 12V18H-30V6a6 6 0 0 0 0-12z' }], ['text', { y: 5, 'text-anchor': 'middle' }, '12A']], has ? p === 'Ada' ? 76 : 384 : 230, has ? 232 : 70, has || tickets > 0] }), ring('r1', 76, 232, 46, 30, bad), ring('r2', 384, 232, 46, 30, bad && owners.length > 1)],
  },
  sky: {
    name: 'Letters in the air between two people and a shop',
    draw: ({ sky, asked, sold }, step, bad) => [floor, person('Ada', 60, 260, 'Ada'), person('Ben', 150, 260, 'Ben'), box('shop', 330, 150, 110, 110, 'deep'), shape('roof', 'M-66 0H66L48-30H-48z', 385, 150, 'solid'), say('s', 385, 282, 'shop', ''), say('n', 385, 214, `sold = ${sold}`),
      ['Ada', 'Ben'].map((p, i) => letter('l' + p, sky.some(m => m.from === p) ? 200 + i * 70 : 60 + i * 90, sky.some(m => m.from === p) ? 60 + i * 26 : 214, `from ${p}`, 'on', sky.some(m => m.from === p))),
      say('a', 105, 24, `asked: ${asked.length}`, ''), ring('ring', 385, 208, 60, 34, bad)],
  },
  wedding: {
    name: 'Two people at a wedding',
    draw: ({ at }, step, bad) => [floor, shape('arch', 'M-70 0V-120a70 70 0 0 1 140 0V0', 230, 260, 'line'), ['Ada', 'Ben'].map((p, i) => { const s = at[p], x = s === 'home' ? i ? 420 : 40 : s === 'thinks' ? i ? 350 : 110 : i ? 262 : 198; return [person(p, x, 260, p), card('c' + p, x + (i ? 1 : -1) * (s === 'yes' || s === 'married' ? 22 : 0), 160, s === 'home' ? 'at home' : s, s === 'married' ? 'on' : '')] }), ring('ring', 230, 200, 214, 84, bad)],
  },
  registrar: {
    name: 'Two people, a registrar, and letters between them',
    draw: ({ at, book, heard, sky }, step, bad) => [floor, box('desk', 180, 214, 100, 46), book !== 'gone' && person('reg', 230, 214, ''), say('rn', 230, 280, 'registrar', 'name'), card('book', 230, 238, `book: ${book}`, book === 'married' ? 'on' : book === 'gone' ? 'bad' : ''), say('h', 230, 128, heard.length ? `heard ${heard.join(', ')}` : 'heard nobody', ''),
      ['Ada', 'Ben'].map((p, i) => { const s = at[p], x = i ? 400 : 60, up = sky.some(m => m.kind === 'yes' && m.from === p), far = heard.includes(p); return [person(p, x, 260, p), card('c' + p, x, 160, s === 'home' ? 'at home' : s, s === 'married' ? 'on' : ''), letter('y' + p, up ? i ? far ? 268 : 330 : far ? 192 : 130 : x, up ? far ? 88 : 60 : 130, 'yes', '', up && book !== 'married' && book !== 'home')] }),
      letter('answer', 230, sky.some(m => m.kind !== 'yes') ? 40 : 150, book, 'on', sky.some(m => m.kind !== 'yes')), ring('ring', 230, 166, 214, 60, bad)],
  },
  hoops: {
    name: 'People and two hula hoops', wants: ['People'],
    draw: ({ black, blue, People = [] }, step, bad) => {
      const side = [[80, 96], [104, 150], [80, 204], [142, 58], [142, 242], [146, 112], [146, 188]], both = [[230, 74], [206, 128], [254, 128], [212, 182], [246, 228]]
      return [['h1', 'ellipse', { cx: 160, cy: 150, rx: 138, ry: 134, class: 'hoop black' }], ['h2', 'ellipse', { cx: 300, cy: 150, rx: 138, ry: 134, class: 'hoop' }], say('t1', 26, 24, `black ${black.length}`, 'val', 'start'), say('t2', 434, 24, `blue ${blue.length}`, 'val', 'end'),
        People.map((p, i) => { const l = black.includes(p), r = blue.includes(p), [x, y] = l && r ? both[i % 5] : l || r ? side[i] : [70 + i * 80, 286]; return card(p, r && !l ? 460 - x : x, y, p, l && r ? 'on' : '') }), ring('ring', 230, 150, 56, 90, bad)]
    },
  },
  clerks: {
    name: 'A leader and three clerks with a page each',
    draw: ({ page, leader, plan, decided }, step, bad) => [person('l1', leader === 1 ? 120 : -60, 110, 'leader 1'), person('l2', leader === 2 ? 120 : 520, 110, 'leader 2', 'b'), card('plan', 250, 60, `plan: ${plan}`, 'on'), say('d', 330, 66, decided.length ? `decided: ${decided.join(', ')}` : 'nothing decided', 'val', 'start'), line('floor', 'M0 272H460'),
      [0, 1, 2].map(i => { const x = 90 + i * 140, v = page[i]; return [box('p' + i, x - 46, 160, 92, 112, 'solid'), [0, 1, 2].map(k => line(`l${i}${k}`, `M${x - 32} ${218 + k * 16}H${x + 32}`, 'line')), say('n' + i, x, 292, `clerk ${i + 1}`, ''), card('v' + i, x, 188, v, 'on', v !== 'empty')] }), ring('ring', 384, 62, 72, 26, bad)],
  },
  box: {
    name: 'Three clerks and a box of numbered ballots',
    draw: ({ word, plan, box: votes = [] }, step, bad) => [plan && [0, 1].map(i => card('plan' + i, 120 + i * 220, 28, plan[i] === 'none' ? `ballot ${i + 1}` : `ballot ${i + 1}: ${plan[i]}`, plan[i] === 'none' ? '' : 'on', true, 130)),
      [0, 1, 2].map(i => { const x = 80 + i * 150; return [person('c' + i, x, 274, `clerk ${i + 1}`), box('b' + i, x - 52, 62, 104, 100, 'deep'), word && say('w' + i, x, 184, word[i] ? `word: ${word[i]}` : 'no word yet', '')] }),
      [0, 1, 2].flatMap(i => [1, 2].flatMap(b => ['Ada', 'Ben'].map(v => card(`v${i}${b}${v}`, 80 + i * 150, 62 + b * 34, `${b} ${v}`, 'on', votes.some(x => x.by === i + 1 && x.nr === b && x.for === v), 72)))), ring('ring', 230, 114, 214, 74, bad)],
  },
}
