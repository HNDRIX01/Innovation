import { useState } from 'react'
import { Lock } from 'lucide-react'
import { CIN_LENGTH, PATIENT, PURPOSES } from '../fixtures.js'
import { cinDigits, isSuspended } from '../rules.js'
import { dispatch, navigate, sendCode, useStore } from '../store.js'
import { Button, Choice } from '../ui/bits.jsx'
import { PageHead } from '../ui/Shell.jsx'
import { EmergencyDialog } from './EmergencyDialog.jsx'

export function PatientStrip({ patient, children }) {
  return (
    <div className="strip">
      <Lock size={20} aria-hidden="true" />
      <p><b>{patient.name}</b>{patient.age} ans · {patient.city}</p>
      <p><span className="num">{patient.cin}</span>{patient.contact}</p>
      {children}
    </div>
  )
}

// The doctor types the number of the identity card: eight digits.
export function CinField({ label, query, setQuery, onSearch, problem }) {
  return (
    <form className="focus lookup" onSubmit={(e) => { e.preventDefault(); onSearch(query) }}>
      <label htmlFor="patient-cin">{label}</label>
      <div>
        <input id="patient-cin" value={query} inputMode="numeric" placeholder="8 chiffres" autoComplete="off" spellCheck="false"
          aria-invalid={Boolean(problem)} aria-describedby="e-cin" onChange={(e) => setQuery(cinDigits(e.target.value))} />
        <Button kind="primary" type="submit">Rechercher</Button>
      </div>
      <span className="error" id="e-cin" role="alert">{problem}</span>
      <button type="button" className="link" onClick={() => { setQuery(PATIENT.id); document.getElementById('patient-cin').focus() }}>Utiliser le cas de Fatma</button>
    </form>
  )
}

function cinProblem(query) {
  const missing = CIN_LENGTH - cinDigits(query).length
  if (missing === CIN_LENGTH) return 'Saisissez les huit chiffres du CIN.'
  if (missing > 0) return `Un CIN compte huit chiffres. Il en manque ${missing}.`
  return 'Aucun patient trouvé avec ce CIN. Vérifiez les chiffres avec le patient, puis réessayez.'
}

export function SuspendedNotice() {
  return (
    <section className="focus focus-amber" aria-labelledby="suspended">
      <h2 id="suspended">Votre habilitation est suspendue.</h2>
      <p>L’établissement a fermé votre accès aux dossiers, urgences comprises. Contactez la direction médicale pour la rétablir.</p>
    </section>
  )
}

export function Lookup() {
  const state = useStore()
  const { lookup, activeGrant, pendingRequest } = state
  const [query, setQuery] = useState(lookup?.query ?? '')
  const [purpose, setPurpose] = useState(state.settings.medecin.defaultPurpose)
  const [urgent, setUrgent] = useState(false)
  const patient = lookup?.patientId && state.patients[lookup.patientId]

  if (activeGrant || pendingRequest) {
    const path = activeGrant ? '/medecin/dossier' : '/medecin/acces'
    return (
      <>
        <PageHead title="Rechercher un patient" />
        <section className="focus">
          <h2>{activeGrant ? 'Le dossier de Fatma B. est encore ouvert.' : 'Une demande est en cours pour Fatma B.'}</h2>
          <p>{activeGrant ? 'Terminez cette consultation avant de chercher un autre patient.' : 'Changer de patient annule cette demande et son code.'}</p>
          <div className="actions">
            <Button kind="primary" onClick={() => navigate(path)}>{activeGrant ? 'Reprendre la consultation' : 'Revenir à la demande'}</Button>
            {!activeGrant && <Button onClick={() => { dispatch({ type: 'CHANGE_PATIENT' }); setQuery('') }}>Changer de patient</Button>}
          </div>
        </section>
      </>
    )
  }

  if (isSuspended(state)) return <><PageHead title="Rechercher un patient" /><SuspendedNotice /></>
  return (
    <>
      <PageHead title="Rechercher un patient">Le CIN compte huit chiffres. Il figure sur la carte d’identité du patient.</PageHead>
      {!patient && (
        <CinField label="CIN du patient" query={query} setQuery={setQuery} onSearch={(value) => dispatch({ type: 'LOOKUP', query: value })}
          problem={lookup && cinProblem(lookup.query)} />
      )}
      {patient && (
        <>
          <PatientStrip patient={patient}>
            <Button className="btn-small" onClick={() => { dispatch({ type: 'CHANGE_PATIENT' }); setQuery('') }}>Changer de patient</Button>
          </PatientStrip>
          {!lookup.confirmed
            ? (
              <section className="focus" aria-labelledby="identity">
                <h2 id="identity">Est-ce bien la personne devant vous ?</h2>
                <p>Vérifiez le nom, l’âge et la ville avec la patiente. Son dossier reste verrouillé.</p>
                <div className="actions"><Button kind="primary" onClick={() => dispatch({ type: 'CONFIRM_IDENTITY' })}>Oui, c’est Fatma B.</Button></div>
              </section>
            )
            : (
              <div className="paths">
                <section className="focus" aria-labelledby="ask">
                  <h2 id="ask">Demander l’accès</h2>
                  <p>Fatma reçoit un code à six chiffres. Elle choisit de vous le donner ou de refuser.</p>
                  <Choice legend="Motif" name="purpose" options={PURPOSES} value={purpose} onChange={setPurpose} />
                  <div className="actions"><Button kind="primary" onClick={() => sendCode(purpose)}>Envoyer le code à la patiente</Button></div>
                </section>
                <EmergencyEntry onOpen={() => setUrgent(true)} />
              </div>
            )}
        </>
      )}
      {urgent && <EmergencyDialog onClose={() => setUrgent(false)} />}
    </>
  )
}

export function EmergencyEntry({ onOpen }) {
  return (
    <section className="emergency-entry" aria-labelledby="urgent">
      <h2 id="urgent">La patiente ne peut pas répondre ?</h2>
      <p>Le résumé d’urgence s’ouvre sans code, sur motif écrit. L’accès est vérifié ensuite.</p>
      <Button kind="amber" onClick={onOpen}>Accès d’urgence</Button>
    </section>
  )
}
