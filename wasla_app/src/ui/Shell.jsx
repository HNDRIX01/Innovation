import { useEffect, useState } from 'react'
import { Bell, Building2, CalendarCheck, ChevronDown, ClipboardClock, FileText, FolderOpen, House, LogOut, Mail, Search, Send, Settings2, ShieldCheck, Stethoscope, Users } from 'lucide-react'
import { DOCTOR, PATIENT } from '../fixtures.js'
import { useDelivery } from '../delivery.js'
import { capital, shortWeekDate, stamp, time } from '../format.js'
import { allReviews, doctorById, HOSPITAL, needsDecision, patientById } from '../hospital.js'
import { canAdvanceDay, isPending, unreadCount } from '../rules.js'
import { dispatch, navigate, resetDemo, switchRole, useNow, useStore } from '../store.js'
import { subject } from '../pages/messages.jsx'
import { Logo } from './Art.jsx'
import { Button, Dialog, Menu } from './bits.jsx'
import { DeliveryDialog } from './DeliveryDialog.jsx'

export const FICTION = 'Prototype pédagogique · Données fictives'

export const PEOPLE = {
  medecin: { name: DOCTOR.name, initials: 'DS', short: DOCTOR.institution, place: `${DOCTOR.unit}, ${DOCTOR.institution}`, space: 'Espace médecin' },
  patiente: { name: PATIENT.name, initials: 'FB', short: PATIENT.city, place: PATIENT.city, space: 'Espace patiente' },
  hopital: { name: HOSPITAL.person, initials: 'DA', short: HOSPITAL.office, place: `${HOSPITAL.office}, ${HOSPITAL.name}`, space: 'Espace hôpital' },
}

export function doctorAlerts(state) {
  const { pendingRequest: request, lastClosure } = state
  const list = state.reviews.filter((r) => r.status === 'requested').map((r) => ({
    id: r.eventId, at: r.requestedAt, path: `/medecin/suivi/${r.eventId}`,
    text: 'L’établissement demande des précisions sur votre accès d’urgence.',
  }))
  const failed = {
    declined: 'Fatma a refusé la demande d’accès.',
    expired: 'Le code envoyé à Fatma a expiré.',
    blocked: 'Trois codes incorrects : la demande est bloquée.',
  }[request?.status]
  if (failed) list.push({ id: request.id, at: request.closedAt, path: '/medecin/acces', text: failed })
  if (lastClosure?.cause === 'patient') {
    list.push({ id: 'closure', at: lastClosure.at, path: '/medecin/historique', text: 'Fatma a retiré votre accès à son dossier.' })
  }
  return list
}

// The medical office hears about every access waiting for its decision.
const hospitalAlerts = (state, now) => allReviews(state, now).filter(needsDecision).map((r) => ({
  id: r.eventId, at: r.answeredAt ?? r.event.closedAt, path: `/hopital/verifications/${r.eventId}`,
  text: r.status === 'answered'
    ? `Le ${doctorById(r.event.doctorId).name} a répondu à votre question.`
    : `Le ${doctorById(r.event.doctorId).name} a ouvert le dossier de ${patientById(r.event.patientId).name} sans code.`,
}))

function links(state, now) {
  if (state.currentViewer === 'hopital') {
    return [
      { path: '/hopital', also: '/hopital/service', label: 'Vue d’ensemble', short: 'Hôpital', icon: Building2 },
      { path: '/hopital/medecins', label: 'Médecins', short: 'Médecins', icon: Stethoscope },
      { path: '/hopital/patients', label: 'Patients', short: 'Patients', icon: Users },
      { path: '/hopital/acces', label: 'Journal des accès', short: 'Accès', icon: ClipboardClock },
      { path: '/hopital/verifications', label: 'Vérifications', short: 'Vérifier', icon: ShieldCheck, count: hospitalAlerts(state, now).length },
      { path: '/hopital/essai', label: 'Essai', short: 'Essai', icon: CalendarCheck },
    ]
  }
  if (state.currentViewer === 'patiente') {
    return [
      { path: '/patiente', label: 'Accueil', short: 'Accueil', icon: House },
      { path: '/patiente/dossier', label: 'Mon dossier', short: 'Dossier', icon: FileText },
      { path: '/patiente/messages', label: 'Messages', short: 'Messages', icon: Mail, count: unreadCount(state) },
      { path: '/patiente/acces', label: 'Accès à mon dossier', short: 'Accès', icon: ShieldCheck },
    ]
  }
  return [
    { path: '/medecin', label: 'Tableau de bord', short: 'Accueil', icon: House },
    state.activeGrant
      ? { path: '/medecin/dossier', label: 'Dossier ouvert', short: 'Dossier', icon: FolderOpen }
      : { path: '/medecin/recherche', also: '/medecin/acces', label: 'Rechercher', short: 'Rechercher', icon: Search },
    { path: '/medecin/suivi', label: 'Suivi des accès', short: 'Suivi', icon: ShieldCheck, count: state.reviews.filter((r) => r.status === 'requested').length },
    { path: '/medecin/historique', label: 'Mes accès', short: 'Mes accès', icon: ClipboardClock },
  ]
}

