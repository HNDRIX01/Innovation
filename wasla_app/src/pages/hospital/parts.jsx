import { useState } from 'react'
import { capital, NB, relativeDay, time } from '../../format.js'
import { allReviews, dayIndex, doctorById, hospitalLog, isOnDuty, onDay, patientById, serviceById } from '../../hospital.js'
import { useNow, useStore } from '../../store.js'
import { Button, Empty } from '../../ui/bits.jsx'
import { CLOSED_BY } from '../Ledger.jsx'

export function useHospital() {
  const state = useStore()
  const now = useNow()
  const log = hospitalLog(state, now)
  return { state, now, log, today: onDay(log, dayIndex(now)), reviews: allReviews(state, now) }
}

export const plural = (n, one, many = `${one}s`) => `${n}${NB}${n > 1 ? many : one}`
export const DoctorLink = ({ id }) => <a className="link" href={`#/hopital/medecins/${id}`}>{doctorById(id).name}</a>
export const PatientLink = ({ id }) => <a className="link" href={`#/hopital/patients/${id}`}>{patientById(id).name}</a>
export const ServiceLink = ({ id }) => <a className="link" href={`#/hopital/service/${id}`}>{serviceById(id).name}</a>

export function closing(event) {
  if (!event.closedAt) return 'En cours'
  if (event.closedBy === 'patient') return 'retiré par le patient'
  return CLOSED_BY[event.closedBy]
}

export function dutyLabel(doctor, now, suspended) {
  if (suspended) return 'Habilitation suspendue'
  const [from, to] = doctor.hours
  if (isOnDuty(doctor, now)) return `En service jusqu’à ${to}${NB}h`
  const day = dayIndex(now)
  if (doctor.off?.includes(day)) return 'En repos aujourd’hui'
  return `Reprend à ${from}${NB}h`
}

export function Duty({ doctor, now, state }) {
  const suspended = state.suspended.includes(doctor.id)
  const on = !suspended && isOnDuty(doctor, now)
  return <span className={suspended ? 'duty duty-cut' : on ? 'duty duty-on' : 'duty'}>{dutyLabel(doctor, now, suspended)}</span>
}

export const Kind = ({ event }) => (event.kind === 'emergency'
  ? <span className="mark-kind mark-emergency">Sans code</span>
  : <span className="mark-kind"><span><span className="long">Avec le </span>code</span></span>)

const CHECK = {
  scheduled: 'À examiner',
  requested: 'Réponse attendue',
  answered: 'Réponse reçue',
  justified: 'Justifié',
  unjustified: 'Non justifié',
}
export const CheckStatus = ({ review }) => {
  const status = review.verdict ?? review.status
  return <span className={`check-status check-${status}`}>{CHECK[status]}</span>
}

export function Breadcrumb({ href, children }) {
  return <a className="breadcrumb" href={href}>← {children}</a>
}

