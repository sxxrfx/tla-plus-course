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
    draw: ({ at }, step, bad) => [floor, shape('arch', 'M-70 0V-120a70 70 0 0 1 140 0V0', 230, 260, 'line'), ['Ada', 'Ben'].map((p, i) => { const s = at[p], x = s === 'home' ? i ? 420 : 40 : s === 'thinks' ? i ? 350 : 110 : i ? 262 : 198; return [person(p, x, 260, p), card('c' + p, x + (i ? 1 : -1) * (s === 'yes' || s === 'married' ? 22 : 0), 160, s === 'home' ? 'at home' : s, s === 'married' ? 'on' : '')] }), at.Cem && [person('Cem', 230, 260, 'Cem'), card('cCem', 230, 130, at.Cem === 'home' ? 'at home' : at.Cem, at.Cem === 'married' ? 'on' : '')], ring('ring', 230, 200, 214, 84, bad)],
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
  clock: {
    name: 'A tower clock with a big and a small hand',
    draw: ({ hr, min }) => {
      const hand = (key, deg, r, cls) => { const a = deg * Math.PI / 180; return line(key, `M150 140L${(150 + r * Math.sin(a)).toFixed(1)} ${(140 - r * Math.cos(a)).toFixed(1)}`, cls) }
      return [line('tower', 'M36 300V60L150 6L264 60V300', 'line'), dot('face', 150, 140, 92, 'solid'), Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return say('h' + i, 150 + 76 * Math.sin(a), 145 - 76 * Math.cos(a), i || 12, i % 12 === hr % 12 ? 'val on' : '') }), hand('min', min * 6, 60, 'thin'), hand('hr', hr * 30, 42, 'pipe'), dot('pin', 150, 140, 5, 'metal'), say('a', 306, 128, `hr = ${hr}`, 'val', 'start'), say('b', 306, 156, `min = ${min}`, 'val', 'start')]
    },
  },
  hail: {
    name: 'A lift with a button on floor 3',
    draw: ({ floor, lit }) => [box('shaft', 170, 12, 120, 276, 'deep'), box('car', 178, 204, 104, 76, 'solid', false), ['cabin', 'g', {}, [['rect', { width: 104, height: 76, class: 'solid' }], ['path', { d: 'M52 0V76', class: 'line' }]], 178, 204 - (floor - 1) * 92], [1, 2, 3].map(f => [line('f' + f, `M290 ${288 - (f - 1) * 92}H440`), say('n' + f, 150, 250 - (f - 1) * 92, f, 'val')]), person('you', 392, 104, ''), dot('lamp', 318, 58, 12, lit ? 'glow' : 'solid'), say('l', 318, 90, lit ? 'lit' : 'off', '')],
  },
  swing: {
    name: 'Two children and one swing',
    draw: ({ swing, line: row }) => [floor, line('frame', 'M130 260L170 40H290L330 260', 'pipe'), line('ropes', 'M206 40V206M254 40V206', 'line'), box('seat', 194, 206, 72, 10, 'metal'), ['Ada', 'Ben'].map((p, i) => { const k = row?.indexOf(p) ?? -1; return person(p, swing === p ? 230 : row ? (k > 0 ? 36 : 92) : i ? 404 : 60, swing === p ? 206 : 260, swing === p ? '' : p) }), swing !== 'empty' && say('who', 230, 118, swing, ''), row && say('q', 64, 160, 'line', '')],
  },
  flags: {
    name: 'Two people with a flag each, and two roads between them',
    draw: ({ n, a, b, got, toBen, toAda }, step, bad) => {
      const flag = (k, x, up) => [line('pole' + k, `M${x} 260V150`, 'pipe'), shape('flag' + k, 'M0 0H34L26 12L34 24H0z', x, up ? 150 : 214, 'lit')]
      return [floor, person('Ada', 44, 260, 'Ada'), person('Ben', 416, 260, 'Ben'), flag('a', 82, a), flag('b', 344, b), line('r1', 'M130 176H330M130 128H330', 'line'), line('r2', 'M130 252H330M130 204H330', 'line'),
        toBen.map(l => card('p', 230, 152, `parcel ${l.what}, ${l.flag ? 'up' : 'down'}`, 'on', true, 150)), toAda.map(l => card('q', 230, 228, `answer, ${l.flag ? 'up' : 'down'}`, '', true, 130)), say('n', 20, 40, `Ada sends ${n}`, 'val', 'start'), say('g', 440, 40, got.length ? `Ben has ${got.join(' ')}` : 'Ben has nothing', 'val', 'end'), ring('ring', 388, 36, 66, 24, bad)]
    },
  },
  waiting: {
    name: 'A room with one light', wants: ['People'],
    draw: ({ inside, light, People = [] }, step, bad) => [box('room', 170, 24, 276, 236, light === 'on' ? 'solid' : 'deep'), floor, line('wire', 'M308 24V52', 'line'), dot('bulb', 308, 66, 14, light === 'on' ? 'glow' : 'solid'), say('l', 334, 71, light, 'val', 'start'), People.map((p, i) => person(p, inside.includes(p) ? 218 + i * 86 : 28 + i * 50, 260, p)), ring('ring', 308, 220, 128, 62, bad)],
  },
  seats: {
    name: 'A doctor’s waiting room with four chairs',
    draw: ({ came, seen }, step, bad) => [floor, say('a', 20, 40, `came ${came}`, 'val', 'start'), say('b', 20, 66, `seen ${seen}`, 'val', 'start'), [0, 1, 2, 3].map(i => line('ch' + i, `M${62 + i * 72} 196V260M${62 + i * 72} 230H${104 + i * 72}V260`, 'pipe')), Array.from({ length: Math.min(came - seen, 6) }, (_, i) => person('p' + i, i < 4 ? 86 + i * 72 : 356 + (i - 4) * 52, i < 4 ? 228 : 260, '')), ring('ring', 356, 212, 34, 62, bad)],
  },
  street: {
    name: 'A map with three towns, and a shop below it',
    draw: ({ status, bank, box: b }, step, bad) => [line('road', 'M80 56H380', 'thin'), ['new', 'paid', 'sent'].map((s, i) => card('t' + s, 80 + i * 150, 56, s, s === status ? 'on' : '', true, 84)), ring('ring', 380, 56, 56, 28, bad),
      bank && [line('mid', 'M0 112H460', 'line'), floor, box('bank', 40, 190, 120, 70, 'solid'), line('roof', 'M30 190L100 150L170 190z', 'line'), say('bt', 100, 176, 'bank', ''), card('bs', 100, 226, bank, bank === 'yes' ? 'on' : ''), ['parcel', 'g', {}, [['rect', { x: -44, y: -56, width: 88, height: 56, class: b === 'empty' ? 'solid' : 'lit' }], ['path', { d: b === 'empty' ? 'M-44 -56L-64 -78M44 -56L64 -78' : 'M0 -56V0', class: 'line' }]], b === 'gone' ? 560 : 330, 260], say('ps', b === 'gone' ? 400 : 330, 284, b === 'gone' ? 'the box is gone' : `box ${b}`, '', b === 'gone' ? 'middle' : 'middle')]],
  },
  pockets: {
    name: 'Two pockets and one number', wants: ['Total'],
    draw: ({ left, right, hand, Total }, step, bad) => [line('mid', 'M0 84H460', 'line'), say('t', 230, 54, Total === undefined ? 'total ?' : `total ${Total}`, 'huge'), ring('ring', 230, 44, 110, 34, bad),
      [['left', left, 100], ['right', right, 360]].map(([k, c, x]) => [box(k, x - 58, 130, 116, 140, 'solid'), line('hem' + k, `M${x - 58} 152H${x + 58}`, 'line'), say('n' + k, x, 290, `${k} ${c}`, ''), Array.from({ length: c }, (_, i) => dot(k + i, x + (i % 2 ? 20 : -20), 244 - (i >> 1) * 42, 16, 'lit'))]),
      hand !== undefined && [line('palm', 'M192 214Q230 244 268 214', 'pipe'), say('h', 230, 260, `hand ${hand}`, ''), dot('coin', 230, 208, 16, 'lit', hand > 0)]],
  },
  frog: {
    name: 'A frog on a row of stones',
    draw: ({ x }, step, bad) => [['pond', 'rect', { x: 0, y: 214, width: 460, height: 86, class: 'water' }], Array.from({ length: 13 }, (_, i) => [i !== 7 && shape('s' + i, 'M-14 0Q-14 -14 0 -14Q14 -14 14 0L10 14H-10z', 26 + i * 34, 220, 'solid'), say('n' + i, 26 + i * 34, 268, i, i === x ? 'val' : '')]), shape('frog', 'M-15 0Q-18 -20 -6 -22Q-6 -32 1 -30Q8 -28 7 -20Q18 -16 15 0z', 26 + x * 34, x === 7 ? 228 : 206, 'lit'), ring('ring', 26 + 7 * 34, 214, 28, 36, bad)],
  },
  prime: {
    name: 'A number and what the rule makes of it',
    draw: ({ n }, step, bad) => [say('a', 230, 90, `${n} · ${n} + ${n} + 11`, 'val'), say('b', 230, 160, n * n + n + 11, 'huge'), say('c', 230, 220, bad ? '= 11 · 11' : 'is prime', ''), ring('ring', 230, 146, 80, 46, bad)],
  },
  dots: {
    name: 'A square of dots that grows by a row and a column',
    draw: ({ n, sum }) => [Array.from({ length: n * n }, (_, i) => { const m = Math.ceil(Math.sqrt(i + 1)), k = i - (m - 1) ** 2, [c, r] = k < m ? [m - 1, k] : [k - m, m - 1]; return dot('d' + i, 36 + c * 32, 34 + r * 32, 11, m === n ? 'lit' : 'solid') }), say('n', 310, 60, `n = ${n}`, 'val', 'start'), say('s', 310, 88, `sum = ${sum}`, 'val', 'start'), n > 0 && say('l', 310, 132, `the last step added ${2 * n - 1}`, '', 'start')],
  },
  stairs: {
    name: 'A staircase of dots',
    draw: ({ n, sum }) => [Array.from({ length: Math.min(n, 12) }, (_, r) => Array.from({ length: r + 1 }, (_, c) => dot(`d${r}-${c}`, 26 + c * 23, 24 + r * 23, 8, r === n - 1 ? 'lit' : 'solid'))), say('n', 320, 60, `n = ${n}`, 'val', 'start'), say('s', 320, 88, `sum = ${sum}`, 'val', 'start')],
  },
  stamps: {
    name: 'A phone, letters with stamps, and a shop with a book',
    draw: ({ sky, book, sent }, step, bad) => [floor, box('phone', 24, 176, 48, 84, 'solid'), line('scr', 'M32 188H64V240H32z', 'line'), say('ph', 48, 280, 'your phone', ''), box('shop', 250, 130, 190, 130, 'solid'), line('roof', 'M240 130H450L430 96H260z', 'line'), say('sh', 345, 280, 'the shop', ''),
      Object.keys(sent).map((s, i) => [letter('l' + s, 150, 60 + i * 56, s, 'on', sky.includes(s)), say('c' + s, 266, 206 + i * 32, `${s}: ${sent[s] === 1 ? '1 parcel' : sent[s] + ' parcels'}`, 'val', 'start'), ring('ring' + s, 316, 201 + i * 32, 70, 18, bad && sent[s] > 1)]), book && card('book', 345, 158, book.length ? `book: ${book.join(', ')}` : 'book: empty', '', true, 130)],
  },
  hotel: {
    name: 'A hotel door, two guests, and the desk',
    draw: ({ card: cards, next, door, inside }, step, bad) => [box('wall', 158, 20, 144, 240, 'deep'), floor, box('door', 180, 60, 100, 200, 'solid', inside === 'nobody'), say('r', 230, 48, `last card ${door}`, 'val'), ['Ada', 'Ben'].map((g, i) => [person(g, inside === g ? 230 : i ? 392 : 68, 260, g), card('c' + g, i ? 392 : 68, 130, cards[g] ? `card ${cards[g]}` : 'no card', cards[g] ? 'on' : '')]), say('d', 440, 40, `next card: ${next}`, '', 'end'), ring('ring', 230, 212, 48, 62, bad)],
  },
  photo: {
    name: 'A whiteboard, a photo in the hand, and a wall by the door',
    draw: ({ board, hand, wall, low }, step, bad) => [floor, box('board', 20, 40, 130, 90, 'solid'), say('b', 85, 92, `text ${board}`, 'val'), say('bn', 85, 150, 'the board', ''), person('you', 230, 260, ''), card('p', wall && !hand ? 375 : 230, wall && !hand ? 92 : 158, `text ${hand || wall}`, 'on', hand > 0), box('wall', 310, 40, 130, 90, 'deep'), card('w', 375, 80, `text ${wall}`, 'on', wall > 0), say('n', 375, 122, `note: ${low} is the newest`, ''), say('wn', 375, 150, 'the wall', ''), ring('ring', 375, 80, 58, 30, bad)],
  },
  club: {
    name: 'The old list and the new list of a club', wants: ['People'],
    draw: ({ old, new: fresh, People = [] }, step, bad) => [['old', old, 120], ['new', fresh, 340]].map(([k, list, x], j) => { const most = (list.length >> 1) + 1, mine = bad ? (j ? list.filter(p => !old.includes(p)).concat(list.filter(p => old.includes(p))) : list.filter(p => !fresh.includes(p)).concat(list.filter(p => fresh.includes(p)))).slice(0, most) : []; return [box(k, x - 80, 50, 160, 226, 'solid'), say('t' + k, x, 34, `${k} list, majority ${most}`, ''), People.map((p, i) => [card(k + p, x, 82 + i * 54, p, mine.includes(p) ? 'on' : '', list.includes(p), 110)])] }),
  },
  banks: {
    name: 'Two banks with coins, and letters between them',
    draw: ({ here, there, ada = here, ben = there, sky = [], book }, step, bad) => [floor, [['Ada’s bank', ada, 80], ['Ben’s bank', ben, 380]].map(([t, c, x], j) => [box('b' + j, x - 64, 150, 128, 110, 'solid'), line('roof' + j, `M${x - 74} 150L${x} 106L${x + 74} 150z`, 'line'), say('t' + j, x, 282, t, ''), say('c' + j, x, 140, c, 'val'), Array.from({ length: c }, (_, i) => dot(`c${j}-${i}`, x - 36 + (i % 3) * 36, 236 - Math.floor(i / 3) * 36, 14, 'lit'))]),
      [1, 2, 3].map(n => letter('l' + n, sky.includes(n) ? 230 : 80, sky.includes(n) ? 60 + n * 48 : 200, `no. ${n}`, 'on', sky.includes(n))), book && card('book', 380, 60, book.length ? `book: ${book.join(', ')}` : 'book: empty', '', true, 124), ring('ring', 380, 134, 28, 20, bad)],
  },
}
