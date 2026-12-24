import { LANDMARKS, ROUTE } from './thread.js'

// White chain on a blue circle, as on the Lean Canvas.
const CHAIN = [
  'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71',
  'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71',
]

export function Mark({ size = 32 }) {
  return (
    <svg className="mark" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="24" />
      <g transform="translate(12 12)">{CHAIN.map((d) => <path key={d} d={d} />)}</g>
    </svg>
  )
}

export function Logo({ size }) {
  return (
    <span className="logo">
      <Mark size={size} />
      <span className="wordmark">Wasla<i>.</i></span>
    </span>
  )
}

function Details({ name }) {
  const { back = [], details, label } = LANDMARKS[name]
  return (
    <>
      {back.map((d) => <path key={d} d={d} />)}
      {details.map((d) => <path key={d} d={d} />)}
      {label && (
        <g className="bag-label" transform="translate(60 -54) rotate(-7)">
          <rect x="-4" y="-14" width="56" height="34" rx="2" />
          <text x="24" y="0">radio 2019</text>
          <text x="24" y="12">ou 2017 ?</text>
        </g>
      )}
    </>
  )
}

export function RouteDrawing() {
  return (
    <svg className="route-drawing" viewBox={`0 0 ${ROUTE.width} ${ROUTE.height}`} role="img"
      aria-label="Un même trait relie le sachet de Fatma, Kairouan, Sousse et Tunis.">
      {ROUTE.stops.map(([name, x], i) => (
        <g key={name} className="route-details" style={{ '--i': i }} transform={`translate(${x} ${ROUTE.ground})`}>
          <Details name={name} />
        </g>
      ))}
      <path className="route-line" d={ROUTE.path} pathLength="1" />
      <g className="route-end" transform={`translate(${ROUTE.end - 25} ${ROUTE.ground - 25})`}>
        <circle cx="25" cy="25" r="24" />
        <g transform="translate(13 13)">{CHAIN.map((d) => <path key={d} d={d} />)}</g>
      </g>
    </svg>
  )
}

export function Landmark({ name, className = '' }) {
  const { width, line } = LANDMARKS[name]
  return (
    <svg className={`landmark ${className}`} viewBox={`0 -222 ${width} 222`} aria-hidden="true">
      <Details name={name} />
      <path d={`M0 0${line}`} />
    </svg>
  )
}

// Schematic echo view for the March report. It is a drawing, not an image.
export function EchoSketch() {
  return (
    <figure className="echo">
      <svg viewBox="0 0 320 190" aria-hidden="true">
        <path className="echo-sector" d="M160 4 40 148a188 188 0 0 0 240 0z" />
        <path className="echo-wall" d="M172 30c-22 2-54 44-62 88-6 34 10 54 30 53 9-1 14-5 17-11 5 7 13 12 25 12 26 0 44-22 45-54 1-42-24-90-55-88z" />
        <path className="echo-wall" d="M160 34c-2 40-6 84-3 126M109 122l19 7M155 122l-17 7M157 122l24 9M227 120l-27 11" />
        <path className="echo-measure" d="M157 92h64M157 87v10M221 87v10" />
        <text className="echo-value" x="190" y="85">48 mm</text>
        <text x="136" y="108">VD</text><text x="190" y="112">VG</text><text x="133" y="153">OD</text><text x="191" y="154">OG</text>
      </svg>
      <figcaption>Schéma d’illustration, ce n’est pas une image d’examen.</figcaption>
    </figure>
  )
}