const isCurrent = (link, route) => {
  const home = link.path.split('/').length === 2
  return home ? route === link.path || Boolean(link.also && route.startsWith(link.also)) : route.startsWith(link.path) || (link.also && route.startsWith(link.also))
}

function Nav({ state, className, short }) {
  const now = useNow()
  return (
    <nav className={className} aria-label="Navigation principale">
      {links(state, now).map((link) => (
        <a key={link.path} href={`#${link.path}`} aria-current={isCurrent(link, state.selectedRoute) ? 'page' : undefined}>
          <link.icon size={18} aria-hidden="true" />
          <span>{short ? link.short : link.label}</span>
          {link.count > 0 && <b className="count">{link.count}<span className="sr"> à lire</span></b>}
        </a>
      ))}
    </nav>
  )
}

function Account({ state, align }) {
  const me = PEOPLE[state.currentViewer]
  const signOut = () => { dispatch({ type: 'SIGN_OUT' }); navigate('/connexion', { replace: true }) }
  return (
    <Menu label={`Compte de ${me.name}`} className="account" align={align}
      trigger={<><span className="initials">{me.initials}</span><span className="account-name"><b>{me.name}</b><small>{me.short}</small></span><ChevronDown size={16} aria-hidden="true" /></>}>
      {(close) => (
        <>
          <button type="button" onClick={() => { close(); navigate(`/${state.currentViewer}/parametres`) }}><Settings2 size={17} aria-hidden="true" />Paramètres</button>
          <button type="button" onClick={signOut}><LogOut size={17} aria-hidden="true" />Se déconnecter</button>
        </>
      )}
    </Menu>
  )
}

export function Notifications() {
  const state = useStore()
  const now = useNow()
  const patient = state.currentViewer === 'patiente'
  const items = patient
    ? state.inbox.filter((m) => !m.read).map((m) => ({
      id: m.id, at: m.at, text: subject(m),
      // An access notice leads to the place where the access can be removed.
      path: m.kind === 'access' || m.kind === 'emergency' ? '/patiente/acces' : `/patiente/messages/${m.id}`,
      open: () => dispatch({ type: 'READ_MESSAGE', id: m.id }),
    }))
    : state.currentViewer === 'hopital' ? hospitalAlerts(state, now) : doctorAlerts(state)
  return (
    <Menu className="bell" align="right" label={items.length ? `Notifications, ${items.length} à lire` : 'Notifications'}
      trigger={<><Bell size={19} aria-hidden="true" />{items.length > 0 && <b className="count">{items.length}</b>}</>}>
      {(close) => (items.length === 0
        ? <p className="menu-empty">Rien à signaler pour le moment.</p>
        : items.map((item) => (
          <button type="button" key={item.id} onClick={() => { item.open?.(); close(); navigate(item.path) }}>
            <span>{item.text}<small>{capital(stamp(item.at, now))}</small></span>
          </button>
        )))}
    </Menu>
  )
}

export function PageHead({ title, children, plain }) {
  // The hospital keeps its bell in the masthead.
  const { currentViewer } = useStore()
  return (
    <header className="page-head">
      <div>
        <h1 tabIndex={-1}>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {!plain && currentViewer !== 'hopital' && <Notifications />}
    </header>
  )
}

export function ResetDialog({ onClose }) {
  return (
    <Dialog title="Réinitialiser la démonstration ?" onClose={onClose}>
      <p>Les demandes, les codes, le journal, les notes, les préférences et l’horloge reviennent à leur état de départ. L’envoi réel des codes est désactivé.</p>
      <div className="actions">
        <Button kind="primary" onClick={() => { onClose(); resetDemo() }}>Tout réinitialiser</Button>
        <Button onClick={onClose}>Annuler</Button>
      </div>
    </Dialog>
  )
}

