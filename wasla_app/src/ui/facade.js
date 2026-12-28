import { horseshoe, merlons, pointed } from './thread.js'

// Elevation of the hospital, drawn like the rest of Wasla: one continuous
// skyline, thin details. One pavilion per service, one window per record.
export const WIDTH = 1400
export const HEIGHT = 334
const GROUND = 320
const HALL = 54
const FLOOR = 35
const PARAPET = 17

const SPECS = [
  ['urgences', 206, 2, 7, 'plain'], ['medecine', 178, 4, 5, 'merlons'], ['cardiologie', 170, 3, 5, 'pointed'],
  [null, 212],
  ['chirurgie', 170, 3, 5, 'pointed'], ['maternite', 178, 4, 5, 'merlons'], ['pneumologie', 206, 2, 7, 'plain'],
]
const MARGIN = (WIDTH - SPECS.reduce((sum, [, width]) => sum + width, 0)) / 2
export const COLUMNS = [MARGIN, ...SPECS.map(([, width]) => width), MARGIN]

const roofs = {
  plain: (width) => `h${width}`,
  merlons(width) {
    const n = 9, w = 10, gap = (width - n * w) / (n + 1)
    return `h${gap}${merlons(n, w, 9, gap)}`
  },
  pointed(width) {
    const n = 8, w = 11, gap = (width - n * w) / (n + 1)
    return `h${gap}${pointed(n, w, gap)}`
  },
}
const top = (floors) => GROUND - HALL - floors * FLOOR - PARAPET

// Fixed scattered order, so that lights appear all over a pavilion.
function scatter(count, seed) {
  const order = Array.from({ length: count }, (_, i) => i)
  let a = seed
  for (let i = count - 1; i > 0; i--) {
    a = (a * 1103515245 + 12345) % 2147483648
    const j = a % (i + 1);
    [order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

export const WINDOW = 'v-15a6.5 6.5 0 0 1 13 0v15z'

function build() {
  let x = MARGIN
  let skyline = `M-2000 ${GROUND}H${x}`
  const pavilions = []
  for (const [id, width, floors, cols, roof] of SPECS) {
    if (!id) { skyline += gate(x); x += width; continue }
    const y = top(floors)
    skyline += `V${y}${roofs[roof](width)}`
    const pitch = (width - 22) / cols
    const windows = []
    for (let floor = 0; floor < floors; floor++) {
      for (let col = 0; col < cols; col++) windows.push([x + 11 + col * pitch + (pitch - 13) / 2, GROUND - HALL - floor * FLOOR - 6])
    }
    const arches = Math.round(width / 41)
    const bay = width / arches
    pavilions.push({
      id, x, width, y,
      windows: scatter(windows.length, id.length * 7919 + 17).map((i) => windows[i]),
      lines: [
        ...Array.from({ length: floors }, (_, i) => `M${x} ${GROUND - HALL - i * FLOOR}h${width}`),
        `M${x} ${y + 9}h${width}`,
      ],
      arcade: Array.from({ length: arches }, (_, i) => horseshoe(x + i * bay + bay / 2 - 12.5, 25, 14.5, 16)).map((d) => d.replace(/^M([\d.]+) 0/, `M$1 ${GROUND}`)),
    })
    x += width
  }
  return { skyline: `${skyline}V${GROUND}H${WIDTH + 2000}`, pavilions }
}

const TURRET = 'h4c0-11 5-17 13-20c8 3 13 9 13 20h4'
function gate(x) {
  const block = GROUND - 196
  return `V${block - 36}${TURRET}V${block}H${x + 53}v-16h7c0-46 26-62 46-74c20 12 46 28 46 74h7v16H${x + 178}v-36${TURRET}`
}

const drawing = build()
export const SKYLINE = drawing.skyline
export const PAVILIONS = drawing.pavilions

const C = WIDTH / 2
export const CLOCK = { x: C, y: GROUND - 172, r: 15 }
export const GATE = [
  // Great arch, its frame, the studded door
  `M${C - 41} ${GROUND}v-66a47 47 0 1 1 82 0v66`, `M${C - 33} ${GROUND}v-63a38 38 0 1 1 66 0v63`,
  `M${C - 56} ${GROUND}v-146h112v146`, `M${C} ${GROUND}v-98`, `M${C - 33} ${GROUND - 60}h66`,
  // Turrets and cornices
  `M${C - 72} ${GROUND}v-196M${C + 72} ${GROUND}v-196`, `M${C - 106} ${GROUND - 186}h212`, `M${C - 106} ${GROUND - 224}h34M${C + 72} ${GROUND - 224}h34`,
  ...[-89, 89].flatMap((d) => [
    `M${C + d - 6} ${GROUND - 200}v-10a6 6 0 0 1 12 0v10z`, `M${C + d - 7} ${GROUND - 128}v-22a7 7 0 0 1 14 0v22z`,
    `M${C + d - 9} ${GROUND}v-34a10.500 10.500 0 1 1 18 0v34`, `M${C + d} ${GROUND - 252}v-9`,
  ]),
  // Dome: drum, ribs, finial
  `M${C - 46} ${GROUND - 212}h92`, `M${C} ${GROUND - 212}v-74M${C} ${GROUND - 286}v-14`,
  `M${C - 22} ${GROUND - 212}c0-36 12-56 22-74c10 18 22 38 22 74`,
]
export const STUDS = Array.from({ length: 6 }, (_, i) => [C - 26 + (i % 3) * 10 + 0, GROUND - 14 - Math.floor(i / 3) * 22]).flatMap(([x, y]) => [[x, y], [2 * C - x, y]])
export const STEPS = [`M${C - 60} ${GROUND + 5}h120`, `M${C - 70} ${GROUND + 10}h140`]
export const SIGN = { x: MARGIN + 34, y: top(2) - 14 }

// A palm at each end of the street, and an ambulance at the emergency door.
const palm = (x) => [
  `M${x} ${GROUND}c3-46-2-92 2-138`,
  ...[[-27, 12], [-24, -4], [-12, -16], [12, -17], [25, -5], [28, 11]].map(([dx, dy]) => `M${x + 2} ${GROUND - 138}q${dx * 0.55} ${dy - 12} ${dx} ${dy}`),
]
export const PALMS = [...palm(19), ...palm(WIDTH - 21)]
export const AMBULANCE = {
  body: `M${MARGIN + 96} ${GROUND - 7}v-29h43v29z`, cab: `M${MARGIN + 139} ${GROUND - 7}v-22h11l9 11v11z`,
  details: [`M${MARGIN + 143} ${GROUND - 25}h6l5 7h-11z`, `M${MARGIN + 117} ${GROUND - 30}v14M${MARGIN + 110} ${GROUND - 23}h14`, `M${MARGIN + 128} ${GROUND - 36}v-4h8v4`],
  wheels: [[MARGIN + 108, GROUND - 6], [MARGIN + 147, GROUND - 6]],
}
export const GROUND_LINE = GROUND
