import {
  CIN_LENGTH, DAY, DEFAULT_BOOKING, DEFAULT_SETTINGS, DOCTOR, EXAMS, GRANT_TTL,
  MAX_ATTEMPTS, PATIENT, REQUEST_TTL, START,
} from './fixtures.js'
import { OTHER_REVIEWS, REPLIES, SOUKI, doctorById } from './hospital.js'
import { deliver } from './mailbox.js'

// Pure rules of the prototype: (state, action, now) -> state.
// Nothing here reads the real time, draws a random number or touches the page.

export function initialState({ realNow, settings, viewer = null, route = '/' } = {}) {
  return {
    patients: { [PATIENT.id]: { ...PATIENT, exams: EXAMS } },
    currentViewer: viewer,
    simulatedClock: { origin: realNow ?? 0, offset: 0 },
    selectedRoute: route,
    lookup: null,
    pendingRequest: null,
    codeDraft: '',
    activeGrant: null,
    lastClosure: null,
    inbox: [],
    auditEvents: [],
    notes: [],
    reviews: [],
    hospitalReviews: OTHER_REVIEWS,
    suspended: [],
    transmissions: {},
    settings: {
      medecin: { ...DEFAULT_SETTINGS.medecin, ...settings?.medecin },
      patiente: { ...DEFAULT_SETTINGS.patiente, ...settings?.patiente },
      hopital: { ...DEFAULT_SETTINGS.hopital, ...settings?.hopital },
    },
    booking: DEFAULT_BOOKING,
    notice: null,
    seq: 0,
  }
}

export const clockNow = (state, realNow) =>
  START + (realNow - state.simulatedClock.origin) + state.simulatedClock.offset

export const cinDigits = (raw) => String(raw).replace(/\D/g, '').slice(0, CIN_LENGTH)
export const findPatient = (state, raw) => state.patients[cinDigits(raw)] ?? null

export const isPending = (state) => state.pendingRequest?.status === 'pending'
export const isEmergency = (grant) => grant?.kind === 'emergency'
export const unreadCount = (state) => state.inbox.filter((m) => !m.read).length
export const reviewOf = (state, eventId) => state.reviews.find((r) => r.eventId === eventId)
export const notesOf = (state, eventId) => state.notes.filter((n) => n.eventId === eventId)
export const isSuspended = (state) => state.suspended.includes(SOUKI)
// Tomorrow brings the hospital's question to Dr Souki, or a colleague's answer.
export const canAdvanceDay = (state) => !state.activeGrant &&
  (state.reviews.some((r) => r.status === 'scheduled') || state.hospitalReviews.some((r) => r.status === 'requested'))

const nextId = (state, prefix) => [`${prefix}${state.seq + 1}`, { ...state, seq: state.seq + 1 }]

function notify(state, text, tone = 'info') {
  const [id, s] = nextId(state, 'n')
  return { ...s, notice: { id, text, tone } }
}

function sendMessage(state, message, now) {
  const [id, s] = nextId(state, 'm')
  return { ...s, inbox: deliver(s.inbox, { id, at: now, ...message }) }
}

// Closes the pending request, whatever the reason, and marks its message so
// that the old code is visibly dead in the mailbox.
function closeRequest(state, status, now) {
  const request = state.pendingRequest
  if (request?.status !== 'pending') return state
  const visible = ['declined', 'expired', 'blocked'].includes(status)
  return {
    ...state,
    codeDraft: '',
    pendingRequest: visible ? { ...request, status, closedAt: now } : null,
    inbox: state.inbox.map((m) => (m.requestId === request.id ? { ...m, codeStatus: status } : m)),
  }
}

function closeGrant(state, cause, now) {
  const grant = state.activeGrant
  if (!grant) return state
  let s = {
    ...state,
    activeGrant: null,
    lastClosure: { cause, at: now, kind: grant.kind, eventId: grant.eventId },
    auditEvents: state.auditEvents.map((e) =>
      e.id === grant.eventId ? { ...e, closedAt: now, closedBy: cause } : e),
  }
  if (s.settings.patiente.endMessages) {
    s = sendMessage(s, { kind: 'closed', eventId: grant.eventId, cause }, now)
  }
  return s
}

