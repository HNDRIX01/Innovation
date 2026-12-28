// The line drawing of Wasla. Every landmark is a relative path that starts and
// ends on the ground, so the pieces chain into one continuous stroke.

export const merlons = (n, w, h, gap) => Array(n).fill(`v${-h}h${w}v${h}h${gap}`).join('')
export const pointed = (n, w, gap) => Array(n).fill(`v-6l${w / 2} ${-w / 2}l${w / 2} ${w / 2}v6h${gap}`).join('')
export const horseshoe = (x, chord, r, leg) => `M${x} 0v${-leg}a${r} ${r} 0 1 1 ${chord} 0v${leg}`

export const LANDMARKS = {
  // The plastic bag, straight from the pitch.
  sachet: {
    width: 114,
    line: 'l-10-104h134l-10 104',
    back: ['M4-104l-8-52 40-9 8 61', 'M34-104v-74h50v74', 'M80-104l9-58 34 6-8 52'],
    details: [
      'M0 0h114', 'M14-94h22a4 4 0 0 1 0 8h-22a4 4 0 0 1 0-8z', 'M78-94h22a4 4 0 0 1 0 8h-22a4 4 0 0 1 0-8z',
      'M42-164h20M42-154h32', 'M42-142q4-5 8 0t8 0 8 0 8 0M42-130q4-5 8 0t8 0 8 0 8 0',
      'M4-150l18-4M6-138l18-4', 'M96-148l16 3M94-136l16 3',
    ],
    label: true,
  },
  // Great Mosque of Kairouan: three stacked tiers and a small dome.
  kairouan: {
    width: 162,
    line: `v-52${merlons(3, 6, 7, 6)}h6l2-80v-8h6v8h8l1-32v-7h5v7h5v-20c0-14 9-20 12-20s12 6 12 20v20h5v-7h5v7l1 32h8v-8h6v8l2 80h6${'h6v-7h6v7'.repeat(3)}v52`,
    details: [
      horseshoe(12, 18, 11, 18), horseshoe(132, 18, 11, 18), horseshoe(74, 14, 9, 20),
      'M81-62v-9M81-84v-11M81-108v-12',
      'M67-138v-10a3.500 3.500 0 0 1 7 0v10zM77.500-138v-10a3.500 3.500 0 0 1 7 0v10zM88-138v-10a3.500 3.500 0 0 1 7 0v10z',
      'M77-166v-7a4 4 0 0 1 8 0v7z', 'M81-204v-13',
    ],
  },
  // Ribat of Sousse: a crenellated fort and its round watchtower, by the sea.
  sousse: {
    width: 216,
    line: `v-66${merlons(6, 8, 8, 8)}h6v-74h-5v-6${merlons(3, 7, 8, 6)}v-8h7v8v6h-5v74h6${merlons(4, 8, 8, 8)}v-8h8v8v66`,
    details: [
      'M36 0v-38h28v38', horseshoe(43, 14, 8.5, 14), 'M20 0v-54M82 0v-54M160 0v-54M198 0v-54',
      'M120-78v-10M120-104v-10', 'M108-154v-13c0-9 6-14 12-14s12 5 12 14v13', 'M120-181v-10', 'M179-36v-9',
    ],
    sea: `q6-7 12 0t12 0 12 0 12 0 12 0 12 0 12 0 12 0`,
  },
  // Bab el Bhar, with the square minaret of the Zitouna behind it.
  tunis: {
    width: 168,
    line: `v-112${pointed(5, 12, 6)}v-6l6-6 6 6v6v30h22v-64${pointed(3, 8, 4)}v-6l4-4 4 4v6v146`,
    details: [
      'M18 0v-98h66v98', horseshoe(28, 46, 27, 44), 'M136-157v-18h20v18', 'M133-175l13-13 13 13z', 'M146-188v-10',
      'M131-134h30v40h-30z', 'M131-114l7.500-12 7.500 12 7.500-12 7.500 12-7.500 12-7.500-12-7.500 12z',
      'M140-56v-10a7 7 0 1 1 12 0v10z',
    ],
  },
}

const GROUND = 226
const STOPS = [['sachet', 66], ['kairouan', 376], ['sousse', 706], ['tunis', 1108]]

function compose() {
  let d = `M0 ${GROUND}`
  let x = 0
  for (const [key, at] of STOPS) {
    const { width, line, sea } = LANDMARKS[key]
    d += `h${at - x}${line}`
    x = at + width
    if (sea) { d += `h20${sea}`; x += 116 }
  }
  return `${d}H1318`
}

export const ROUTE = { ground: GROUND, stops: STOPS, path: compose(), width: 1400, height: 236, end: 1343 }
