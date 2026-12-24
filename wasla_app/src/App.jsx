import { useEffect } from 'react'
import { dispatch, navigate, useStore } from './store.js'
import { Notice, Shell } from './ui/Shell.jsx'
import { Landing } from './pages/Landing.jsx'
import { SignIn } from './pages/SignIn.jsx'
import { DoctorHome } from './pages/DoctorHome.jsx'
import { Lookup } from './pages/Lookup.jsx'
import { Verify } from './pages/Verify.jsx'
import { DoctorRecord, PatientRecord } from './pages/Record.jsx'
import { Reviews } from './pages/Reviews.jsx'
import { DoctorHistory, PatientAccess } from './pages/Journal.jsx'
import { PatientHome } from './pages/PatientHome.jsx'
import { Mailbox } from './pages/Mailbox.jsx'
import { Settings } from './pages/Settings.jsx'

// Turns the address and the current state into a view, or into a redirect
// when the address asks for something this person cannot see.
function resolve(state) {
  const [root, section = '', id] = state.selectedRoute.split('/').filter(Boolean)
  const viewer = state.currentViewer
  if (!root) return { view: <Landing />, open: true, title: 'Le dossier médical qui suit le patient' }
  if (root === 'demo') return { redirect: '/medecin', signIn: 'medecin' }
  if (root === 'connexion') return { view: <SignIn />, open: true, title: 'Connexion' }
  if (root !== 'medecin' && root !== 'patiente') return { redirect: '/' }
  if (!viewer) return { redirect: '/connexion' }
  if (viewer !== root) return { redirect: `/${viewer}` }

  const pages = root === 'medecin'
    ? {
      '': [<DoctorHome />, 'Tableau de bord'],
      recherche: [<Lookup />, 'Rechercher un patient'],
      acces: state.pendingRequest ? [<Verify />, 'Demande d’accès'] : null,
      dossier: [<DoctorRecord examRef={id} />, 'Dossier patient'],
      suivi: [<Reviews eventId={id} />, 'Suivi des accès'],
      historique: [<DoctorHistory />, 'Mes accès'],
      parametres: [<Settings key="medecin" />, 'Paramètres'],
    }
    : {
      '': [<PatientHome />, 'Accueil'],
      dossier: [<PatientRecord examRef={id} />, 'Mon dossier'],
      messages: [<Mailbox messageId={id} />, 'Messages'],
      acces: [<PatientAccess />, 'Accès à mon dossier'],
      parametres: [<Settings key="patiente" />, 'Paramètres'],
    }
  const page = pages[section]
  if (page) return { view: page[0], title: page[1] }
  // The request is over: go where it led.
  if (root === 'medecin' && section === 'acces') return { redirect: state.activeGrant ? '/medecin/dossier' : '/medecin/recherche' }
  return { redirect: `/${root}` }
}

export function App() {
  const state = useStore()
  const { view, open, title, redirect, signIn } = resolve(state)
  const role = open ? null : state.currentViewer
  // Opening a report or a message inside a page keeps the reading position.
  const page = state.selectedRoute.split('/').slice(0, 3).join('/')

  useEffect(() => {
    if (!redirect) return
    if (signIn) dispatch({ type: 'SIGN_IN', role: signIn })
    navigate(redirect, { replace: true })
  }, [redirect, signIn])

  useEffect(() => {
    if (redirect) return
    window.scrollTo(0, 0)
    document.querySelector('h1')?.focus({ preventScroll: true })
  }, [page, redirect])

  useEffect(() => { if (title) document.title = `${title} · Wasla` }, [title])

  const large = Boolean(role && state.settings[role].largeText)
  useEffect(() => { document.documentElement.toggleAttribute('data-large', large) }, [large])

  if (redirect) return null
  return <>{open ? view : <Shell>{view}</Shell>}<Notice /></>
}
