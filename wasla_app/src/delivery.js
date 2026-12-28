import { useSyncExternalStore } from 'react'
import { maskRecipient, parseRecipient } from './recipient.js'

// Real sending of the code, off until the presenter switches it on. The
// recipient stays in this variable: it is never stored nor put in the state.
const OFF = { active: false, channel: null, to: '', masked: '' }
let state = { server: false, channels: [], left: 0, limit: 0, ...OFF }
const listeners = new Set()
const set = (change) => { state = { ...state, ...change }; listeners.forEach((l) => l()) }

export const useDelivery = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => state)

async function post(path, body) {
  const response = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  return response.json()
}
const LOST = 'Le serveur local ne répond plus. Relancez npm start.'

// The single file and the development server have no sending service.
export async function probe() {
  if (!import.meta.env.PROD || !window.location.protocol.startsWith('http')) return
  try {
    const response = await fetch('/api/delivery')
    if (/json/.test(response.headers.get('content-type'))) set({ server: true, ...(await response.json()) })
  } catch { /* no server: the demo stays simulated */ }
}

export async function check(channel) {
  try {
    const { message, error } = await post('/api/delivery/check', { channel })
    return { ok: !error, text: message ?? error }
  } catch { return { ok: false, text: LOST } }
}

export function activate(channel, raw) {
  const to = parseRecipient(channel, raw)
  if (!to) return false
  set({ active: true, channel, to, masked: maskRecipient(channel, to) })
  return true
}
export const deactivate = () => state.active && set(OFF)

const wait = (ms) => new Promise((done) => setTimeout(done, ms))

export async function transmit({ id, code }, report) {
  if (!state.active) return
  const { channel, to, masked } = state
  const say = (status, error) => report({ requestId: id, channel, to: masked, status, error })
  say('sending')
  try {
    const sent = await post('/api/delivery/send', { channel, to, code })
    if ('left' in sent) set({ left: sent.left })
    if (sent.error) return say('failed', sent.error)
    let { status } = sent
    say(status)
    // The phone reports the progress of an SMS; give up after half a minute.
    for (let i = 0; i < 15 && ['sending', 'sent'].includes(status) && channel === 'sms'; i++) {
      await wait(i ? 2000 : 400)
      const next = await post('/api/delivery/status', { channel, id: sent.id })
      if (next.status && next.status !== status) { status = next.status; say(status) }
    }
  } catch { say('failed', LOST) }
}
