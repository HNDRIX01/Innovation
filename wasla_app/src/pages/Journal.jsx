import { isEmergency } from '../rules.js'
import { time } from '../format.js'
import { dispatch, navigate, useStore } from '../store.js'
import { Button, Countdown } from '../ui/bits.jsx'
import { PageHead } from '../ui/Shell.jsx'
import { Ledger } from './Ledger.jsx'

export function DoctorHistory() {
  const { auditEvents } = useStore()
  return (
    <>
      <PageHead title="Mes accès">Chaque ouverture de dossier est enregistrée. Une ligne ne peut pas être supprimée.</PageHead>
      <Ledger events={auditEvents} empty="Vous n’avez ouvert aucun dossier pendant cette garde." />
    </>
  )
}

// What Fatma can act on right now. Shared by her home page and this one.
export function CurrentAccess() {
  const { activeGrant: grant, pendingRequest: request, inbox } = useStore()
  if (grant && isEmergency(grant)) {
    return (
      <section className="focus focus-amber" aria-labelledby="current">
        <h2 id="current">Le Dr Souki consulte votre résumé d’urgence.</h2>
        <p>Il l’a ouvert à {time(grant.openedAt)} sans votre code, pour ce motif : {grant.purpose.toLowerCase()}. L’établissement vérifiera cet accès, qui se referme au plus tard dans <Countdown until={grant.expiresAt} />.</p>
      </section>
    )
  }
  if (grant) {
    return (
      <section className="focus" aria-labelledby="current">
        <h2 id="current">Le Dr Souki consulte votre dossier.</h2>
        <p>Vous lui avez donné votre code. L’accès se referme seul dans <Countdown until={grant.expiresAt} />.</p>
        <div className="actions"><Button kind="danger" onClick={() => dispatch({ type: 'REVOKE_ACCESS' })}>Retirer l’accès</Button></div>
      </section>
    )
  }
  if (request?.status === 'pending') {
    const message = inbox.find((m) => m.requestId === request.id)
    return (
      <section className="focus focus-amber" aria-labelledby="current">
        <h2 id="current">Le Dr Souki demande à consulter votre dossier.</h2>
        <p>Un code vous attend dans vos messages. Il est valable encore <Countdown until={request.expiresAt} />.</p>
        <div className="actions"><Button kind="primary" onClick={() => navigate(`/patiente/messages/${message.id}`)}>Lire le message</Button></div>
      </section>
    )
  }
  return (
    <section className="focus" aria-labelledby="current">
      <h2 id="current">Personne ne consulte votre dossier.</h2>
      <p>Quand un médecin demande l’accès, vous recevez un code. Sans ce code, votre dossier reste fermé, sauf urgence.</p>
    </section>
  )
}

export function PatientAccess() {
  const { auditEvents } = useStore()
  return (
    <>
      <PageHead title="Qui a consulté mon dossier ?">Le journal garde toutes les ouvertures, même après la fin de la consultation.</PageHead>
      <CurrentAccess />
      <section aria-labelledby="journal">
        <div className="section-head"><h2 id="journal">Journal des accès</h2></div>
        <Ledger events={auditEvents} empty="Personne n’a ouvert votre dossier." />
      </section>
    </>
  )
}
