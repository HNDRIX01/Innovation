import { capital, relativeDay, time } from '../format.js'
import { notesOf, reviewOf } from '../rules.js'
import { useNow, useStore } from '../store.js'
import { AccessKind, Empty } from '../ui/bits.jsx'

export const CLOSED_BY = {
  doctor: 'terminé par le médecin',
  patient: 'retiré par Fatma',
  timeout: 'expiré après 15 minutes',
  signout: 'fermé à la déconnexion',
  suspended: 'accès suspendu par l’établissement',
}
const REVIEW = {
  scheduled: 'À examiner',
  requested: 'Précisions demandées',
  answered: 'Réponse envoyée · En attente d’examen',
  justified: 'Vérifié : accès justifié',
  unjustified: 'Vérifié : accès non justifié',
}
const PATIENT_REVIEW = {
  scheduled: 'L’établissement vérifiera cet accès.',
  requested: 'L’établissement a demandé des précisions au médecin.',
  answered: 'Le médecin a répondu. L’établissement examine l’accès.',
  justified: 'L’établissement a vérifié cet accès : il était justifié.',
  unjustified: 'L’établissement a vérifié cet accès : il n’était pas justifié.',
}
export const reviewLabel = (review, patient) => (patient ? PATIENT_REVIEW : REVIEW)[review.verdict ?? review.status]

// One line per access. Notes appear under the access they belong to.
export function Ledger({ events, empty }) {
  const state = useStore()
  const now = useNow()
  const patient = state.currentViewer === 'patiente'
  if (events.length === 0) return <Empty>{empty}</Empty>
  return (
    <ul className="rows ledger">
      {events.map((event) => {
        const review = reviewOf(state, event.id)
        return (
          <li key={event.id} className={event.kind === 'emergency' ? 'entry entry-emergency' : 'entry'}>
            <span className="entry-time"><b className="num">{time(event.openedAt)}</b><small>{capital(relativeDay(event.openedAt, now))}</small></span>
            <div>
              <p className="entry-who"><b>{patient ? event.doctor : 'Fatma B.'}</b> {event.unit}, {event.institution}</p>
              <AccessKind kind={event.kind} patient={patient} />
              <p>Motif : {event.purpose}</p>
              {event.justification && <p className="quote">{event.justification}</p>}
              {notesOf(state, event.id).map((note) => <p key={note.id} className="entry-note">Note ajoutée à {time(note.at)}</p>)}
              {review && <p className={review.verdict === 'justified' ? 'entry-review entry-settled' : 'entry-review'}>{reviewLabel(review, patient)}</p>}
            </div>
            <span className="entry-state">
              {event.closedAt ? <>Fermé à {time(event.closedAt)}<small>{CLOSED_BY[event.closedBy]}</small></> : <b className="live">En cours</b>}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