// Everything in this strip belongs to the presenter, not to the product.
function DemoBar({ state }) {
  const [resetting, setResetting] = useState(false)
  const [sending, setSending] = useState(false)
  const delivery = useDelivery()
  const sendLabel = delivery.active ? `Code réel par ${delivery.channel === 'sms' ? 'SMS' : 'e-mail'}` : 'Code simulé'
  const now = useNow()
  const viewer = state.currentViewer
  const pending = isPending(state)
  const skip = () => dispatch({ type: 'SKIP_TO_EXPIRY' })
  const nextDay = () => dispatch({ type: 'ADVANCE_DAY' })
  const controls = [
    { label: 'Faire expirer le code', hint: pending ? 'Avance l’horloge de quelques minutes' : 'Aucun code en attente', on: pending, run: skip },
    { label: 'Faire expirer la session', hint: state.activeGrant ? 'Avance l’horloge jusqu’à la fin des 15 minutes' : 'Aucun dossier ouvert', on: Boolean(state.activeGrant), run: skip },
    { label: 'Simuler J+1', hint: canAdvanceDay(state) ? 'Passe au lendemain, quand les réponses arrivent' : 'Disponible après un accès d’urgence terminé', on: canAdvanceDay(state), run: nextDay },
  ]
  return (
    <div className="demo-bar" role="region" aria-label="Mode démo">
      <b className="demo-name">Mode démo</b>
      <div className="demo-switch" role="group" aria-label="Changer de personne">
        <button type="button" aria-pressed={viewer === 'medecin'} onClick={() => switchRole('medecin')}>Médecin</button>
        <button type="button" aria-pressed={viewer === 'patiente'} onClick={() => switchRole('patiente')}>Patiente</button>
        <button type="button" aria-pressed={viewer === 'hopital'} onClick={() => switchRole('hopital')}>Hôpital</button>
      </div>
      <Menu className="demo-time" label="Contrôles du temps" trigger={<><span className="num"><span className="demo-date">{shortWeekDate(now)}, </span>{time(now)}</span><ChevronDown size={15} aria-hidden="true" /></>}>
        {(close) => (
          <>
            {controls.map((c) => (
              <button type="button" key={c.label} disabled={!c.on} onClick={() => { close(); c.run() }}>
                <span>{c.label}<small>{c.hint}</small></span>
              </button>
            ))}
            <button type="button" className="menu-last" onClick={() => { close(); setResetting(true) }}>Réinitialiser la démonstration</button>
          </>
        )}
      </Menu>
      {delivery.server && (
        <button type="button" className="demo-send" aria-label={sendLabel} title={sendLabel} data-active={delivery.active || undefined} onClick={() => setSending(true)}>
          <Send size={14} aria-hidden="true" /><span>{sendLabel}</span>
        </button>
      )}
      <span className="fiction">{FICTION}</span>
      {sending && <DeliveryDialog onClose={() => setSending(false)} />}
      {resetting && <ResetDialog onClose={() => setResetting(false)} />}
    </div>
  )
}

export function Notice() {
  const { notice } = useStore()
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => dispatch({ type: 'CLEAR_NOTICE', id: notice.id }), 5000)
    return () => clearTimeout(timer)
  }, [notice?.id])
  return <div className="notice-area" role="status">{notice && <p key={notice.id} className={`notice notice-${notice.tone}`}>{notice.text}</p>}</div>
}

const Skip = () => (
  <a className="skip" href="#contenu" onClick={(e) => { e.preventDefault(); document.querySelector('main h1')?.focus() }}>Aller au contenu</a>
)

// The hospital looks at everyone at once: full width, under one masthead.
function HospitalShell({ state, children }) {
  return (
    <div className="hospital" data-role="hopital" data-compact={state.settings.hopital.compactLists || undefined}>
      <Skip />
      <DemoBar state={state} />
      <header className="masthead">
        <a href="#/hopital" className="masthead-name" aria-label={`Wasla, ${HOSPITAL.name}, vue d’ensemble`}><Logo size={34} /></a>
        <Nav state={state} className="masthead-nav" />
        <Notifications />
        <Account state={state} align="right" />
      </header>
      <main id="contenu">{children}</main>
      <Nav state={state} className="tab-nav" short />
    </div>
  )
}

export function Shell({ children }) {
  const state = useStore()
  const me = PEOPLE[state.currentViewer]
  const { compactLists } = state.settings[state.currentViewer]
  if (state.currentViewer === 'hopital') return <HospitalShell state={state}>{children}</HospitalShell>
  return (
    <div className="shell" data-role={state.currentViewer} data-compact={compactLists || undefined}>
      <Skip />
      <DemoBar state={state} />
      <header className="side">
        <Logo size={34} />
        <p className="space">{me.space}<small>{me.place}</small></p>
        <Nav state={state} className="side-nav" />
        <Account state={state} align="up" />
      </header>
      <main id="contenu">{children}</main>
      <Nav state={state} className="tab-nav" short />
    </div>
  )
}
