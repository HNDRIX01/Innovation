import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canAdvanceDay, initialState, reduce, unreadCount } from '../src/rules.js'
import { doctorById, hospitalLog, isOnDuty, patientById } from '../src/hospital.js'
import { DAY, GRANT_TTL, MINUTE, REQUEST_TTL, START } from '../src/fixtures.js'

// Plays a list of [action, minutes elapsed] on a fresh state.
function play(steps, from = initialState()) {
  let at = START
  return steps.reduce((state, step) => {
    const [action, minutes = 0] = Array.isArray(step) ? step : [step]
    at += minutes * MINUTE
    return reduce(state, action, at + state.simulatedClock.offset)
  }, from)
}

const CIN = '09644821'
const signIn = { type: 'SIGN_IN', role: 'medecin' }
const identify = [signIn, { type: 'LOOKUP', query: CIN }, { type: 'CONFIRM_IDENTITY' }]
const send = (code) => ({ type: 'SEND_CODE', purpose: 'Consultation', code })
const attempt = (value) => [{ type: 'TYPE_CODE', value }, { type: 'SUBMIT_CODE' }]
const opened = [...identify, send('111111'), ...attempt('111111')]
const emergency = { type: 'CONFIRM_EMERGENCY', reason: 'Patiente inconsciente', justification: 'Exemple' }

test('a patient is found by the eight digits of the CIN, and nothing else', () => {
  for (const query of [CIN, ' 0964 4821 ', '09.644.821']) {
    assert.equal(play([signIn, { type: 'LOOKUP', query }]).lookup.patientId, CIN)
  }
  for (const query of ['4821', '0964482', '9644821', '11112222', 'WAS-4821', '']) {
    assert.equal(play([signIn, { type: 'LOOKUP', query }]).lookup.patientId, null, query)
  }
})

test('no code can be sent before the identity is confirmed', () => {
  const state = play([signIn, { type: 'LOOKUP', query: CIN }, send('111111')])
  assert.equal(state.pendingRequest, null)
  assert.equal(state.inbox.length, 0)
})

test('the right code opens once: one entry, one notification', () => {
  const state = play([...opened, { type: 'SUBMIT_CODE' }, { type: 'NAVIGATE', path: '/medecin/dossier' }])
  assert.ok(state.activeGrant)
  assert.equal(state.auditEvents.length, 1)
  assert.deepEqual(state.inbox.map((m) => m.kind), ['access', 'code'])
  assert.equal(state.inbox[1].codeStatus, 'used')
})

test('three errors block the request without any entry', () => {
  const state = play([...identify, send('111111'), ...attempt('000000'), ...attempt('222222'), ...attempt('333333'), ...attempt('111111')])
  assert.equal(state.pendingRequest.status, 'blocked')
  assert.equal(state.activeGrant, null)
  assert.equal(state.auditEvents.length, 0)
})

test('an incomplete code is not counted as an attempt', () => {
  assert.equal(play([...identify, send('111111'), ...attempt('111')]).pendingRequest.attempts, 0)
})

test('a resend kills the previous code', () => {
  const state = play([...identify, send('111111'), send('222222'), ...attempt('111111')])
  assert.equal(state.activeGrant, null)
  assert.match(state.pendingRequest.error, /n’est plus valable/)
  assert.deepEqual(state.inbox.map((m) => m.codeStatus), ['pending', 'replaced'])
  assert.ok(play(attempt('222222'), state).activeGrant)
})

test('expired and declined codes stay closed', () => {
  const late = play([...identify, send('111111'), [{ type: 'TYPE_CODE', value: '111111' }, REQUEST_TTL / MINUTE], { type: 'SUBMIT_CODE' }])
  assert.equal(late.pendingRequest.status, 'expired')
  const pending = play([...identify, send('111111')])
  const declined = play([{ type: 'DECLINE', requestId: pending.pendingRequest.id }, ...attempt('111111')], pending)
  assert.equal(declined.pendingRequest.status, 'declined')
  for (const state of [late, declined]) assert.equal(state.auditEvents.length, 0)
})