function openGrant(state, { kind, purpose, justification = '' }, now) {
  const [eventId, s] = nextId(state, 'a')
  const event = {
    id: eventId, kind, purpose, justification,
    patientId: PATIENT.id, doctor: DOCTOR.name, unit: DOCTOR.unit, institution: DOCTOR.institution,
    openedAt: now, closedAt: null, closedBy: null,
  }
  return sendMessage({
    ...s,
    lookup: null,
    lastClosure: null,
    pendingRequest: null,
    codeDraft: '',
    activeGrant: { eventId, kind, purpose, patientId: PATIENT.id, openedAt: now, expiresAt: now + GRANT_TTL },
    auditEvents: [event, ...s.auditEvents],
    reviews: kind === 'emergency'
      ? [{ eventId, status: 'scheduled', requestedAt: null, answer: '', answeredAt: null }, ...s.reviews]
      : s.reviews,
  }, { kind: kind === 'emergency' ? 'emergency' : 'access', eventId }, now)
}

// Runs before every action, on every navigation and on a timer.
export function expire(state, now) {
  let s = state
  if (isPending(s) && now >= s.pendingRequest.expiresAt) s = closeRequest(s, 'expired', s.pendingRequest.expiresAt)
  if (s.activeGrant && now >= s.activeGrant.expiresAt) s = closeGrant(s, 'timeout', s.activeGrant.expiresAt)
  return s
}

// A check lives in one of two lists: Dr Souki's, or the rest of the hospital.
function changeReview(state, eventId, change) {
  const edit = (list) => list.map((r) => (r.eventId === eventId ? { ...r, ...change } : r))
  return { ...state, reviews: edit(state.reviews), hospitalReviews: edit(state.hospitalReviews) }
}
const anyReview = (state, eventId) => [...state.reviews, ...state.hospitalReviews].find((r) => r.eventId === eventId)
// An access still open cannot be judged yet.
const isOver = (state, eventId) => state.auditEvents.find((e) => e.id === eventId)?.closedAt !== null

const endEverything = (state, now) => ({
  ...closeGrant(closeRequest(state, 'cancelled', now), 'signout', now),
  pendingRequest: null,
  lookup: null,
  lastClosure: null,
})

