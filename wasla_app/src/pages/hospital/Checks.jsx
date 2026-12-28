import { useState } from 'react'
import { EXAMPLES } from '../../fixtures.js'
import { capital, stamp, time } from '../../format.js'
import { doctorById, HOSPITAL, needsDecision, patientById, serviceById } from '../../hospital.js'
import { dispatch, navigate } from '../../store.js'
import { Button, Empty } from '../../ui/bits.jsx'
import { PageHead } from '../../ui/Shell.jsx'
import { Breadcrumb, CheckStatus, DoctorLink, PatientLink, ServiceLink, useHospital } from './parts.jsx'

function CheckRows({ reviews, now, empty }) {
  if (reviews.length === 0) return <Empty>{empty}</Empty>
  return (
    <ul className="rows checks">
      {reviews.map((r) => (
        <li key={r.eventId}>
          <span className="num">{capital(stamp(r.event.openedAt, now))}</span>
          <div><a className="link" href={`#/hopital/verifications/${r.eventId}`}>{doctorById(r.event.doctorId).name}, dossier de {patientById(r.event.patientId).name}</a><small>{serviceById(r.event.serviceId).name} · {r.event.purpose}</small></div>
          <CheckStatus review={r} />
        </li>
      ))}
    </ul>
  )
}

function Question({ eventId }) {
  const [text, setText] = useState(EXAMPLES.question)
  const [error, setError] = useState('')
  return (
    <form onSubmit={(e) => {
      e.preventDefault()
      if (!text.trim()) return setError('Écrivez la question avant de l’envoyer.')
      dispatch({ type: 'REQUEST_DETAILS', eventId, question: text })
    }}>
      <label className="field">Question au médecin
        <textarea rows={3} maxLength={400} value={text} aria-describedby="e-question" onChange={(e) => { setText(e.target.value); setError('') }} />
        <span className="error" id="e-question" role="alert">{error}</span>
      </label>
      <div className="actions"><Button kind="primary" type="submit">Demander des précisions</Button></div>
    </form>
  )
}

function Decision({ review }) {
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const answered = review.status === 'answered'
  const close = (verdict) => {
    if (verdict === 'unjustified' && !comment.trim()) return setError('Expliquez pourquoi l’accès n’est pas justifié.')
    dispatch({ type: 'CLOSE_REVIEW', eventId: review.eventId, verdict, comment })
  }
  return (
    <div>
      {answered && (
        <label className="field">Commentaire
          <textarea rows={3} maxLength={400} value={comment} aria-describedby="e-comment" onChange={(e) => { setComment(e.target.value); setError('') }} />
          <span className="error" id="e-comment" role="alert">{error}</span>
        </label>
      )}
      <div className="actions">
        <Button kind={answered ? 'primary' : 'line'} onClick={() => close('justified')}>Classer comme justifié</Button>
        {answered && <Button kind="danger" onClick={() => close('unjustified')}>Non justifié</Button>}
      </div>
    </div>
  )
}

