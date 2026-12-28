import { useEffect, useRef, useState } from 'react'
import { DAY } from '../../fixtures.js'
import { capital, longDate, shortWeekDate, stamp, time, weekDate } from '../../format.js'
import { dayIndex, doctorById, HOSPITAL, onDay, patientById, serviceById, SERVICES, STAFF, startOfDay } from '../../hospital.js'
import { download } from '../../csv.js'
import { dispatch, navigate } from '../../store.js'
import { Button } from '../../ui/bits.jsx'
import { PageHead } from '../../ui/Shell.jsx'
import { CheckStatus, closing, DoctorLink, Kind, LogTable, PatientLink, plural, Select, useHospital } from './parts.jsx'

const DAYS = 7

function exportLog(events, name) {
  download(name, [
    ['Date', 'Ouverture', 'Fermeture', 'Médecin', 'Service', 'Patient', 'CIN', 'Accès', 'Motif', 'Justification', 'Fin'],
    ...events.map((e) => [
      longDate(e.openedAt), time(e.openedAt), e.closedAt ? time(e.closedAt) : 'En cours', doctorById(e.doctorId).name, serviceById(e.serviceId).name,
      patientById(e.patientId).name, patientById(e.patientId).cin.replace('CIN ', ''), e.kind === 'emergency' ? 'Sans code' : 'Avec le code', e.purpose, e.justification, closing(e),
    ]),
  ])
  dispatch({ type: 'NOTICE', text: `${plural(events.length, 'accès', 'accès')} dans le fichier ${name}.`, tone: 'done' })
}

function Detail({ event, review, now, onClose }) {
  const heading = useRef(null)
  useEffect(() => {
    heading.current.focus()
    const escape = (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) onClose() }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [event.id])
  return (
    <aside className="exam-panel" aria-labelledby="access-title">
      <div className="exam-bar"><span>Accès {event.id.toUpperCase()}</span><Button kind="ghost" className="btn-small" onClick={onClose}>Fermer</Button></div>
      <article>
        <header>
          <p className="quiet">{capital(weekDate(event.openedAt))}</p>
          <h2 id="access-title" tabIndex={-1} ref={heading}>{doctorById(event.doctorId).name} a ouvert le dossier de {patientById(event.patientId).name}</h2>
          <Kind event={event} />
        </header>
        <dl className="facts facts-panel">
          <div><dt>Ouverture</dt><dd>{time(event.openedAt)}</dd></div>
          <div><dt>Fermeture</dt><dd>{event.closedAt ? `${time(event.closedAt)}, ${closing(event)}` : <b className="live">En cours</b>}</dd></div>
          <div><dt>Service</dt><dd>{serviceById(event.serviceId).name}</dd></div>
          <div><dt>Médecin</dt><dd><DoctorLink id={event.doctorId} /></dd></div>
          <div><dt>Patient</dt><dd><PatientLink id={event.patientId} />, {patientById(event.patientId).cin}</dd></div>
          <div><dt>Motif</dt><dd>{event.purpose}</dd></div>
          {event.justification && <div><dt>Justification</dt><dd>{event.justification}</dd></div>}
          {review && <div><dt>Vérification</dt><dd><CheckStatus review={review} /></dd></div>}
        </dl>
        {review && <div className="actions"><Button kind="primary" onClick={() => navigate(`/hopital/verifications/${review.eventId}`)}>Ouvrir la vérification</Button></div>}
        <footer>Une ligne du journal ne peut être ni modifiée ni supprimée. {event.closedAt ? '' : `État au ${stamp(now, now)}.`}</footer>
      </article>
    </aside>
  )
}

export function AccessLog({ id }) {
  const { now, log, reviews } = useHospital()
  const selected = log.find((e) => e.id === id)
  const today = dayIndex(now)
  const [day, setDay] = useState(String(selected ? today - dayIndex(selected.openedAt) : 0))
  const [service, setService] = useState('')
  const [doctor, setDoctor] = useState('')
  const [kind, setKind] = useState('')
  const period = day === 'week' ? log.filter((e) => today - dayIndex(e.openedAt) < DAYS) : onDay(log, today - Number(day))
  const events = period.filter((e) => (!service || e.serviceId === service) && (!doctor || e.doctorId === doctor) && (!kind || e.kind === kind))
  const label = (ago) => (ago === 0 ? 'Aujourd’hui' : ago === 1 ? 'Hier' : capital(shortWeekDate(startOfDay(now) - ago * DAY + DAY / 2)))
  // An access older than a week, reached from a profile, keeps its own day.
  const days = Array.from({ length: Math.max(DAYS, day === 'week' ? 0 : Number(day) + 1) }, (_, i) => i)
  return (
    <div className="page">
      <PageHead title="Journal des accès">Chaque ouverture de dossier, avec ou sans code. Le journal ne contient aucune donnée médicale.</PageHead>
      <div className="filter-row">
        <Select label="Période" value={day} onChange={setDay}>{days.map((d) => <option key={d} value={d}>{label(d)}</option>)}<option value="week">Les 7 derniers jours</option></Select>
        <Select label="Service" value={service} onChange={(v) => { setService(v); setDoctor('') }}><option value="">Tous</option>{SERVICES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
        <Select label="Médecin" value={doctor} onChange={setDoctor}><option value="">Tous</option>{STAFF.filter((d) => !service || d.service === service).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select>
        <Select label="Ouverture" value={kind} onChange={setKind}><option value="">Toutes</option><option value="consultation">Avec le code</option><option value="emergency">Sans code</option></Select>
        <p className="filter-count" role="status">{events.length} accès</p>
        <Button disabled={!events.length} onClick={() => exportLog(events, 'wasla-journal.csv')}>Exporter (CSV)</Button>
      </div>
      <LogTable key={`${day}${service}${doctor}${kind}`} events={events} now={now} reviews={reviews} limit={60} dates={day === 'week'} caption={`Journal des accès, ${HOSPITAL.name}`} empty="Aucun accès ne correspond à ces filtres." />
      {selected && <Detail event={selected} now={now} review={reviews.find((r) => r.eventId === selected.id)} onClose={() => navigate('/hopital/acces', { replace: true })} />}
    </div>
  )
}
