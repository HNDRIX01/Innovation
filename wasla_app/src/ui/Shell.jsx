import { useEffect, useState } from 'react'
import { Bell, ChevronDown, ClipboardClock, FileText, FolderOpen, House, LogOut, Mail, Search, Settings2, ShieldCheck } from 'lucide-react'
import { DOCTOR, PATIENT } from '../fixtures.js'
import { capital, shortWeekDate, stamp, time } from '../format.js'
import { canAdvanceDay, isPending, unreadCount } from '../rules.js'
import { dispatch, navigate, resetDemo, switchRole, useNow, useStore } from '../store.js'
import { subject } from '../pages/messages.jsx'
import { Logo } from './Art.jsx'
import { Button, Dialog, Menu } from './bits.jsx'

export const FICTION = 'Prototype pédagogique · Données fictives'

export const PEOPLE = {
  medecin: { name: DOCTOR.name, initials: 'DS', short: DOCTOR.institution, place: `${DOCTOR.unit}, ${DOCTOR.institution}`, space: 'Espace médecin' },
  patiente: { name: PATIENT.name, initials: 'FB', short: PATIENT.city, place: PATIENT.city, space: 'Espace patiente' },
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

function links(state) {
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
  const home = link.path === '/medecin' || link.path === '/patiente'
  return home ? route === link.path : route.startsWith(link.path) || (link.also && route.startsWith(link.also))
}

function Nav({ state, className, short }) {
  return (
    <nav className={className} aria-label="Navigation principale">
      {links(state).map((link) => (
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
    : doctorAlerts(state)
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
  return (
    <header className="page-head">
      <div>
        <h1 tabIndex={-1}>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {!plain && <Notifications />}
    </header>
  )
}

export function ResetDialog({ onClose }) {
  return (
    <Dialog title="Réinitialiser la démonstration ?" onClose={onClose}>
      <p>Les demandes, les codes, le journal, les notes, les préférences et l’horloge reviennent à leur état de départ.</p>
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
  const now = useNow()
  const viewer = state.currentViewer
  const pending = isPending(state)
  const skip = () => dispatch({ type: 'SKIP_TO_EXPIRY' })
  const nextDay = () => { dispatch({ type: 'ADVANCE_DAY' }); dispatch({ type: 'NOTICE', text: 'Un jour a passé. L’établissement a écrit au Dr Souki.' }) }
  const controls = [
    { label: 'Faire expirer le code', hint: pending ? 'Avance l’horloge de quelques minutes' : 'Aucun code en attente', on: pending, run: skip },
    { label: 'Faire expirer la session', hint: state.activeGrant ? 'Avance l’horloge jusqu’à la fin des 15 minutes' : 'Aucun dossier ouvert', on: Boolean(state.activeGrant), run: skip },
    { label: 'Simuler J+1', hint: canAdvanceDay(state) ? 'Passe au lendemain de l’accès d’urgence' : 'Disponible après un accès d’urgence terminé', on: canAdvanceDay(state), run: nextDay },
  ]
  return (
    <div className="demo-bar" role="region" aria-label="Mode démo">
      <b className="demo-name">Mode démo</b>
      <div className="demo-switch" role="group" aria-label="Changer de personne">
        <button type="button" aria-pressed={viewer === 'medecin'} onClick={() => switchRole('medecin')}>Médecin</button>
        <button type="button" aria-pressed={viewer === 'patiente'} onClick={() => switchRole('patiente')}>Patiente</button>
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
      <span className="fiction">{FICTION}</span>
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

export function Shell({ children }) {
  const state = useStore()
  const me = PEOPLE[state.currentViewer]
  const { compactLists } = state.settings[state.currentViewer]
  return (
    <div className="shell" data-role={state.currentViewer} data-compact={compactLists || undefined}>
      <a className="skip" href="#contenu" onClick={(e) => { e.preventDefault(); document.querySelector('main h1')?.focus() }}>Aller au contenu</a>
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
