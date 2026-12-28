import { useEffect } from 'react'
import { ArrowLeft } from 'lucide-react'
import { DOCTOR, PATIENT } from '../fixtures.js'
import { capital, longDate, stamp, time } from '../format.js'
import { dispatch, navigate, switchRole, useNow, useStore } from '../store.js'
import { Mark } from '../ui/Art.jsx'
import { Button, Countdown, DemoButton, Empty } from '../ui/bits.jsx'
import { PageHead } from '../ui/Shell.jsx'
import { CODE_STATUS, preview, SENDER, subject } from './messages.jsx'

function CodeBody({ message, transmission }) {
  const live = message.codeStatus === 'pending'
  const relay = () => { dispatch({ type: 'RELAY_CODE', requestId: message.requestId }); switchRole('medecin', '/medecin/acces') }
  return (
    <>
      <p>Bonjour Fatma,</p>
      <p>Le <b>{DOCTOR.name}</b> ({DOCTOR.unit}, {DOCTOR.institution}) demande à consulter votre dossier. Motif : <b>{message.purpose.toLowerCase()}</b>.</p>
      <div className={live ? 'code' : 'code code-dead'}>
        <span>{live ? 'Votre code, à dire au médecin si vous êtes d’accord' : CODE_STATUS[message.codeStatus]}</span>
        {live ? <output data-testid="code">{message.code}</output> : <del data-testid="old-code">{message.code}</del>}
        <span>{live ? <>Valable 5 minutes. Il reste <Countdown until={message.expiresAt} />.</> : 'Il n’ouvre plus votre dossier.'}</span>
      </div>
      {transmission && transmission.status !== 'failed' && <p className="quiet">Ce code est aussi envoyé par {transmission.channel === 'sms' ? 'SMS' : 'e-mail'} à {transmission.to}, pour la démonstration.</p>}
      {live && (
        <>
          <p>Si vous n’êtes pas à l’origine de cette demande, refusez-la.</p>
          <div className="actions"><Button kind="danger" onClick={() => dispatch({ type: 'DECLINE', requestId: message.requestId })}>Refuser</Button></div>
          <DemoButton onClick={relay}>Simuler la transmission du code</DemoButton>
        </>
      )}
    </>
  )
}

function Body({ message, state }) {
  const event = state.auditEvents.find((e) => e.id === message.eventId)
  const journal = <div className="actions"><Button kind="primary" onClick={() => navigate('/patiente/acces')}>{event && !event.closedAt && event.kind !== 'emergency' ? 'Voir ou retirer l’accès' : 'Voir le journal des accès'}</Button></div>
  if (message.kind === 'code') return <CodeBody message={message} transmission={state.transmissions[message.requestId]} />
  if (message.kind === 'access') {
    return <><p>Bonjour Fatma,</p><p>Le {DOCTOR.name} a ouvert votre dossier à {time(event.openedAt)} avec le code que vous lui avez donné. Motif : {event.purpose.toLowerCase()}.</p><p>L’accès se referme seul après 15 minutes. Vous pouvez le retirer avant.</p>{journal}</>
  }
  if (message.kind === 'emergency') {
    return <><p>Bonjour Fatma,</p><p>Le {DOCTOR.name} ({DOCTOR.unit}, {DOCTOR.institution}) a ouvert votre résumé d’urgence à {time(event.openedAt)}, <b>sans code</b>. Motif : {event.purpose.toLowerCase()}.</p><p>L’établissement vérifiera cet accès. Il reste inscrit dans votre journal.</p>{journal}</>
  }
  if (message.kind === 'note') {
    return <><p>Bonjour Fatma,</p><p>Le {DOCTOR.name} a ajouté une note à votre dossier.</p><div className="actions"><Button kind="primary" onClick={() => navigate('/patiente/dossier')}>Lire la note</Button></div></>
  }
  if (message.kind === 'review') {
    return <><p>Bonjour Fatma,</p><p>Le {DOCTOR.institution} a vérifié l’accès d’urgence du {DOCTOR.name}, ouvert {stamp(event.openedAt, message.at)}.</p><p><b>{message.verdict === 'justified' ? 'L’accès était justifié.' : 'L’accès n’était pas justifié. L’établissement le traite avec le médecin.'}</b></p>{journal}</>
  }
  return <><p>Bonjour Fatma,</p><p>Le {DOCTOR.name} n’a plus accès à votre dossier.</p>{journal}</>
}

export function Mailbox({ messageId }) {
  const state = useStore()
  const now = useNow()
  const message = state.inbox.find((m) => m.id === messageId)
  useEffect(() => { if (message && !message.read) dispatch({ type: 'READ_MESSAGE', id: message.id }) }, [message?.id])

  return (
    <>
      <PageHead title="Messages">Boîte simulée de {PATIENT.contact}. Ces messages restent dans l’application.</PageHead>
      <div className="mailbox" data-open={message ? '' : undefined}>
        {state.inbox.length === 0
          ? <Empty>Aucun message. Un code arrive ici quand un médecin demande l’accès à votre dossier.</Empty>
          : (
            <ul className="mail-list" aria-label="Messages reçus">
              {state.inbox.map((m) => (
                <li key={m.id}>
                  <a href={`#/patiente/messages/${m.id}`} aria-current={m.id === messageId ? 'true' : undefined} data-unread={!m.read || undefined}>
                    <span className="mail-from">Wasla<time className="num">{time(m.at)}</time></span>
                    <b>{subject(m)}{!m.read && <span className="sr"> (non lu)</span>}</b>
                    <small>{preview(m)}</small>
                  </a>
                </li>
              ))}
            </ul>
          )}
        {message && (
          <article className="mail" aria-labelledby="mail-subject">
            <a className="mail-back" href="#/patiente/messages"><ArrowLeft size={17} aria-hidden="true" />Tous les messages</a>
            <header>
              <h2 id="mail-subject">{subject(message)}</h2>
              <Mark size={38} />
              <p><b>Wasla</b> <span>{SENDER}</span><br />À : {PATIENT.name}, {PATIENT.contact}</p>
              <time title={longDate(message.at)}>{capital(stamp(message.at, now))}</time>
            </header>
            <div className="mail-body"><Body message={message} state={state} /></div>
          </article>
        )}
        {!message && state.inbox.length > 0 && <p className="mail-none">Choisissez un message pour le lire.</p>}
      </div>
    </>
  )
}