// The journal as a table. without: columns already said by the page.
export function LogTable({ events, now, without = [], limit = 0, empty = 'Aucun accès.', caption, reviews = [], dates }) {
  const [all, setAll] = useState(false)
  if (events.length === 0) return <Empty>{empty}</Empty>
  const has = (column) => !without.includes(column)
  const shown = limit && !all ? events.slice(0, limit) : events
  return (
    <>
      <table className="log">
        <caption className="sr">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Heure</th>
            {has('doctor') && <th scope="col">Médecin</th>}
            {has('patient') && <th scope="col">Patient</th>}
            {has('service') && <th scope="col" className="col-wide">Service</th>}
            <th scope="col">Ouverture</th>
            <th scope="col" className="col-wide">Motif</th>
            <th scope="col" className="col-end">État</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((event) => {
            const review = event.kind === 'emergency' && reviews.find((r) => r.eventId === event.id)
            // What stands out: a record still open, or an access to check. On a phone it replaces the last column.
            const notable = !event.closedAt ? <b className="live">En cours</b> : review ? <CheckStatus review={review} /> : null
            return (
              <tr key={event.id} className={event.kind === 'emergency' ? 'log-emergency' : undefined}>
                <th scope="row"><a className="link num" href={`#/hopital/acces/${event.id}`}>{time(event.openedAt)}</a>{dates && <small>{capital(relativeDay(event.openedAt, now))}</small>}</th>
                {has('doctor') && <td><DoctorLink id={event.doctorId} /></td>}
                {has('patient') && <td><PatientLink id={event.patientId} /></td>}
                {has('service') && <td className="col-wide">{serviceById(event.serviceId).name}</td>}
                <td><Kind event={event} />{notable && <small className="state-below">{notable}</small>}</td>
                <td className="col-wide">{event.purpose}</td>
                <td className="col-end">
                  {notable ?? <span className="quiet">Fermé à {time(event.closedAt)}</span>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {shown.length < events.length && <Button className="btn-small more" onClick={() => setAll(true)}>Afficher les {events.length} accès</Button>}
    </>
  )
}

const niceStep = (max) => [1, 2, 5, 10, 20, 50].find((step) => max / step <= 4) ?? 100

// Columns stacked by kind of access. data: [{ label, long, code, emergency }].
export function Columns({ data, title, height = 150, every = 1 }) {
  const [over, setOver] = useState(null)
  const max = Math.max(1, ...data.map((d) => d.code + d.emergency))
  const step = niceStep(max)
  const top = Math.ceil(max / step) * step
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step)
  const peak = data.findIndex((d) => d.code + d.emergency === max)
  const point = over === null ? null : data[over]
  return (
    <figure className="columns-chart" aria-label={title}>
      <ul className="legend" aria-hidden="true"><li className="key-code">Avec le code</li><li className="key-emergency">Sans code</li></ul>
      <div className="plot" style={{ height }} onPointerLeave={() => setOver(null)} aria-hidden="true">
        {ticks.map((t) => <span key={t} className="tick" style={{ bottom: `${(t / top) * 100}%` }}>{t}</span>)}
        <div className="bars">
          {data.map((d, i) => (
            <div key={d.long} className="bar" data-over={over === i || undefined} onPointerEnter={() => setOver(i)}>
              {i === peak && <b className="num">{d.code + d.emergency}</b>}
              {d.emergency > 0 && <i className="bar-emergency" style={{ height: `calc(${(d.emergency / top) * 100}% - ${d.code ? 2 : 0}px)` }} />}
              {d.code > 0 && <i className="bar-code" data-top={d.emergency === 0 || undefined} style={{ height: `${(d.code / top) * 100}%` }} />}
            </div>
          ))}
        </div>
        {point && (
          <div className="hint hint-chart" style={{ left: `${Math.min(Math.max(((over + 0.5) / data.length) * 100, 12), 88)}%` }}>
            <span>{point.long}</span>
            <b>{plural(point.code, 'dossier')} avec le code</b>
            <b>{point.emergency} sans code</b>
          </div>
        )}
      </div>
      <div className="axis" aria-hidden="true">{data.map((d, i) => <span key={d.long}>{(data.length - 1 - i) % every === 0 ? d.label : ''}</span>)}</div>
      <details className="figures">
        <summary>Voir les chiffres</summary>
        <table>
          <thead><tr><th scope="col">Période</th><th scope="col">Avec le code</th><th scope="col">Sans code</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.long}><th scope="row">{d.long}</th><td>{d.code}</td><td>{d.emergency}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  )
}

export const split = (events) => ({
  code: events.filter((e) => e.kind !== 'emergency').length,
  emergency: events.filter((e) => e.kind === 'emergency').length,
})

export function Select({ label, value, onChange, children }) {
  return <label className="select">{label}<select value={value} onChange={(e) => onChange(e.target.value)}>{children}</select></label>
}
