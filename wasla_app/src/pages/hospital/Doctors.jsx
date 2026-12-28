import { useState } from 'react'
import { capital, longDate, relativeDay, shortWeekDate, stamp, time } from '../../format.js'
import { dayIndex, doctorById, HOSPITAL, isOnDuty, isPresent, onDay, PATIENTS, patientsAt, serviceById, SERVICES, STAFF, startOfDay } from '../../hospital.js'
import { DAY } from '../../fixtures.js'
import { dispatch, navigate } from '../../store.js'
import { Button, Dialog, Empty } from '../../ui/bits.jsx'
import { PageHead } from '../../ui/Shell.jsx'
import { Breadcrumb, CheckStatus, Columns, DoctorLink, Duty, LogTable, PatientLink, plural, Select, ServiceLink, split, useHospital } from './parts.jsx'

export const lastDays = (events, now, count) => Array.from({ length: count }, (_, i) => {
  const t = startOfDay(now) - (count - 1 - i) * DAY + DAY / 2
  return { label: shortWeekDate(t).split(' ')[1].replace('er', ''), long: capital(shortWeekDate(t)), ...split(onDay(events, dayIndex(t))) }
})

export function DoctorTable({ doctors, hospital, caption, service = true }) {
  const { state, now, log } = hospital
  const week = startOfDay(now) - 6 * DAY
  return (
    <table className="log roomy">
      <caption className="sr">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Médecin</th>{service && <th scope="col" className="col-wide">Service</th>}<th scope="col">Présence</th>
          <th scope="col" className="col-num">Patients</th><th scope="col" className="col-num">Aujourd’hui</th>
          <th scope="col" className="col-num col-wide">7 jours</th><th scope="col" className="col-num col-wide">Sans code</th><th scope="col" className="col-end col-wide">Dernier accès</th>
        </tr>
      </thead>
      <tbody>
        {doctors.map((d) => {
          const own = log.filter((e) => e.doctorId === d.id)
          const recent = own.filter((e) => e.openedAt >= week)
          return (
            <tr key={d.id}>
              <th scope="row"><DoctorLink id={d.id} /><small>{d.title}</small></th>
              {service && <td className="col-wide">{serviceById(d.service).name}</td>}
              <td><Duty doctor={d} now={now} state={state} /></td>
              <td className="col-num">{PATIENTS.filter((p) => p.doctor === d.id && isPresent(p, now)).length}</td>
              <td className="col-num">{own.filter((e) => e.openedAt >= startOfDay(now)).length}</td>
              <td className="col-num col-wide">{recent.length}</td>
              <td className="col-num col-wide">{split(recent).emergency}</td>
              <td className="col-end col-wide">{own[0] ? capital(stamp(own[0].openedAt, now)) : 'Aucun'}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function DoctorList({ hospital }) {
  const [service, setService] = useState('')
  const [duty, setDuty] = useState('')
  const list = STAFF.filter((d) => (!service || d.service === service) && (!duty || isOnDuty(d, hospital.now)))
  return (
    <div className="page">
      <PageHead title="Médecins">Qui est habilité à ouvrir un dossier, et ce que chacun a ouvert.</PageHead>
      <div className="filter-row">
        <Select label="Service" value={service} onChange={setService}><option value="">Tous les services</option>{SERVICES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
        <Select label="Présence" value={duty} onChange={setDuty}><option value="">Tous</option><option value="on">En service maintenant</option></Select>
        <p className="filter-count" role="status">{plural(list.length, 'médecin')}</p>
      </div>
      {list.length ? <DoctorTable doctors={list} hospital={hospital} caption="Médecins habilités" /> : <Empty>Aucun médecin de ce service n’est en service maintenant.</Empty>}
    </div>
  )
}

function SuspendDialog({ doctor, onClose }) {
  return (
    <Dialog title={`Suspendre l’habilitation du ${doctor.name} ?`} onClose={onClose}>
      <p>Le dossier ouvert se referme et les codes en attente ne servent plus. Aucun autre dossier ne pourra être ouvert, même en urgence, jusqu’au rétablissement.</p>
      <div className="actions">
        <Button kind="danger" onClick={() => { dispatch({ type: 'SUSPEND', doctorId: doctor.id }); onClose() }}>Suspendre l’habilitation</Button>
        <Button onClick={onClose}>Annuler</Button>
      </div>
    </Dialog>
  )
}

function Doctor({ doctor, hospital }) {
  const { state, now, log, reviews } = hospital
  const [asking, setAsking] = useState(false)
  const own = log.filter((e) => e.doctorId === doctor.id)
  const patients = patientsAt(now).filter((p) => p.doctor === doctor.id && isPresent(p, now)).sort((a, b) => b.arrivedAt - a.arrivedAt)
  const checks = reviews.filter((r) => r.event.doctorId === doctor.id)
  const suspended = state.suspended.includes(doctor.id)
  return (
    <div className="page">
      <Breadcrumb href="#/hopital/medecins">Tous les médecins</Breadcrumb>
      <header className="profile">
        <span className="portrait" aria-hidden="true">{doctor.name.replace('Dr ', '').split(' ').map((w) => w[0]).join('')}</span>
        <div>
          <h1 tabIndex={-1}>{doctor.name}</h1>
          <p>{doctor.title}, <ServiceLink id={doctor.service} /></p>
        </div>
        <dl>
          <div><dt>Présence</dt><dd><Duty doctor={doctor} now={now} state={state} /></dd></div>
          <div><dt>Habilitation</dt><dd>{suspended ? 'Suspendue' : `Active depuis le ${longDate(doctor.since)}`}</dd></div>
          <div><dt>Dossiers ouverts</dt><dd>{own.length ? `${own.length}, dont ${split(own).emergency} sans code` : 'Aucun pour le moment'}</dd></div>
        </dl>
        {suspended
          ? <Button kind="primary" onClick={() => dispatch({ type: 'REINSTATE', doctorId: doctor.id })}>Rétablir l’habilitation</Button>
          : <Button kind="danger" onClick={() => setAsking(true)}>Suspendre l’habilitation</Button>}
      </header>
      <div className="lead">
        <section aria-labelledby="own-patients">
          <div className="section-head"><h2 id="own-patients">Ses patients</h2></div>
          {patients.length === 0 ? <Empty>Aucun patient en ce moment.</Empty> : (
            <table className="log">
              <caption className="sr">Patients de {doctor.name}</caption>
              <thead><tr><th scope="col">Patient</th><th scope="col">Chambre</th><th scope="col">Arrivée</th><th scope="col" className="col-end">Dernier accès</th></tr></thead>
              <tbody>
                {patients.map((p) => {
                  const last = log.find((e) => e.patientId === p.id)
                  return (
                    <tr key={p.id}>
                      <th scope="row"><PatientLink id={p.id} /><small>{p.age} ans</small></th><td>{p.room}</td><td>{capital(stamp(p.arrivedAt, now))}</td>
                      <td className="col-end">{!last ? 'Dossier jamais ouvert' : last.closedAt ? <>{capital(stamp(last.openedAt, now))}<small>{doctorById(last.doctorId).name}</small></> : <b className="live">En cours</b>}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </section>
        <section aria-labelledby="own-days">
          <div className="section-head"><h2 id="own-days">Ses accès, sur 7 jours</h2></div>
          {own.length ? <Columns data={lastDays(own, now, 7)} title={`Dossiers ouverts par ${doctor.name}, sur 7 jours`} height={120} /> : <Empty>Aucun accès enregistré.</Empty>}
          {checks.length > 0 && (
            <>
              <div className="section-head after"><h2>Ses accès d’urgence</h2></div>
              <ul className="rows plain">{checks.map((r) => <li key={r.eventId}><a className="link" href={`#/hopital/verifications/${r.eventId}`}>{capital(stamp(r.event.openedAt, now))}</a><CheckStatus review={r} /></li>)}</ul>
            </>
          )}
        </section>
      </div>
      <section aria-labelledby="own-log">
        <div className="section-head"><h2 id="own-log">Historique des accès</h2></div>
        <LogTable events={own} now={now} reviews={reviews} without={['doctor', 'service']} limit={10} dates caption={`Accès de ${doctor.name}`} empty={`${doctor.name} n’a encore ouvert aucun dossier au ${HOSPITAL.name}.`} />
      </section>
      {asking && <SuspendDialog doctor={doctor} onClose={() => setAsking(false)} />}
    </div>
  )
}

export function Doctors({ id }) {
  const hospital = useHospital()
  const doctor = doctorById(id)
  return doctor ? <Doctor key={id} doctor={doctor} hospital={hospital} /> : <DoctorList hospital={hospital} />
}

export function Service({ id }) {
  const hospital = useHospital()
  const { now, log, reviews } = hospital
  const service = serviceById(id)
  if (!service) return <DoctorList hospital={hospital} />
  const events = log.filter((e) => e.serviceId === id)
  const patients = PATIENTS.filter((p) => p.service === id && isPresent(p, now)).sort((a, b) => b.arrivedAt - a.arrivedAt)
  return (
    <div className="page">
      <Breadcrumb href="#/hopital">Tout l’hôpital</Breadcrumb>
      <PageHead title={service.name}>Wasla est utilisé dans ce service depuis le {longDate(service.since)}.</PageHead>
      <nav className="service-tabs" aria-label="Services">
        {SERVICES.map((s) => <a key={s.id} href={`#/hopital/service/${s.id}`} aria-current={s.id === id ? 'page' : undefined}>{s.name}</a>)}
      </nav>
      <section aria-labelledby="team">
        <div className="section-head"><h2 id="team">L’équipe</h2></div>
        <DoctorTable doctors={STAFF.filter((d) => d.service === id)} hospital={hospital} service={false} caption={`Médecins, ${service.name}`} />
      </section>
      <div className="lead">
        <section aria-labelledby="service-patients">
          <div className="section-head"><h2 id="service-patients">{plural(patients.length, 'patient présent', 'patients présents')}</h2></div>
          <table className="log">
            <caption className="sr">Patients présents, {service.name}</caption>
            <thead><tr><th scope="col">Patient</th><th scope="col">Chambre</th><th scope="col">Médecin</th><th scope="col" className="col-end">Arrivée</th></tr></thead>
            <tbody>
              {patients.map((p) => (
                <tr key={p.id}><th scope="row"><PatientLink id={p.id} /><small>{p.age} ans</small></th><td>{p.room}</td><td>{p.doctor ? <DoctorLink id={p.doctor} /> : 'À attribuer'}</td><td className="col-end">{capital(relativeDay(p.arrivedAt, now))}, {time(p.arrivedAt)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
        <section aria-labelledby="service-days">
          <div className="section-head"><h2 id="service-days">Dossiers ouverts, sur 7 jours</h2></div>
          <Columns data={lastDays(events, now, 7)} title={`Dossiers ouverts en ${service.name}, sur 7 jours`} />
        </section>
      </div>
      <section aria-labelledby="service-log">
        <div className="section-head"><h2 id="service-log">Accès du jour</h2><Button className="btn-small" onClick={() => navigate('/hopital/acces')}>Ouvrir le journal complet</Button></div>
        <LogTable events={onDay(events, dayIndex(now))} now={now} reviews={reviews} without={['service']} caption={`Accès du jour, ${service.name}`} empty="Aucun dossier ouvert aujourd’hui dans ce service." />
      </section>
    </div>
  )
}
