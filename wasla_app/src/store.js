import { useSyncExternalStore } from 'react'
import { deactivate, probe, transmit } from './delivery.js'
import { clockNow, initialState, isPending, reduce } from './rules.js'

const SETTINGS_KEY = 'wasla.preferences'
const VIEWER_KEY = 'wasla.role'

function read(storage, key) {
  try { return JSON.parse(storage.getItem(key)) } catch { return null }
}
function write(storage, key, value) {
  try {
    if (value === null) storage.removeItem(key)
    else storage.setItem(key, JSON.stringify(value))
  } catch { /* storage can be blocked: the demo still works in memory */ }
}

const currentPath = () => window.location.hash.replace(/^#/, '') || '/'

const storedRole = read(sessionStorage, VIEWER_KEY)
const reloadedViewer = ['medecin', 'patiente', 'hopital'].includes(storedRole) ? storedRole : null

// Only preferences and the chosen role survive a reload. Codes, requests,
// grants and the journal live in memory and are gone.
let state = initialState({
  realNow: Date.now(),
  settings: read(localStorage, SETTINGS_KEY),
  viewer: reloadedViewer,
  route: currentPath(),
})
const listeners = new Set()

export const now = () => clockNow(state, Date.now())
export const getState = () => state

function commit(next) {
  if (next === state) return
  if (next.settings !== state.settings) write(localStorage, SETTINGS_KEY, next.settings)
  if (next.currentViewer !== state.currentViewer) write(sessionStorage, VIEWER_KEY, next.currentViewer)
  state = next
  listeners.forEach((listener) => listener())
}

export function dispatch(action) {
  commit(reduce(state, action, now()))
  return state
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export const useStore = () => useSyncExternalStore(subscribe, getState)

const subscribeClock = (listener) => {
  const stop = subscribe(listener)
  const timer = setInterval(listener, 250)
  return () => { stop(); clearInterval(timer) }
}
export const useNow = () => useSyncExternalStore(subscribeClock, () => Math.floor(now() / 1000) * 1000)

export function navigate(path, { replace = false } = {}) {
  if (path !== currentPath()) window.history[replace ? 'replaceState' : 'pushState'](null, '', `#${path}`)
  dispatch({ type: 'NAVIGATE', path })
}

export function sendCode(purpose) {
  const used = new Set(state.inbox.map((m) => m.code))
  let code
  do {
    const [n] = crypto.getRandomValues(new Uint32Array(1))
    code = String(n % 1_000_000).padStart(6, '0')
  } while (used.has(code))
  dispatch({ type: 'SEND_CODE', purpose, code })
  if (state.pendingRequest?.code === code) transmit(state.pendingRequest, (progress) => dispatch({ type: 'TRANSMISSION', ...progress }))
  navigate('/medecin/acces')
}

export function switchRole(role, path) {
  if (state.currentViewer === role && !path) return
  dispatch({ type: 'SWITCH_ROLE', role })
  navigate(path ?? landingFor(role), { replace: true })
}

// Where each person was: the presenter comes back to the same request.
function landingFor(role) {
  if (role === 'hopital') return '/hopital'
  if (role === 'patiente') return isPending(state) ? '/patiente/messages' : '/patiente'
  if (state.activeGrant) return '/medecin/dossier'
  if (state.pendingRequest) return '/medecin/acces'
  return '/medecin'
}

export function resetDemo() {
  write(localStorage, SETTINGS_KEY, null)
  write(sessionStorage, VIEWER_KEY, null)
  deactivate()
  state = initialState({ realNow: Date.now() })
  window.history.pushState(null, '', '#/')
  dispatch({ type: 'NOTICE', text: 'Démonstration réinitialisée.', tone: 'done' })
}

const syncRoute = () => dispatch({ type: 'NAVIGATE', path: currentPath() })
window.addEventListener('popstate', syncRoute)
window.addEventListener('hashchange', syncRoute)
document.addEventListener('visibilitychange', () => dispatch({ type: 'TICK' }))
setInterval(() => dispatch({ type: 'TICK' }), 500)
probe()

if (reloadedViewer) {
  dispatch({ type: 'NOTICE', text: 'Page rechargée : les demandes, les codes et les accès en cours sont effacés.' })
}