test('cancelling, changing patient and signing out invalidate the code', () => {
  for (const type of ['CANCEL_REQUEST', 'CHANGE_PATIENT', 'SIGN_OUT']) {
    const state = play([...identify, send('111111'), { type }])
    assert.equal(state.pendingRequest, null, type)
    assert.equal(state.inbox[0].codeStatus, 'cancelled', type)
  }
})

test('switching role keeps the request; signing out ends the access', () => {
  const pending = play([...identify, send('111111'), { type: 'SWITCH_ROLE', role: 'patiente' }, { type: 'SWITCH_ROLE', role: 'medecin' }])
  assert.equal(pending.pendingRequest.status, 'pending')
  const out = play([...opened, { type: 'SIGN_OUT' }])
  assert.equal(out.activeGrant, null)
  assert.equal(out.auditEvents[0].closedBy, 'signout')
})

test('a session ends after fifteen minutes and refuses a late note', () => {
  const state = play([...opened, [{ type: 'ADD_NOTE', text: 'Trop tard' }, GRANT_TTL / MINUTE]])
  assert.equal(state.activeGrant, null)
  assert.equal(state.notes.length, 0)
  assert.equal(state.auditEvents[0].closedBy, 'timeout')
})

test('a note is an addition, not a new access', () => {
  const state = play([...opened, { type: 'ADD_NOTE', text: ' Vu ' }, { type: 'SWITCH_ROLE', role: 'patiente' }, { type: 'REVOKE_ACCESS' }])
  assert.equal(state.auditEvents.length, 1)
  assert.equal(state.notes[0].text, 'Vu')
  assert.equal(state.activeGrant, null)
  assert.equal(state.auditEvents[0].closedBy, 'patient')
})

test('a used code never reopens the record', () => {
  const state = play([...opened, { type: 'END_ACCESS' }, ...attempt('111111')])
  assert.equal(state.activeGrant, null)
  assert.equal(state.auditEvents.length, 1)
})

test('emergency access needs a reason, kills the code and is read-only', () => {
  assert.equal(play([...identify, { ...emergency, justification: '  ' }]).activeGrant, null)
  assert.equal(play([signIn, emergency]).activeGrant, null)
  const state = play([...identify, send('111111'), emergency, { type: 'ADD_NOTE', text: 'Non' }])
  assert.equal(state.activeGrant.kind, 'emergency')
  assert.equal(state.notes.length, 0)
  assert.deepEqual(state.inbox.map((m) => m.codeStatus ?? m.kind), ['emergency', 'cancelled'])
  assert.equal(play([{ type: 'SWITCH_ROLE', role: 'patiente' }, { type: 'REVOKE_ACCESS' }], state).activeGrant.kind, 'emergency')
})

test('the follow-up exists only after the access is closed and a day has passed', () => {
  const open = play([...identify, emergency])
  assert.equal(canAdvanceDay(open), false)
  assert.equal(play([{ type: 'ADVANCE_DAY' }], open).simulatedClock.offset, 0)
  const closed = play([{ type: 'END_ACCESS' }], open)
  assert.equal(closed.reviews[0].status, 'scheduled')
  const next = play([{ type: 'ADVANCE_DAY' }], closed)
  assert.equal(next.simulatedClock.offset, DAY)
  assert.equal(next.reviews[0].status, 'requested')
  const eventId = next.auditEvents[0].id
  const answered = play([{ type: 'ANSWER_REVIEW', eventId, text: 'Réponse' }], next)
  assert.equal(answered.reviews[0].status, 'answered')
  assert.equal(answered.auditEvents.length, 1)
})

test('optional messages follow the patient’s preferences, access notices do not', () => {
  const quiet = { type: 'SAVE_SETTINGS', role: 'patiente', values: { noteMessages: false, endMessages: true } }
  const state = play([quiet, ...opened, { type: 'ADD_NOTE', text: 'Vu' }, { type: 'END_ACCESS' }])
  assert.deepEqual(state.inbox.map((m) => m.kind), ['closed', 'access', 'code'])
  assert.equal(unreadCount(state), 3)
})

const hospital = { type: 'SWITCH_ROLE', role: 'hopital' }
const doctor = { type: 'SWITCH_ROLE', role: 'medecin' }

