import { useState } from 'react'
import { DOCTOR, EXAMPLES } from '../fixtures.js'
import { HOSPITAL } from '../hospital.js'
import { capital, stamp } from '../format.js'
import { dispatch, useNow, useStore } from '../store.js'
import { Button, Empty } from '../ui/bits.jsx'
import { PageHead } from '../ui/Shell.jsx'
import { reviewLabel } from './Ledger.jsx'

function Answer({ eventId }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  function submit(e) {
    e.preventDefault()
    if (!text.trim()) return setError('Écrivez votre réponse avant de l’envoyer.')
    dispatch({ type: 'ANSWER_REVIEW', eventId, text })
  }
  return (
    <form onSubmit={submit}>
      <label className="field">Votre réponse
        <textarea rows={3} maxLength={500} value={text} aria-describedby="e-answer" onChange={(e) => { setText(e.target.value); setError('') }} />
        <span className="error" id="e-answer" role="alert">{error}</span>
      </label>
      <button type="button" className="link" onClick={() => { setText(EXAMPLES.answer); setError('') }}>Utiliser un exemple</button>
      <div className="actions"><Button kind="primary" type="submit">Envoyer la réponse</Button></div>
    </form>
  )
}

function Review({ review, event, now }) {
  return (
    <section className={review.status === 'requested' ? 'focus focus-amber review' : 'focus review'} aria-labelledby={`review-${event.id}`}>
      <div className="section-head"><h2 id={`review-${event.id}`}>Fatma B., {stamp(event.openedAt, now)}</h2><b className={`review-status review-${review.verdict ?? review.status}`}>{reviewLabel(review)}</b></div>
      <dl className="facts">
        <div><dt>Motif</dt><dd>{event.purpose}</dd></div>
        <div><dt>Justification</dt><dd>{event.justification}</dd></div>
        <div><dt>Accès</dt><dd>{event.closedAt ? `Fermé ${stamp(event.closedAt, now)}` : 'En cours, vous pouvez continuer à lire le résumé'}</dd></div>
      </dl>
      {review.status === 'scheduled' && <p>Rien à faire maintenant. L’établissement vous écrira s’il a besoin de précisions.</p>}
      {review.status === 'requested' && (
        <>
          <blockquote>
            <p>{review.question ?? `Bonjour ${DOCTOR.name}, pouvez-vous préciser pourquoi la patiente ne pouvait pas donner de code, et ce que vous avez consulté ?`}</p>
            <footer>{review.askedBy ? HOSPITAL.office : 'Vérification des accès'}, {DOCTOR.institution}{review.askedBy ? '' : ' (simulé)'}. {capital(stamp(review.requestedAt, now))}.</footer>
          </blockquote>
          <Answer eventId={event.id} />
        </>
      )}
      {review.answer && <blockquote><p>{review.answer}</p><footer>{DOCTOR.name}, {stamp(review.answeredAt, now)}.</footer></blockquote>}
      {review.status === 'closed' && (
        <blockquote>
          <p>{review.verdict === 'justified' ? 'L’accès est classé comme justifié.' : 'L’accès est classé comme non justifié.'} {review.comment}</p>
          <footer>{HOSPITAL.office}, {DOCTOR.institution}. {capital(stamp(review.closedAt, now))}.</footer>
        </blockquote>
      )}
    </section>
  )
}

export function Reviews({ eventId }) {
  const state = useStore()
  const now = useNow()
  const list = eventId && state.reviews.some((r) => r.eventId === eventId) ? state.reviews.filter((r) => r.eventId === eventId) : state.reviews
  return (
    <>
      <PageHead title="Suivi des accès">Les accès ouverts sans code sont vérifiés après coup par l’établissement.</PageHead>
      {list.length === 0 && <Empty>Aucun accès d’urgence à suivre.</Empty>}
      {list.map((review) => <Review key={review.eventId} review={review} now={now} event={state.auditEvents.find((e) => e.id === review.eventId)} />)}
      {list.length < state.reviews.length && <a className="link" href="#/medecin/suivi">Voir tous les accès d’urgence</a>}
    </>
  )
}
