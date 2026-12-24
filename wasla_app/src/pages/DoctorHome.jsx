import { useState } from 'react'
import { BOARD, PATIENT } from '../fixtures.js'
import { capital, time, weekDate } from '../format.js'
import { isPending } from '../rules.js'
import { dispatch, navigate, useNow, useStore } from '../store.js'
import { Button, Countdown, Empty } from '../ui/bits.jsx'
import { PageHead } from '../ui/Shell.jsx'
import { Ledger, REVIEW } from './Ledger.jsx'

function lookUp(query) {
  dispatch({ type: 'LOOKUP', query })
  navigate('/medecin/recherche')
}

function NextStep() {
  const { activeGrant: grant, pendingRequest: request } = useStore()
  const [query, setQuery] = useState('')
  if (grant) {
    return (
      <section className="focus" aria-labelledby="next">
        <h2 id="next">Le dossier de Fatma B. est ouvert.</h2>
        <p>Il se referme dans <Countdown until={grant.expiresAt} />.</p>
        <div className="actions"><Button kind="primary" onClick={() => navigate('/medecin/dossier')}>Reprendre la consultation</Button></div>
      </section>
    )
  }
  if (request) {
    return (
      <section className="focus focus-amber" aria-labelledby="next">
        <h2 id="next">{isPending({ pendingRequest: request }) ? 'Fatma a reçu un code. Demandez-le-lui.' : 'La demande d’accès n’a pas abouti.'}</h2>
        <p>{isPending({ pendingRequest: request }) ? <>Il est valable encore <Countdown until={request.expiresAt} />.</> : 'Le dossier reste verrouillé.'}</p>
        <div className="actions"><Button kind="primary" onClick={() => navigate('/medecin/acces')}>{isPending({ pendingRequest: request }) ? 'Saisir le code' : 'Voir la demande'}</Button></div>
      </section>
    )
  }
  return (
    <form className="focus lookup" onSubmit={(e) => { e.preventDefault(); lookUp(query) }}>
      <label htmlFor="patient-id">Rechercher par identifiant</label>
      <div>
        <input id="patient-id" value={query} placeholder="WAS-0000" autoComplete="off" spellCheck="false" onChange={(e) => setQuery(e.target.value)} />
        <Button kind="primary" type="submit">Rechercher</Button>
      </div>
      <button type="button" className="link" onClick={() => { setQuery(PATIENT.id); document.getElementById('patient-id').focus() }}>Utiliser le cas de Fatma</button>
    </form>
  )
}

function boardStatus(state) {
  if (state.activeGrant) return ['Dossier ouvert', 'on']
  if (isPending(state)) return ['Code envoyé', 'wait']
  if (state.pendingRequest) return ['Demande sans suite', 'wait']
  if (state.auditEvents.length) return ['Dossier consulté', 'done']
  return ['À voir', 'todo']
}

export function DoctorHome() {
  const state = useStore()
  const now = useNow()
  const { lastClosure } = state
  const [status, tone] = boardStatus(state)
  const goToFatma = () => {
    if (state.activeGrant) return navigate('/medecin/dossier')
    if (state.pendingRequest) return navigate('/medecin/acces')
    lookUp(PATIENT.id)
  }
  return (
    <>
      <PageHead title="Bonjour, Dr Souki">Urgences, CHU de Tunis. {capital(weekDate(now))}.</PageHead>
      {lastClosure && ['patient', 'timeout'].includes(lastClosure.cause) && (
        <p className="inline-alert">
          {lastClosure.cause === 'patient' ? 'Fatma a retiré l’accès à son dossier' : 'La session de consultation a expiré'} à {time(lastClosure.at)}.
          <button type="button" className="link" onClick={() => dispatch({ type: 'DISMISS_CLOSURE' })}>Compris</button>
        </p>
      )}
      <NextStep />
      <div className="columns">
        <section aria-labelledby="board">
          <div className="section-head"><h2 id="board">Patients aux urgences</h2></div>
          <ul className="rows board">
            {BOARD.map((row) => (row.patient
              ? (
                <li key={row.time} className="mine">
                  <button type="button" onClick={goToFatma}>
                    <span className="num">{row.time}</span>
                    <span><b>{PATIENT.name}</b> {PATIENT.age} ans</span>
                    <span>{row.room}</span>
                    <span>{row.doctor}</span>
                    <span className={`status status-${tone}`}>{status}</span>
                  </button>
                </li>
              )
              : (
                <li key={row.time}>
                  <span className="num">{row.time}</span>
                  <span><b>{row.name}</b> {row.age} ans</span>
                  <span>{row.room}</span>
                  <span>{row.doctor}</span>
                  <span className="status">{row.status}</span>
                </li>
              )))}
          </ul>
        </section>
        <div>
          <section aria-labelledby="recent">
            <div className="section-head"><h2 id="recent">Mes derniers accès</h2>{state.auditEvents.length > 0 && <a className="link" href="#/medecin/historique">Tout voir</a>}</div>
            <Ledger events={state.auditEvents.slice(0, 2)} empty="Aucun dossier ouvert pendant cette garde." />
          </section>
          <section aria-labelledby="reviews">
            <div className="section-head"><h2 id="reviews">Accès d’urgence à suivre</h2></div>
            {state.reviews.length === 0
              ? <Empty>Aucun accès d’urgence.</Empty>
              : (
                <ul className="rows plain">
                  {state.reviews.map((r) => (
                    <li key={r.eventId}><a className="link" href={`#/medecin/suivi/${r.eventId}`}>Fatma B.</a><span>{REVIEW[r.status]}</span></li>
                  ))}
                </ul>
              )}
          </section>
        </div>
      </div>
    </>
  )
}
