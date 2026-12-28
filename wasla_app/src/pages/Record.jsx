import { useRef, useState } from 'react'
import { Lock } from 'lucide-react'
import { DOCTOR, EXAMPLES, EXAMS, PATIENT } from '../fixtures.js'
import { date, time } from '../format.js'
import { isEmergency } from '../rules.js'
import { dispatch, navigate, now, useStore } from '../store.js'
import { AccessKind, Button, Countdown } from '../ui/bits.jsx'
import { Notifications, PageHead } from '../ui/Shell.jsx'
import { Allergy, Brief, Documents, ExamPanel, Journey, Notes } from './RecordParts.jsx'

// A report is an address under the record, so Back closes it.
function useExam(base, ref) {
  const trigger = useRef(null)
  const open = (id, element) => { trigger.current = element; navigate(`${base}/${id}`, { replace: Boolean(ref) }) }
  const close = () => {
    const back = trigger.current
    trigger.current = null
    if (back) { window.history.back(); setTimeout(() => back.isConnected && back.focus(), 60) }
    else navigate(base, { replace: true })
  }
  return { exam: EXAMS.find((e) => e.ref === ref), open, close }
}

function NoteEditor({ onClose }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  function save(e) {
    e.preventDefault()
    if (!text.trim()) return setError('Écrivez la note avant de l’enregistrer.')
    dispatch({ type: 'ADD_NOTE', text })
    onClose()
  }
  return (
    <form className="note-editor" onSubmit={save}>
      <label className="field">Nouvelle note
        <textarea autoFocus rows={3} maxLength={400} value={text} aria-describedby="e-note" onChange={(e) => { setText(e.target.value); setError('') }} />
        <span className="error" id="e-note" role="alert">{error}</span>
      </label>
      <button type="button" className="link" onClick={() => { setText(EXAMPLES.note); setError('') }}>Utiliser un exemple</button>
      <div className="actions">
        <Button kind="primary" className="btn-small" type="submit">Enregistrer la note</Button>
        <Button className="btn-small" onClick={onClose}>Annuler</Button>
      </div>
    </form>
  )
}

const CLOSED = {
  patient: (at) => ['Fatma a retiré l’accès', `Son dossier est refermé depuis ${time(at)}. Demandez-lui un nouveau code si elle est d’accord.`],
  suspended: () => ['Votre habilitation est suspendue', 'L’établissement a refermé ce dossier. Contactez la direction médicale.'],
  timeout: (at) => ['La session a expiré', `Le dossier s’est refermé à ${time(at)}, après 15 minutes.`],
}

function Locked() {
  const { lastClosure } = useStore()
  const [title, text] = CLOSED[lastClosure?.cause]?.(lastClosure.at)
    ?? ['Ce dossier est verrouillé', 'Il faut un code de la patiente, ou un accès d’urgence justifié, pour l’ouvrir.']
  return (
    <div className="locked">
      <Lock size={30} aria-hidden="true" />
      <h1 tabIndex={-1}>{title}</h1>
      <p>{text}</p>
      <div className="actions">
        <Button kind="primary" onClick={() => navigate('/medecin/recherche')}>Rechercher un patient</Button>
        <Button onClick={() => navigate('/medecin')}>Tableau de bord</Button>
      </div>
    </div>
  )
}

function endAccess() {
  dispatch({ type: 'END_ACCESS' })
  navigate('/medecin')
}

export function DoctorRecord({ examRef }) {
  const state = useStore()
  const { exam, open, close } = useExam('/medecin/dossier', examRef)
  const [writing, setWriting] = useState(false)
  const grant = state.activeGrant
  // Checked here again, against the clock, before any clinical data is drawn.
  if (!grant || now() >= grant.expiresAt) return <Locked />

  const patient = state.patients[grant.patientId]
  const urgent = isEmergency(grant)
  return (
    <div className="record-page" data-panel={exam ? '' : undefined}>
      <article className={urgent ? 'sheet record is-emergency' : 'sheet record'}>
        {urgent && <p className="emergency-band"><b>Accès d’urgence · Vérification ultérieure prévue</b><span>Lecture seule</span></p>}
        <header className="record-head">
          <div>
            <h1 tabIndex={-1}>{patient.name}</h1>
            <p>{patient.age} ans · {patient.city} · {patient.cin}</p>
          </div>
          <Allergy />
        </header>
        {urgent
          ? <><Brief heading="h2" /><Documents exams={patient.exams} onOpen={open} title="Comptes rendus antérieurs" /></>
          : (
            <>
              <Journey exams={patient.exams} onOpen={open} today={{ at: patient.arrivedAt, text: 'Consultation en cours' }} />
              <Brief heading="h2" />
              <div className="record-columns">
                <Documents exams={patient.exams} onOpen={open} />
                <section className="today" aria-labelledby="today">
                  <div className="section-head"><h2 id="today">Consultation du {date(patient.arrivedAt)}</h2></div>
                  <p className="prior">Un examen antérieur est disponible : <button type="button" className="link" onClick={(e) => open('SOU-0311', e.currentTarget)}>échographie du 11 mars, Sousse</button></p>
                  <Notes notes={state.notes} />
                  {writing
                    ? <NoteEditor onClose={() => setWriting(false)} />
                    : <Button className="btn-small" onClick={() => setWriting(true)}>Ajouter une note</Button>}
                </section>
              </div>
            </>
          )}
        <footer className="trace">
          <AccessKind kind={grant.kind} />
          <span className="trace-who">{DOCTOR.name}, {DOCTOR.unit}, {DOCTOR.institution} · {time(grant.openedAt)} · {grant.purpose}</span>
          <span>Reste <Countdown until={grant.expiresAt} /></span>
          <Button kind="primary" onClick={endAccess}>Terminer la consultation</Button>
        </footer>
      </article>
      {exam && <ExamPanel exam={exam} onClose={close} />}
    </div>
  )
}

export function PatientRecord({ examRef }) {
  const state = useStore()
  const { exam, open, close } = useExam('/patiente/dossier', examRef)
  const patient = state.patients[PATIENT.id]
  const active = state.activeGrant && !isEmergency(state.activeGrant)
  return (
    <div className="record-page" data-panel={exam ? '' : undefined}>
      <article className="sheet record">
        <header className="record-head">
          <div>
            <h1 tabIndex={-1}>Mon dossier</h1>
            <p>{patient.name} · {patient.age} ans · {patient.city} · {patient.cin}</p>
          </div>
          <Allergy />
          <Notifications />
        </header>
        <Journey exams={patient.exams} onOpen={open} today={{ at: patient.arrivedAt, text: active ? 'Consultation en cours' : 'Passage aux urgences' }} />
        <Brief heading="h2" />
        <div className="record-columns">
          <Documents exams={patient.exams} onOpen={open} title="Mes documents" />
          <section className="today" aria-labelledby="today">
            <div className="section-head"><h2 id="today">Notes des médecins</h2></div>
            {state.notes.length ? <Notes notes={state.notes} /> : <p className="empty">Aucune note pour le moment.</p>}
          </section>
        </div>
      </article>
      {exam && <ExamPanel exam={exam} onClose={close} />}
    </div>
  )
}
