import { useState } from 'react'
import { Lock } from 'lucide-react'
import { capital, relativeDay, stamp, time } from '../../format.js'
import { doctorById, FATMA, isPresent, patientById, patientsAt, serviceById, SERVICES } from '../../hospital.js'
import { isPending } from '../../rules.js'
import { Button, Countdown, Empty } from '../../ui/bits.jsx'
import { PageHead } from '../../ui/Shell.jsx'
import { Breadcrumb, DoctorLink, LogTable, PatientLink, plural, Select, ServiceLink, useHospital } from './parts.jsx'

const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

function matches(patient, query) {
  const digits = query.replace(/\D/g, '')
  // Only the end of the CIN is known here, so a full number is compared by its end.
  if (digits.length >= 4) return patient.cin.endsWith(digits.slice(-4))
  return plain(patient.name).includes(plain(query.trim()))
}

function RecordState({ patient, state, log }) {
  const last = log.find((e) => e.patientId === patient.id)
  if (last && !last.closedAt) return <b className="live">Ouvert, {doctorById(last.doctorId).name}</b>
  if (patient.id === FATMA && isPending(state)) return <span className="waiting">Code envoyé</span>
  return 'Fermé'
}

function PatientList({ hospital }) {
  const { state, now, log } = hospital
  const [query, setQuery] = useState('')
  const [service, setService] = useState('')
  const [stay, setStay] = useState('present')
  const [all, setAll] = useState(false)
  const list = patientsAt(now)
    .filter((p) => (stay === 'all' || isPresent(p, now) === (stay === 'present')) && (!service || p.service === service) && matches(p, query))
    .sort((a, b) => b.arrivedAt - a.arrivedAt)
  const shown = all ? list : list.slice(0, 30)
  return (
    <div className="page">
      <PageHead title="Patients">Les passages à l’hôpital et l’état de chaque dossier. Le contenu médical n’est pas visible ici.</PageHead>
      <div className="filter-row">
        <label className="select select-search">Nom ou fin du CIN<input value={query} placeholder="Fatma ou 4821" autoComplete="off" onChange={(e) => setQuery(e.target.value)} /></label>
        <Select label="Service" value={service} onChange={setService}><option value="">Tous les services</option>{SERVICES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
        <Select label="Passage" value={stay} onChange={setStay}><option value="present">Présents</option><option value="left">Sortis</option><option value="all">Tous depuis le 1er juin</option></Select>
        <p className="filter-count" role="status">{plural(list.length, 'patient')}</p>
      </div>
      {list.length === 0 ? <Empty>Aucun patient ne correspond. Vérifiez le nom, ou choisissez « Tous depuis le 1er juin ».</Empty> : (
        <table className="log roomy">
          <caption className="sr">Patients</caption>
          <thead><tr><th scope="col">Patient</th><th scope="col" className="col-wide">CIN</th><th scope="col" className="col-wide">Service</th><th scope="col">Médecin</th><th scope="col" className="col-wide">Arrivée</th><th scope="col" className="col-num col-wide">Accès</th><th scope="col" className="col-end">Dossier</th></tr></thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.id}>
                <th scope="row"><PatientLink id={p.id} /><small>{p.age} ans</small></th>
                <td className="num col-wide">{p.cin.replace('CIN ', '')}</td>
                <td className="col-wide">{serviceById(p.service).name}<small>{isPresent(p, now) ? p.room : `Sortie : ${relativeDay(p.leftAt, now)}`}</small></td>
                <td>{p.doctor ? <DoctorLink id={p.doctor} /> : 'À attribuer'}</td>
                <td className="col-wide">{capital(stamp(p.arrivedAt, now))}</td>
                <td className="col-num col-wide">{log.filter((e) => e.patientId === p.id).length}</td>
                <td className="col-end"><RecordState patient={p} state={state} log={log} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {shown.length < list.length && <Button className="btn-small more" onClick={() => setAll(true)}>Afficher les {list.length} patients</Button>}
    </div>
  )
}

function Patient({ patient, hospital }) {
  const { state, now, log, reviews } = hospital
  const own = log.filter((e) => e.patientId === patient.id)
  const first = own.at(-1)
  const present = isPresent(patient, now)
  const pending = patient.id === FATMA && isPending(state) ? state.pendingRequest : null
  const steps = [
    { at: patient.arrivedAt, title: 'Arrivée', text: `${serviceById(patient.service).name}, ${patient.room}` },
    first && { at: first.openedAt, title: 'Premier accès au dossier', text: `${doctorById(first.doctorId).name}, ${first.kind === 'emergency' ? 'sans code' : 'avec le code du patient'}` },
    !present && { at: patient.leftAt, title: 'Sortie', text: 'Le dossier reste au patient' },
  ].filter(Boolean)
  return (
    <div className="page">
      <Breadcrumb href="#/hopital/patients">Tous les patients</Breadcrumb>
      <header className="profile">
        <div>
          <h1 tabIndex={-1}>{patient.name}</h1>
          <p>{patient.age} ans · <span className="num">{patient.cin}</span></p>
        </div>
        <dl>
          <div><dt>Service</dt><dd><ServiceLink id={patient.service} /></dd></div>
          <div><dt>Chambre</dt><dd>{present ? patient.room : 'Sortie'}</dd></div>
          <div><dt>Médecin</dt><dd>{patient.doctor ? <DoctorLink id={patient.doctor} /> : 'À attribuer'}</dd></div>
          <div><dt>Dossier</dt><dd><RecordState patient={patient} state={state} log={log} /></dd></div>
        </dl>
      </header>
      <ol className="stay" aria-label="Passage à l’hôpital">
        {steps.map((s) => <li key={s.title}><span className="num">{capital(stamp(s.at, now))}</span><b>{s.title}</b><span>{s.text}</span></li>)}
        {present && <li className="stay-now"><span className="num">{time(now)}</span><b>{pending ? 'Un code est en attente' : 'Présent dans le service'}</b><span>{pending ? <>Demande de {doctorById('souki').name}, encore <Countdown until={pending.expiresAt} /></> : serviceById(patient.service).name}</span></li>}
      </ol>
      <div className="lead">
        <section aria-labelledby="who">
          <div className="section-head"><h2 id="who">Qui a ouvert ce dossier</h2></div>
          <LogTable events={own} now={now} reviews={reviews} without={['patient', 'service']} limit={12} dates caption={`Accès au dossier de ${patient.name}`} empty="Personne n’a ouvert ce dossier dans l’établissement." />
        </section>
        <aside className="sealed">
          <Lock size={22} aria-hidden="true" />
          <h2>Le contenu médical reste fermé.</h2>
          <p>La direction voit qui ouvre un dossier, quand et pourquoi. Les examens, les traitements et les notes ne sont lus que par un médecin, avec le code du patient ou en urgence.</p>
        </aside>
      </div>
    </div>
  )
}

export function Patients({ id }) {
  const hospital = useHospital()
  const patient = patientById(id)
  return patient && patient.arrivedAt <= hospital.now ? <Patient key={id} patient={patient} hospital={hospital} /> : <PatientList hospital={hospital} />
}
