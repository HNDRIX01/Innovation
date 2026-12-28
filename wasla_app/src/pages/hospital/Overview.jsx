import { capital, stamp, time, weekDate } from '../../format.js'
import { dayIndex, doctorById, HOSPITAL, hourOf, isOnDuty, isPresent, needsDecision, PATIENTS, patientById, SERVICES, serviceById, STAFF } from '../../hospital.js'
import { isPending } from '../../rules.js'
import { navigate } from '../../store.js'
import { Button, Countdown, Empty } from '../../ui/bits.jsx'
import { Facade } from '../../ui/Facade.jsx'
import { COLUMNS } from '../../ui/facade.js'
import { CheckStatus, Columns, DoctorLink, Duty, LogTable, PatientLink, plural, split, useHospital } from './parts.jsx'

function Pavilion({ service, now, today }) {
  const count = split(today.filter((e) => e.serviceId === service.id))
  const team = STAFF.filter((d) => d.service === service.id && isOnDuty(d, now)).length
  const patients = PATIENTS.filter((p) => p.service === service.id && isPresent(p, now)).length
  return (
    <a className="pavilion" href={`#/hopital/service/${service.id}`}>
      <b>{service.name}</b>
      <span className="pavilion-count"><strong className="num">{count.code + count.emergency}</strong> {count.code + count.emergency > 1 ? 'dossiers ouverts' : 'dossier ouvert'}</span>
      {count.emergency > 0 && <span className="pavilion-alert">dont {count.emergency} sans code</span>}
      <span>{plural(team, 'médecin')}, {plural(patients, 'patient')}</span>
    </a>
  )
}