function Check({ review, now }) {
  const { event } = review
  const steps = [
    { at: event.openedAt, title: 'Dossier ouvert sans code', text: event.justification },
    event.closedAt && { at: event.closedAt, title: 'Dossier refermé', text: `Après ${Math.max(1, Math.round((event.closedAt - event.openedAt) / 60_000))} min de lecture.` },
    review.requestedAt && { at: review.requestedAt, title: 'Précisions demandées', text: review.question ?? EXAMPLES.question },
    review.answeredAt && { at: review.answeredAt, title: `Réponse du ${doctorById(event.doctorId).name}`, text: review.answer },
    review.closedAt && { at: review.closedAt, title: review.verdict === 'justified' ? 'Accès classé comme justifié' : 'Accès classé comme non justifié', text: review.comment || `Décision de la ${HOSPITAL.office.toLowerCase()}.` },
  ].filter(Boolean)
  return (
    <div className="page">
      <Breadcrumb href="#/hopital/verifications">Toutes les vérifications</Breadcrumb>
      <header className="profile">
        <div><h1 tabIndex={-1}>Accès d’urgence du {doctorById(event.doctorId).name}</h1><p>{capital(stamp(event.openedAt, now))} · {event.purpose}</p></div>
        <dl>
          <div><dt>Médecin</dt><dd><DoctorLink id={event.doctorId} /></dd></div>
          <div><dt>Patient</dt><dd><PatientLink id={event.patientId} /></dd></div>
          <div><dt>Service</dt><dd><ServiceLink id={event.serviceId} /></dd></div>
          <div><dt>Vérification</dt><dd><CheckStatus review={review} /></dd></div>
        </dl>
      </header>
      <div className="lead">
        <section aria-labelledby="facts">
          <div className="section-head"><h2 id="facts">Les faits, dans l’ordre</h2></div>
          <ol className="timeline">{steps.map((s) => <li key={s.title}><span className="num">{capital(stamp(s.at, now))}</span><b>{s.title}</b><p>{s.text}</p></li>)}</ol>
        </section>
        {review.status === 'closed'
          ? <section className="focus"><h2>Vérification terminée.</h2><p>Le médecin voit cette décision. Elle reste jointe au journal, et le patient la retrouve dans le sien.</p><div className="actions"><Button onClick={() => navigate('/hopital/verifications')}>Revenir aux vérifications</Button></div></section>
          : !event.closedAt
            ? <section className="focus focus-amber"><h2>Le dossier est encore ouvert.</h2><p>Le médecin n’a pas à attendre votre avis pour soigner. Vous pourrez vérifier cet accès dès qu’il sera refermé.</p></section>
            : review.status === 'requested'
              ? <section className="focus"><h2>La question est partie.</h2><p>{doctorById(event.doctorId).name} l’a reçue {stamp(review.requestedAt, now)}. Sa réponse apparaîtra ici.</p></section>
              : (
                <section className="focus focus-amber" aria-labelledby="decision">
                  <h2 id="decision">{review.status === 'answered' ? 'Cet accès était-il justifié ?' : 'La justification suffit-elle ?'}</h2>
                  <p>{review.status === 'answered' ? 'Le médecin a répondu. Votre décision est définitive et inscrite au journal.' : 'Classez l’accès si le motif est clair, ou posez une question au médecin.'}</p>
                  <Decision review={review} />
                  {review.status === 'scheduled' && <Question eventId={review.eventId} />}
                </section>
              )}
      </div>
    </div>
  )
}

export function Checks({ id }) {
  const { now, reviews } = useHospital()
  const review = reviews.find((r) => r.eventId === id)
  if (review) return <Check key={id} review={review} now={now} />
  const decide = reviews.filter(needsDecision)
  const waiting = reviews.filter((r) => r.status === 'requested' || (r.status === 'scheduled' && !r.event.closedAt))
  const done = reviews.filter((r) => r.status === 'closed')
  return (
    <div className="page">
      <PageHead title="Vérifications">Un médecin peut ouvrir un dossier sans code quand le patient ne peut pas répondre. L’établissement vérifie après coup, sans jamais retarder les soins.</PageHead>
      <section aria-labelledby="c-decide"><div className="section-head"><h2 id="c-decide">À décider</h2></div><CheckRows reviews={decide} now={now} empty="Rien à décider pour le moment." /></section>
      <section aria-labelledby="c-wait"><div className="section-head"><h2 id="c-wait">En attente</h2></div><CheckRows reviews={waiting} now={now} empty="Aucune réponse attendue." /></section>
      <section aria-labelledby="c-done"><div className="section-head"><h2 id="c-done">Terminées</h2></div><CheckRows reviews={done} now={now} empty="Aucune vérification terminée." /></section>
      <p className="quiet">Dernière mise à jour à {time(now)}.</p>
    </div>
  )
}