const HANDLERS = {
  TICK: (s) => s,

  NAVIGATE: (s, { path }) => (s.selectedRoute === path ? s : { ...s, selectedRoute: path }),

  SIGN_IN(s, { role }, now) {
    if (s.currentViewer === role) return s
    // A different person signing in means the previous one has left.
    return { ...(s.currentViewer ? endEverything(s, now) : s), currentViewer: role }
  },

  SIGN_OUT: (s, _, now) => ({ ...endEverything(s, now), currentViewer: null }),

  // Presenter control: both people stay signed in, so nothing is closed.
  SWITCH_ROLE: (s, { role }) => (s.currentViewer === role ? s : { ...s, currentViewer: role, notice: null }),

  LOOKUP(s, { query }, now) {
    if (isSuspended(s)) return s
    const patient = findPatient(s, query)
    const base = patient ? s : { ...closeRequest(s, 'cancelled', now), pendingRequest: null }
    return { ...base, lookup: { query, patientId: patient?.id ?? null, confirmed: false } }
  },

  CONFIRM_IDENTITY: (s) =>
    (s.lookup?.patientId ? { ...s, lookup: { ...s.lookup, confirmed: true } } : s),

  CHANGE_PATIENT: (s, _, now) =>
    ({ ...closeRequest(s, 'cancelled', now), pendingRequest: null, lookup: null }),

  SEND_CODE(s, { purpose, code }, now) {
    const resend = Boolean(s.pendingRequest)
    if (s.currentViewer !== 'medecin' || s.activeGrant || isSuspended(s)) return s
    if (!resend && !s.lookup?.confirmed) return s
    const [id, next] = nextId(closeRequest(s, 'replaced', now), 'r')
    const request = {
      id, code, purpose, patientId: PATIENT.id, doctor: DOCTOR.name, institution: DOCTOR.institution,
      createdAt: now, expiresAt: now + REQUEST_TTL, attempts: 0, error: null, status: 'pending', resent: resend,
    }
    return sendMessage({ ...next, pendingRequest: request, codeDraft: '', lastClosure: null },
      { kind: 'code', requestId: id, code, purpose, expiresAt: request.expiresAt, codeStatus: 'pending' }, now)
  },

  DECLINE(s, { requestId }, now) {
    if (!isPending(s) || s.pendingRequest.id !== requestId) return s
    return notify(closeRequest(s, 'declined', now), 'Demande refusée. Votre dossier reste fermé.')
  },

  CANCEL_REQUEST: (s, _, now) =>
    notify({ ...closeRequest(s, 'cancelled', now), pendingRequest: null, lookup: null }, 'Demande annulée.'),

  // Presenter shortcut: fills the doctor's field, never submits it.
  RELAY_CODE(s, { requestId }) {
    if (!isPending(s) || s.pendingRequest.id !== requestId) return s
    return { ...s, currentViewer: 'medecin', notice: null, codeDraft: s.pendingRequest.code }
  },

  TYPE_CODE: (s, { value }) => ({ ...s, codeDraft: value.replace(/\D/g, '').slice(0, 6) }),

  SUBMIT_CODE(s, _, now) {
    if (!isPending(s) || s.currentViewer !== 'medecin') return s
    const request = s.pendingRequest
    const typed = s.codeDraft
    const fail = (error, attempts = request.attempts) =>
      ({ ...s, pendingRequest: { ...request, attempts, error } })

    if (typed.length !== 6) return fail('Saisissez les six chiffres du code.')
    if (typed === request.code) {
      return openGrant(closeRequest(s, 'used', now), { kind: 'consultation', purpose: request.purpose }, now)
    }
    const attempts = request.attempts + 1
    if (attempts >= MAX_ATTEMPTS) return closeRequest({ ...s, pendingRequest: { ...request, attempts } }, 'blocked', now)
    const left = MAX_ATTEMPTS - attempts
    const tail = left === 1 ? 'Il reste 1 essai.' : `Il reste ${left} essais.`
    const old = s.inbox.some((m) => m.kind === 'code' && m.code === typed)
    return fail(old
      ? `Ce code n’est plus valable. Demandez à Fatma celui du dernier message. ${tail}`
      : `Code incorrect. Vérifiez les chiffres avec Fatma. ${tail}`, attempts)
  },

  CONFIRM_EMERGENCY(s, { reason, justification }, now) {
    const allowed = s.currentViewer === 'medecin' && !s.activeGrant && !isSuspended(s) &&
      (s.lookup?.confirmed || s.pendingRequest) && reason && justification?.trim()
    if (!allowed) return s
    return openGrant(closeRequest(s, 'cancelled', now),
      { kind: 'emergency', purpose: reason, justification: justification.trim() }, now)
  },

  END_ACCESS(s, _, now) {
    if (!s.activeGrant || s.currentViewer !== 'medecin') return s
    return notify({ ...closeGrant(s, 'doctor', now), lastClosure: null }, 'Consultation terminée. Le dossier est refermé.', 'done')
  },

  REVOKE_ACCESS(s, _, now) {
    if (!s.activeGrant || isEmergency(s.activeGrant) || s.currentViewer !== 'patiente') return s
    return notify(closeGrant(s, 'patient', now), 'Accès retiré. Le dossier est refermé pour le Dr Souki.', 'done')
  },

  ADD_NOTE(s, { text }, now) {
    const body = text?.trim()
    if (!body || !s.activeGrant || isEmergency(s.activeGrant) || s.currentViewer !== 'medecin') return s
    const eventId = s.activeGrant.eventId
    const [id, next] = nextId(s, 'e')
    let out = { ...next, notes: [{ id, eventId, at: now, author: DOCTOR.name, text: body }, ...s.notes] }
    if (s.settings.patiente.noteMessages) out = sendMessage(out, { kind: 'note', eventId, noteId: id }, now)
    return notify(out, 'Note enregistrée. Fatma la voit dans son dossier.', 'done')
  },

  // Time controls move the fictional clock forward, then let the rules apply.
  SKIP_TO_EXPIRY(s, _, now) {
    const target = isPending(s) ? s.pendingRequest.expiresAt : s.activeGrant?.expiresAt
    if (!target) return s
    const clock = { ...s.simulatedClock, offset: s.simulatedClock.offset + target - now }
    return expire({ ...s, simulatedClock: clock }, target)
  },

  ADVANCE_DAY(s, _, now) {
    if (!canAdvanceDay(s)) return s
    const later = now + DAY
    const asked = s.reviews.some((r) => r.status === 'scheduled')
    const moved = expire({ ...s, simulatedClock: { ...s.simulatedClock, offset: s.simulatedClock.offset + DAY } }, later)
    return notify({
      ...moved,
      reviews: moved.reviews.map((r) => (r.status === 'scheduled' ? { ...r, status: 'requested', requestedAt: later } : r)),
      hospitalReviews: moved.hospitalReviews.map((r) =>
        (r.status === 'requested' ? { ...r, status: 'answered', answer: REPLIES[r.eventId], answeredAt: later } : r)),
    }, asked ? 'Un jour a passé. L’établissement a écrit au Dr Souki.' : 'Un jour a passé. Le médecin a répondu à l’établissement.')
  },

  ANSWER_REVIEW(s, { eventId, text }, now) {
    const answer = text?.trim()
    if (!answer || reviewOf(s, eventId)?.status !== 'requested') return s
    return notify({
      ...s,
      reviews: s.reviews.map((r) => (r.eventId === eventId ? { ...r, status: 'answered', answer, answeredAt: now } : r)),
    }, 'Réponse envoyée à l’établissement.', 'done')
  },

  // The medical office checks accesses opened without a code.
  REQUEST_DETAILS(s, { eventId, question }, now) {
    const text = question?.trim()
    if (s.currentViewer !== 'hopital' || !text || !isOver(s, eventId) || anyReview(s, eventId)?.status !== 'scheduled') return s
    return notify(changeReview(s, eventId, { status: 'requested', requestedAt: now, question: text, askedBy: 'hopital' }),
      'Question envoyée au médecin.', 'done')
  },

  // Refusing a justification needs the doctor's answer and a written reason.
  CLOSE_REVIEW(s, { eventId, verdict, comment }, now) {
    const review = anyReview(s, eventId)
    const text = comment?.trim() ?? ''
    if (s.currentViewer !== 'hopital' || !review || !isOver(s, eventId)) return s
    const allowed = verdict === 'justified'
      ? ['scheduled', 'answered'].includes(review.status)
      : verdict === 'unjustified' && review.status === 'answered' && text
    if (!allowed) return s
    const closed = changeReview(s, eventId, { status: 'closed', verdict, comment: text, closedAt: now })
    const own = s.reviews.some((r) => r.eventId === eventId)
    return notify(own ? sendMessage(closed, { kind: 'review', eventId, verdict }, now) : closed,
      own ? 'Vérification terminée. Fatma en est informée.' : 'Vérification terminée.', 'done')
  },

  SUSPEND(s, { doctorId }, now) {
    const doctor = doctorById(doctorId)
    if (s.currentViewer !== 'hopital' || !doctor || s.suspended.includes(doctorId)) return s
    const next = { ...s, suspended: [...s.suspended, doctorId] }
    const cut = doctorId === SOUKI
      ? { ...closeGrant(closeRequest(next, 'cancelled', now), 'suspended', now), pendingRequest: null, lookup: null }
      : next
    return notify(cut, `Habilitation suspendue. Le ${doctor.name} ne peut plus ouvrir de dossier.`, 'done')
  },

  REINSTATE(s, { doctorId }) {
    if (s.currentViewer !== 'hopital' || !s.suspended.includes(doctorId)) return s
    return notify({ ...s, suspended: s.suspended.filter((id) => id !== doctorId) }, 'Habilitation rétablie.', 'done')
  },

  // Progress of a code really sent by SMS or mail. Never holds the code or
  // the full recipient.
  TRANSMISSION: (s, { requestId, channel, to, status, error = null }) =>
    ({ ...s, transmissions: { ...s.transmissions, [requestId]: { channel, to, status, error } } }),

  READ_MESSAGE: (s, { id }) =>
    (s.inbox.some((m) => m.id === id && !m.read)
      ? { ...s, inbox: s.inbox.map((m) => (m.id === id ? { ...m, read: true } : m)) }
      : s),

  DISMISS_CLOSURE: (s) => (s.lastClosure ? { ...s, lastClosure: null } : s),

  SAVE_SETTINGS: (s, { role, values }) =>
    notify({ ...s, settings: { ...s.settings, [role]: { ...s.settings[role], ...values } } }, 'Préférences enregistrées.', 'done'),

  BOOK: (s, { booking }) => ({ ...s, booking: { ...booking, confirmed: true } }),

  NOTICE: (s, { text, tone }) => notify(s, text, tone),
  CLEAR_NOTICE: (s, { id }) => (s.notice?.id === id ? { ...s, notice: null } : s),
}

export function reduce(state, action, now) {
  return HANDLERS[action.type](expire(state, now), action, now)
}