function ToDecide({ reviews, now }) {
  const waiting = reviews.filter(needsDecision)
  if (waiting.length === 0) {
    return (
      <section className="focus" aria-labelledby="decide">
        <h2 id="decide">Aucun accès d’urgence n’attend votre décision.</h2>
        <p>Chaque dossier ouvert sans code apparaît ici dès qu’il est refermé.</p>
        <div className="actions"><Button onClick={() => navigate('/hopital/verifications')}>Voir les vérifications passées</Button></div>
      </section>
    )
  }
  return (
    <section className="focus focus-amber" aria-labelledby="decide">
      <h2 id="decide">{waiting.length > 1 ? `${waiting.length} accès d’urgence attendent votre décision.` : 'Un accès d’urgence attend votre décision.'}</h2>
      <ul className="decide">
        {waiting.map((review) => (
          <li key={review.eventId}>
            <div>
              <p><b>{doctorById(review.event.doctorId).name}</b> a ouvert le dossier de <b>{patientById(review.event.patientId).name}</b> sans code.</p>
              <p className="quiet">{capital(stamp(review.event.openedAt, now))} · {serviceById(review.event.serviceId).name} · {review.event.purpose}</p>
            </div>
            <CheckStatus review={review} />
            <Button className="btn-small" onClick={() => navigate(`/hopital/verifications/${review.eventId}`)} aria-label={`Examiner l’accès de ${doctorById(review.event.doctorId).name}, ${patientById(review.event.patientId).name}`}>Examiner</Button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function RightNow({ state, log }) {
  const open = log.filter((e) => !e.closedAt)
  const request = isPending(state) ? state.pendingRequest : null
  return (
    <section className="right-now" aria-labelledby="now">
      <div className="section-head"><h2 id="now">En ce moment</h2><a className="link" href="#/hopital/acces">Journal des accès</a></div>
      {open.length === 0 && !request && <Empty>Aucun dossier n’est ouvert.</Empty>}
      <ul className="rows">
        {request && (
          <li className="now-line">
            <span className="now-dot now-wait" aria-hidden="true" />
            <div><p><DoctorLink id="souki" /> attend le code de <PatientLink id="p-fatma" /></p><p className="quiet">Demande envoyée à {time(request.createdAt)}, le dossier est encore fermé</p></div>
            <Countdown until={request.expiresAt} />
          </li>
        )}
        {open.map((event) => (
          <li key={event.id} className="now-line">
            <span className={event.kind === 'emergency' ? 'now-dot now-emergency' : 'now-dot'} aria-hidden="true" />
            <div><p><DoctorLink id={event.doctorId} /> lit le dossier de <PatientLink id={event.patientId} /></p><p className="quiet">{serviceById(event.serviceId).name}, depuis {time(event.openedAt)}{event.kind === 'emergency' ? ', accès d’urgence sans code' : ', avec le code du patient'}</p></div>
            <Countdown until={event.endsAt ?? state.activeGrant?.expiresAt ?? 0} />
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Overview() {
  const { state, now, log, today, reviews } = useHospital()
  const open = log.filter((e) => !e.closedAt).length
  const last = Math.max(17, hourOf(now))
  const hours = Array.from({ length: last - 6 }, (_, i) => i + 7).map((h) => ({
    label: `${h}`, long: h === 7 ? 'Avant 8 h' : `De ${h} h à ${h + 1} h`,
    ...split(today.filter((e) => (h === 7 ? hourOf(e.openedAt) <= 7 : hourOf(e.openedAt) === h))),
  }))
  hours[0].label = '< 8'
  const arrivals = PATIENTS.filter((p) => isPresent(p, now)).sort((a, b) => b.arrivedAt - a.arrivedAt).slice(0, 4)
  const onDuty = STAFF.filter((d) => isOnDuty(d, now) || state.suspended.includes(d.id))
  return (
    <>
      <section className="elevation" aria-labelledby="hospital">
        <div className="elevation-head">
          <h1 id="hospital" tabIndex={-1}>{HOSPITAL.name}</h1>
          <p>
            <b>{plural(today.length, 'dossier ouvert', 'dossiers ouverts')} aujourd’hui.</b>
            <span>{open ? `${open} en ce moment.` : 'Aucun en ce moment.'}</span>
            <small>{capital(weekDate(now))}, {time(now)}</small>
          </p>
        </div>
        <Facade events={today} now={now} onOpen={(event) => navigate(`/hopital/acces/${event.id}`)} />
        <div className="pavilions" style={{ '--columns': COLUMNS.map((w) => `${w}fr`).join(' ') }}>
          {SERVICES.slice(0, 3).map((s) => <Pavilion key={s.id} service={s} now={now} today={today} />)}
          <ul className="pavilion-key" aria-label="Légende de la façade">
            <li className="key-code">Dossier ouvert avec le code</li>
            <li className="key-emergency">Ouvert sans code, à vérifier</li>
            <li className="key-off">Fenêtre libre</li>
          </ul>
          {SERVICES.slice(3).map((s) => <Pavilion key={s.id} service={s} now={now} today={today} />)}
        </div>
      </section>

      <div className="page">
        <div className="lead">
          <ToDecide reviews={reviews} now={now} />
          <RightNow state={state} log={log} />
        </div>
        <div className="lead">
          <section aria-labelledby="staff">
            <div className="section-head"><h2 id="staff">Médecins en service</h2><a className="link" href="#/hopital/medecins">Les {STAFF.length} médecins</a></div>
            <table className="log">
              <caption className="sr">Médecins en service et dossiers ouverts aujourd’hui</caption>
              <thead><tr><th scope="col">Médecin</th><th scope="col" className="col-wide">Service</th><th scope="col">Présence</th><th scope="col" className="col-num">Patients</th><th scope="col" className="col-num">Dossiers ouverts</th></tr></thead>
              <tbody>
                {onDuty.map((d) => (
                  <tr key={d.id}>
                    <th scope="row"><DoctorLink id={d.id} /></th>
                    <td className="col-wide">{serviceById(d.service).name}</td>
                    <td><Duty doctor={d} now={now} state={state} /></td>
                    <td className="col-num">{PATIENTS.filter((p) => p.doctor === d.id && isPresent(p, now)).length}</td>
                    <td className="col-num">{today.filter((e) => e.doctorId === d.id).length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section aria-labelledby="hours">
            <div className="section-head"><h2 id="hours">Dossiers ouverts par heure</h2></div>
            <Columns key={dayIndex(now)} data={hours} title="Dossiers ouverts par heure, aujourd’hui" />
            <div className="section-head after"><h2>Dernières arrivées</h2><a className="link" href="#/hopital/patients">Tous les patients</a></div>
            <ul className="rows arrivals">
              {arrivals.map((p) => <li key={p.id}><span className="num">{time(p.arrivedAt)}</span><span><PatientLink id={p.id} />, {p.age} ans</span><span>{serviceById(p.service).name}, {p.room}</span></li>)}
            </ul>
          </section>
        </div>
        <section aria-labelledby="latest">
          <div className="section-head"><h2 id="latest">Derniers accès</h2><a className="link" href="#/hopital/acces">Tout le journal</a></div>
          <LogTable events={log.slice(0, 8)} now={now} reviews={reviews} caption="Les huit derniers accès" dates />
        </section>
      </div>
    </>
  )
}
