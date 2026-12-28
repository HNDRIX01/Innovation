import { useState } from 'react'
import { DOCTOR } from '../fixtures.js'
import { capital, time } from '../format.js'
import { dispatch, navigate, sendCode, switchRole, useStore } from '../store.js'
import { Button, Countdown, DemoButton } from '../ui/bits.jsx'
import { PageHead } from '../ui/Shell.jsx'
import { EmergencyDialog } from './EmergencyDialog.jsx'
import { EmergencyEntry, PatientStrip } from './Lookup.jsx'

const FAILED = {
  declined: ['Fatma a refusé la demande.', 'Son dossier reste verrouillé. Parlez-en avec elle avant de refaire une demande.'],
  expired: ['Le code a expiré.', 'Il était valable cinq minutes. Envoyez-en un nouveau à Fatma.'],
  blocked: ['Trois codes incorrects ont été saisis.', 'Cette demande est bloquée. Envoyez un nouveau code à Fatma.'],
}

// One real input under six drawn cells, so typing, pasting and screen
// readers all work normally.
function CodeInput({ value, error }) {
  return (
    <div className="code-input">
      <input id="code" inputMode="numeric" autoComplete="one-time-code" autoFocus value={value}
        aria-invalid={Boolean(error)} aria-describedby="e-code" onChange={(e) => dispatch({ type: 'TYPE_CODE', value: e.target.value })} />
      <div aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} data-next={i === Math.min(value.length, 5) || undefined} style={{ '--i': i }}>{value[i] && <b key={value[i]}>{value[i]}</b>}</span>
        ))}
      </div>
    </div>
  )
}

const PROGRESS = {
  sending: (by) => `Envoi du ${by} en cours…`,
  sent: (by) => `${by} envoyé.`,
  delivered: (by) => `${by} reçu sur le téléphone.`,
}

// Real sending: where the message stands, never what it says.
function Transmission({ value }) {
  const by = value.channel === 'sms' ? 'SMS' : 'e-mail'
  if (value.status === 'failed') return <p className="transmission transmission-failed" role="status">{value.error ?? `Le ${by} n’est pas parti.`} Le code reste dans la boîte simulée de Fatma.</p>
  return <p className="transmission" data-status={value.status} role="status"><b>{capital(PROGRESS[value.status](by))}</b> {value.to}</p>
}

export function Verify() {
  const state = useStore()
  const { pendingRequest: request, codeDraft, inbox } = state
  const [urgent, setUrgent] = useState(false)
  const patient = state.patients[request.patientId]
  const message = inbox.find((m) => m.requestId === request.id)
  const pending = request.status === 'pending'
  const [title, text] = FAILED[request.status] ?? []

  const submit = (e) => { e.preventDefault(); dispatch({ type: 'SUBMIT_CODE' }) }
  const cancel = () => { dispatch({ type: 'CANCEL_REQUEST' }); navigate('/medecin') }
  const change = () => { dispatch({ type: 'CHANGE_PATIENT' }); navigate('/medecin/recherche') }

  return (
    <>
      <PageHead title="Demande d’accès">{request.purpose} · {DOCTOR.unit}, {DOCTOR.institution}</PageHead>
      <PatientStrip patient={patient}><Button className="btn-small" onClick={change}>Changer de patient</Button></PatientStrip>
      <div className="paths">
        {pending
          ? (
            <form className="focus" onSubmit={submit}>
              <h2><label htmlFor="code">Code communiqué par Fatma</label></h2>
              <p>{request.resent ? 'Nouveau code envoyé' : 'Code envoyé'} à {patient.contact} à {time(request.createdAt)}. Il est valable encore <Countdown until={request.expiresAt} />.</p>
              {state.transmissions[request.id] && <Transmission value={state.transmissions[request.id]} />}
              <CodeInput value={codeDraft} error={request.error} />
              <span className="error" id="e-code" role="alert">{request.error}</span>
              <div className="actions">
                <Button kind="primary" type="submit">Vérifier et ouvrir</Button>
                <Button onClick={() => sendCode(request.purpose)}>Renvoyer un code</Button>
                <Button kind="quiet" onClick={cancel}>Annuler la demande</Button>
              </div>
              <DemoButton onClick={() => switchRole('patiente', `/patiente/messages/${message.id}`)}>Ouvrir la boîte de Fatma</DemoButton>
            </form>
          )
          : (
            <section className="focus focus-amber" role="alert">
              <h2>{title}</h2>
              <p>{text}</p>
              <div className="actions">
                {request.status === 'declined'
                  ? <Button kind="primary" onClick={() => { dispatch({ type: 'CHANGE_PATIENT' }); dispatch({ type: 'LOOKUP', query: patient.id }); navigate('/medecin/recherche') }}>Refaire une demande</Button>
                  : <Button kind="primary" onClick={() => sendCode(request.purpose)}>Envoyer un nouveau code</Button>}
                <Button onClick={cancel}>Fermer la demande</Button>
              </div>
            </section>
          )}
        <EmergencyEntry onOpen={() => setUrgent(true)} />
      </div>
      {urgent && <EmergencyDialog onClose={() => setUrgent(false)} />}
    </>
  )
}
