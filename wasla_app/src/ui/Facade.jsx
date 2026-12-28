import { useRef, useState } from 'react'
import { doctorById, patientById, serviceById } from '../hospital.js'
import { time } from '../format.js'
import { AMBULANCE, CLOCK, GATE, HEIGHT, PALMS, PAVILIONS, SIGN, SKYLINE, STEPS, STUDS, WIDTH, WINDOW } from './facade.js'

const lines = (list) => list.map((d) => <path key={d} d={d} />)

function Clock({ now }) {
  // Tunis is one hour ahead of UTC all year round.
  const minutes = (now / 60_000 + 60) % 720
  return (
    <g className="facade-clock" transform={`translate(${CLOCK.x} ${CLOCK.y})`}>
      <circle r={CLOCK.r} />
      <path d={`M0 0V${-CLOCK.r * 0.5}`} transform={`rotate(${minutes / 2})`} />
      <path d={`M0 0V${-CLOCK.r * 0.76}`} transform={`rotate(${(minutes % 60) * 6})`} />
    </g>
  )
}

// events: the accesses of the day. onOpen makes the windows clickable; the
// same accesses are listed in the journal, which works from the keyboard.
export function Facade({ events, now, onOpen }) {
  const [hint, setHint] = useState(null)
  const box = useRef(null)
  const show = (event) => (e) => {
    const window = e.currentTarget.getBoundingClientRect()
    const frame = box.current.getBoundingClientRect()
    const x = window.left + window.width / 2 - frame.left
    setHint({ event, x: Math.min(Math.max(x, 112), frame.width - 112), y: window.top - frame.top })
  }
  const emergencies = events.filter((e) => e.kind === 'emergency').length
  return (
    <div className="facade" ref={box} onPointerLeave={() => setHint(null)}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img"
        aria-label={`Façade de l’hôpital. ${events.length} fenêtres allumées, une par dossier ouvert aujourd’hui, dont ${emergencies} sans code.`}>
        <g className="facade-thin">
          {lines(PALMS)}
          {PAVILIONS.map((p) => <g key={p.id}><g className="facade-faint">{lines(p.lines)}</g>{lines(p.arcade)}</g>)}
          {lines(GATE)}{lines(STEPS)}
          <g className="facade-studs">{STUDS.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="1.3" />)}</g>
          <g transform={`translate(${SIGN.x} ${SIGN.y})`}><circle r="11" /><path d="M0-6v12M-6 0h12" strokeWidth="2.6" /><path d="M0 11v3" /></g>
        </g>
        {PAVILIONS.map((p) => {
          // Oldest first, so that a new access lights a new window.
          const lit = events.filter((e) => e.serviceId === p.id).reverse().slice(-p.windows.length)
          return (
            <g key={p.id}>
              {p.windows.map(([x, y], i) => {
                const event = lit[i]
                const d = `M${x} ${y}${WINDOW}`
                if (!event) return <path key={d} className="window" d={d} />
                const kind = `window window-${event.kind === 'emergency' ? 'emergency' : 'code'}${event.closedAt ? '' : ' window-live'}`
                return (
                  <g key={d} className={kind} onPointerEnter={show(event)} onClick={onOpen && (() => onOpen(event))} data-open={onOpen ? '' : undefined}>
                    <rect x={x - 4} y={y - 26} width="21" height="31" />
                    <path d={d} />
                  </g>
                )
              })}
            </g>
          )
        })}
        <path className="facade-skyline" d={SKYLINE} />
        <g className="facade-ambulance">
          <path d={AMBULANCE.body} /><path d={AMBULANCE.cab} />{lines(AMBULANCE.details)}
          {AMBULANCE.wheels.map(([x, y]) => <circle key={x} cx={x} cy={y} r="5.500" />)}
        </g>
        <Clock now={now} />
      </svg>
      {hint && (
        <div className="hint" style={{ left: hint.x, top: hint.y }} aria-hidden="true">
          <b>{doctorById(hint.event.doctorId).name}, {time(hint.event.openedAt)}</b>
          <span>{serviceById(hint.event.serviceId).name} · {patientById(hint.event.patientId).name}</span>
          <span>{hint.event.kind === 'emergency' ? 'Accès d’urgence, sans code' : 'Avec le code du patient'}{hint.event.closedAt ? '' : ' · en cours'}</span>
        </div>
      )}
    </div>
  )
}