test('the hospital questions an emergency access, reads the answer and closes the check', () => {
  const open = play([...identify, emergency, hospital])
  const eventId = open.auditEvents[0].id
  const ask = { type: 'REQUEST_DETAILS', eventId, question: 'Pourquoi ?' }
  assert.equal(play([ask], open).reviews[0].status, 'scheduled', 'the access is still open')

  const asked = play([doctor, { type: 'END_ACCESS' }, ask, hospital, { ...ask, question: ' ' }, ask], open)
  assert.equal(asked.reviews[0].status, 'requested')
  assert.equal(asked.reviews[0].question, 'Pourquoi ?')
  const close = (verdict, comment) => ({ type: 'CLOSE_REVIEW', eventId, verdict, comment })
  assert.equal(play([close('justified')], asked).reviews[0].status, 'requested', 'the answer is awaited')

  const answered = play([doctor, { type: 'ANSWER_REVIEW', eventId, text: 'Inconsciente' }, close('justified'), hospital], asked)
  assert.equal(answered.reviews[0].status, 'answered', 'only the hospital decides')
  assert.equal(play([close('unjustified', ' ')], answered).reviews[0].status, 'answered', 'a refusal needs a reason')
  const closed = play([close('justified'), close('unjustified', 'Non')], answered)
  assert.equal(closed.reviews[0].verdict, 'justified')
  assert.equal(closed.inbox[0].kind, 'review')
  assert.equal(closed.inbox.filter((m) => m.kind === 'review').length, 1)
})

test('another doctor answers the next day, and Fatma is not told about it', () => {
  const start = play([{ type: 'SIGN_IN', role: 'hopital' }])
  assert.equal(canAdvanceDay(start), false)
  const asked = play([{ type: 'REQUEST_DETAILS', eventId: 'u0616', question: 'Pourquoi ?' }], start)
  assert.equal(canAdvanceDay(asked), true)
  const answered = play([{ type: 'ADVANCE_DAY' }], asked)
  const review = answered.hospitalReviews.find((r) => r.eventId === 'u0616')
  assert.equal(review.status, 'answered')
  assert.match(review.answer, /repris connaissance/)
  assert.equal(play([{ type: 'CLOSE_REVIEW', eventId: 'u0616', verdict: 'justified' }], answered).inbox.length, 0)
})

test('suspending a doctor closes the record and blocks every way in', () => {
  const state = play([...opened, { type: 'SUSPEND', doctorId: 'souki' }])
  assert.ok(state.activeGrant, 'a doctor cannot suspend anyone')
  const cut = play([hospital, { type: 'SUSPEND', doctorId: 'souki' }, ...identify, send('222222'), emergency], state)
  assert.equal(cut.activeGrant, null)
  assert.equal(cut.lookup, null)
  assert.equal(cut.pendingRequest, null)
  assert.equal(cut.auditEvents.length, 1)
  assert.equal(cut.auditEvents[0].closedBy, 'suspended')
  const back = play([hospital, { type: 'REINSTATE', doctorId: 'souki' }, doctor, ...opened.slice(1)], cut)
  assert.ok(back.activeGrant)
})

test('a pending code dies when the doctor is suspended', () => {
  const state = play([...identify, send('111111'), hospital, { type: 'SUSPEND', doctorId: 'souki' }, doctor, ...attempt('111111')])
  assert.equal(state.activeGrant, null)
  assert.equal(state.inbox[0].codeStatus, 'cancelled')
})

test('the hospital journal is coherent: right service, on duty, during the stay', () => {
  const log = hospitalLog(initialState(), START + 9 * DAY)
  assert.equal(new Set(log.map((e) => e.id)).size, log.length)
  for (const e of log) {
    const who = doctorById(e.doctorId)
    const patient = patientById(e.patientId)
    assert.ok(isOnDuty(who, e.openedAt) && e.openedAt >= who.since, `${e.id} duty`)
    assert.ok(e.openedAt >= patient.arrivedAt && (!patient.leftAt || e.openedAt <= patient.leftAt), `${e.id} stay`)
  }
  assert.equal(log.some((e) => e.doctorId === 'souki'), false, 'Dr Souki starts the demo without any access')
  const live = hospitalLog(play([...opened]), START)
  assert.equal(live[0].patientId, 'p-fatma')
  assert.equal(live[0].closedAt, null)
})
