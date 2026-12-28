import { DAY, DOCTOR, EXAMPLES, MINUTE, PATIENT, START } from './fixtures.js'

// The hospital around Dr Souki. Every name, room, number and access is made
// up. Fatma's own accesses are not here: they come live from the rules.

const MIDNIGHT = START - (14 * 60 + 30) * MINUTE
const at = (day, hour, minute = 0) => MIDNIGHT + day * DAY + (hour * 60 + minute) * MINUTE
export const dayIndex = (t) => Math.floor((t - MIDNIGHT) / DAY)
export const startOfDay = (t) => MIDNIGHT + dayIndex(t) * DAY
export const hourOf = (t) => Math.floor((t - startOfDay(t)) / (60 * MINUTE))

export const HOSPITAL = { name: DOCTOR.institution, person: 'Dr Ayadi', office: 'Direction médicale' }
export const TRIAL = { start: at(-15, 8), days: 30 }
export const FATMA = 'p-fatma'
export const SOUKI = 'souki'

export const SERVICES = [
  { id: 'urgences', name: 'Urgences', since: at(-15, 8) },
  { id: 'medecine', name: 'Médecine interne', since: at(-12, 8) },
  { id: 'cardiologie', name: 'Cardiologie', since: at(-15, 8) },
  { id: 'chirurgie', name: 'Chirurgie', since: at(-8, 8) },
  { id: 'maternite', name: 'Maternité', since: at(-7, 8) },
  { id: 'pneumologie', name: 'Pneumologie', since: at(-5, 8) },
]

// hours: daily duty. off: days without duty, counted from 16 June.
export const STAFF = [
  { id: SOUKI, name: DOCTOR.name, title: DOCTOR.title, service: 'urgences', hours: [8, 20], since: at(-1, 9) },
  { id: 'hamdi', name: 'Dr Hamdi', title: 'Médecin urgentiste', service: 'urgences', hours: [8, 20], since: at(-15, 8) },
  { id: 'zribi', name: 'Dr Zribi', title: 'Médecin urgentiste', service: 'urgences', hours: [20, 8], since: at(-15, 8) },
  { id: 'ferchichi', name: 'Dr Ferchichi', title: 'Interniste, responsable du service', service: 'medecine', hours: [8, 16], since: at(-12, 8) },
  { id: 'benamor', name: 'Dr Ben Amor', title: 'Interniste', service: 'medecine', hours: [8, 18], since: at(-12, 8) },
  { id: 'oueslati', name: 'Dr Oueslati', title: 'Diabétologue', service: 'medecine', hours: [8, 16], off: [-1, 0], since: at(-11, 9) },
  { id: 'belhaj', name: 'Dr Belhaj', title: 'Cardiologue, responsable du service', service: 'cardiologie', hours: [8, 18], since: at(-15, 8) },
  { id: 'trabelsi', name: 'Dr Trabelsi', title: 'Cardiologue', service: 'cardiologie', hours: [8, 18], off: [0, 1], since: at(-15, 8) },
  { id: 'jaziri', name: 'Dr Jaziri', title: 'Chirurgie viscérale', service: 'chirurgie', hours: [7, 17], since: at(-8, 8) },
  { id: 'khelifi', name: 'Dr Khelifi', title: 'Anesthésie-réanimation', service: 'chirurgie', hours: [7, 19], since: at(-8, 8) },
  { id: 'mabrouk', name: 'Dr Mabrouk', title: 'Gynécologie-obstétrique', service: 'maternite', hours: [8, 20], since: at(-7, 8) },
  { id: 'sassi', name: 'Dr Sassi', title: 'Gynécologie-obstétrique', service: 'maternite', hours: [8, 20], since: at(-7, 8) },
  { id: 'chebbi', name: 'Dr Chebbi', title: 'Pneumologue, responsable du service', service: 'pneumologie', hours: [8, 17], since: at(-5, 8) },
  { id: 'gharbi', name: 'Dr Gharbi', title: 'Pneumologue', service: 'pneumologie', hours: [8, 17], off: [0], since: at(-5, 8) },
]
export const doctorById = (id) => STAFF.find((d) => d.id === id)
export const serviceById = (id) => SERVICES.find((s) => s.id === id)

export function isOnDuty(doctor, t) {
  const minutes = (t - startOfDay(t)) / MINUTE
  const [from, to] = doctor.hours
  // A night duty belongs to the evening on which it started.
  const day = from > to && minutes < to * 60 ? dayIndex(t) - 1 : dayIndex(t)
  if (doctor.off?.includes(day)) return false
  return from < to ? minutes >= from * 60 && minutes < to * 60 : minutes >= from * 60 || minutes < to * 60
}

// Small seeded generator: the same history on every machine and every run.
function seeded(seed) {
  let a = (seed * 2654435761) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const pick = (random, list) => list[Math.floor(random() * list.length)]

// name, age, service, doctor, room, arrival [day, h, min], leaves [day, h, min]
const NAMED = [
  ['Salah M.', 47, 'urgences', 'hamdi', 'Box 1', [0, 13, 5]],
  ['Ines K.', 29, 'urgences', 'hamdi', 'Box 3', [0, 13, 40]],
  ['Habib T.', 71, 'urgences', null, 'Accueil', [0, 14, 25]],
  ['Lotfi W.', 45, 'urgences', 'zribi', 'Box 2', [0, 3, 5], [0, 7, 30]],
  ['Ridha H.', 58, 'cardiologie', 'belhaj', 'Ch. 312', [-1, 22, 30]],
  ['Mongi R.', 68, 'cardiologie', 'belhaj', 'Ch. 304', [-6, 10, 15]],
  ['Latifa C.', 71, 'cardiologie', 'belhaj', 'Ch. 306', [-4, 9, 30]],
  ['Hédi S.', 59, 'cardiologie', 'trabelsi', 'Ch. 309', [-3, 15, 10]],
  ['Naïma J.', 64, 'cardiologie', 'trabelsi', 'Ch. 311', [-1, 11, 20]],
  ['Zohra M.', 66, 'medecine', 'ferchichi', 'Ch. 201', [-9, 9, 0]],
  ['Abdelkader N.', 78, 'medecine', 'ferchichi', 'Ch. 203', [-7, 14, 40]],
  ['Samia L.', 52, 'medecine', 'benamor', 'Ch. 205', [-5, 10, 5]],
  ['Rachid F.', 61, 'medecine', 'oueslati', 'Ch. 208', [-5, 16, 0]],
  ['Khadija T.', 69, 'medecine', 'oueslati', 'Ch. 210', [-2, 12, 30]],
  ['Nizar G.', 44, 'medecine', 'benamor', 'Ch. 214', [-1, 9, 45]],
  ['Walid D.', 38, 'chirurgie', 'jaziri', 'Ch. 402', [-4, 13, 20]],
  ['Monia H.', 47, 'chirurgie', 'jaziri', 'Ch. 405', [-3, 8, 30]],
  ['Sofiène B.', 33, 'chirurgie', 'khelifi', 'Ch. 407', [-2, 18, 10]],
  ['Faouzi K.', 57, 'chirurgie', 'jaziri', 'Ch. 410', [-1, 7, 50]],
  ['Amel R.', 31, 'maternite', 'mabrouk', 'Ch. 501', [-3, 6, 40]],
  ['Sirine O.', 27, 'maternite', 'sassi', 'Ch. 503', [-2, 21, 15]],
  ['Rim A.', 34, 'maternite', 'mabrouk', 'Ch. 504', [-1, 13, 0]],
  ['Olfa S.', 29, 'maternite', 'sassi', 'Ch. 508', [0, 5, 20]],
  ['Béchir L.', 70, 'pneumologie', 'chebbi', 'Ch. 602', [-5, 11, 0]],
  ['Souad E.', 63, 'pneumologie', 'chebbi', 'Ch. 604', [-3, 10, 30]],
  ['Mourad J.', 55, 'pneumologie', 'gharbi', 'Ch. 606', [-2, 9, 15]],
  ['Karim Y.', 41, 'urgences', 'hamdi', 'Box 5', [0, 8, 10], [0, 10, 40]],
  ['Meriem D.', 35, 'urgences', 'hamdi', 'Box 2', [0, 9, 5], [0, 11, 20]],
  ['Slim E.', 50, 'urgences', 'hamdi', 'Box 6', [0, 10, 0], [0, 12, 40]],
  ['Dalila F.', 74, 'urgences', 'hamdi', 'Box 3', [-7, 11, 35], [-7, 16, 0]],
  ['Taoufik A.', 53, 'chirurgie', 'khelifi', 'Ch. 404', [-4, 15, 45], [-1, 10, 0]],
  ['Hayet Z.', 62, 'cardiologie', 'trabelsi', 'Ch. 305', [-13, 10, 0], [-9, 11, 0]],
]

const WOMEN = ['Aïda', 'Asma', 'Basma', 'Chiraz', 'Dorra', 'Emna', 'Fadwa', 'Ghada', 'Hajer', 'Imen', 'Jihène', 'Leïla', 'Mouna', 'Nadia', 'Rania', 'Sonia', 'Wafa', 'Yosra']
const MEN = ['Adel', 'Anis', 'Chokri', 'Farid', 'Hatem', 'Issam', 'Jamel', 'Kamel', 'Mehdi', 'Nabil', 'Othman', 'Ramzi', 'Sami', 'Tarek', 'Yassine', 'Zied']

function makePatients() {
  const random = seeded(41)
  const digits = () => String(1000 + Math.floor(random() * 9000))
  const list = NAMED.map(([name, age, service, doctor, room, arrival, leaving], i) => ({
    id: `p${String(i + 1).padStart(3, '0')}`, name, age, service, doctor, room, cin: `CIN •••• ${digits()}`,
    arrivedAt: at(...arrival), leftAt: leaving ? at(...leaving) : null,
  }))
  const names = new Set([...list.map((p) => p.name), PATIENT.name])
  const add = (service, day, women) => {
    let name
    do name = `${pick(random, women ?? random() < 0.5 ? WOMEN : MEN)} ${String.fromCharCode(65 + Math.floor(random() * 26))}.`
    while (names.has(name))
    names.add(name)
    const urgent = service === 'urgences'
    const arrivedAt = at(day, 8 + Math.floor(random() * (urgent ? 7 : 5)), Math.floor(random() * 12) * 5)
    list.push({
      id: `p${String(list.length + 1).padStart(3, '0')}`, name, service, cin: `CIN •••• ${digits()}`,
      age: service === 'maternite' ? 22 + Math.floor(random() * 18) : 24 + Math.floor(random() * 55),
      doctor: urgent ? 'hamdi' : pick(random, STAFF.filter((d) => d.service === service)).id,
      room: urgent ? `Box ${1 + Math.floor(random() * 6)}` : `Ch. ${{ medecine: 2, cardiologie: 3, chirurgie: 4, maternite: 5, pneumologie: 6 }[service]}${String(1 + Math.floor(random() * 18)).padStart(2, '0')}`,
      arrivedAt,
      leftAt: urgent ? arrivedAt + (90 + Math.floor(random() * 30) * 5) * MINUTE : arrivedAt + (1 + Math.floor(random() * 4)) * DAY + 3 * 60 * MINUTE,
    })
  }
  for (let day = -15; day <= 10; day++) {
    if (day !== 0) for (let i = 0; i < 3 + (day % 2 === 0); i++) add('urgences', day)
    if (day < -3 || day > 0) {
      for (const { id, since } of SERVICES) if (id !== 'urgences' && at(day, 9) >= since && random() < 0.55) add(id, day, id === 'maternite')
    }
  }
  list.push({
    id: FATMA, name: PATIENT.name, age: PATIENT.age, service: 'urgences', doctor: SOUKI, room: 'Box 4', cin: PATIENT.cin,
    arrivedAt: PATIENT.arrivedAt, leftAt: null,
  })
  return list
}
export const PATIENTS = makePatients()
export const patientById = (id) => PATIENTS.find((p) => p.id === id)
const named = (name) => PATIENTS.find((p) => p.name === name).id

// Accesses without a code, with their check by the medical office.
const EMERGENCIES = [
  {
    id: 'u0616', doctorId: 'zribi', patientId: named('Lotfi W.'), openedAt: at(0, 3, 12), closedAt: at(0, 3, 21),
    purpose: 'Patient inconscient',
    justification: 'Amené par la protection civile après un malaise sur la voie publique. Aucun proche présent.',
    review: { status: 'scheduled' },
    reply: 'Le patient n’avait pas repris connaissance à son arrivée. J’ai lu le résumé d’urgence pour vérifier ses allergies et ses traitements.',
  },
  {
    id: 'u0615', doctorId: 'zribi', patientId: named('Ridha H.'), openedAt: at(-1, 22, 41), closedAt: at(-1, 22, 53), service: 'urgences',
    purpose: 'Patient incapable de communiquer',
    justification: 'Détresse à l’arrivée, réponses impossibles. Vérification des traitements avant transfert.',
    review: {
      status: 'answered', requestedAt: at(0, 9, 10), question: EXAMPLES.question, answeredAt: at(0, 11, 25),
      answer: 'Le patient ne pouvait pas parler. J’ai consulté ses traitements et un compte rendu antérieur, puis je l’ai transféré en cardiologie.',
    },
  },
  {
    id: 'u0612', doctorId: 'khelifi', patientId: named('Taoufik A.'), openedAt: at(-4, 16, 5), closedAt: at(-4, 16, 19),
    purpose: 'Pronostic vital engagé',
    justification: 'Passage au bloc en urgence, recherche d’antécédents avant l’anesthésie.',
    review: { status: 'closed', verdict: 'justified', closedAt: at(-3, 10, 20), comment: 'Justification suffisante.' },
  },
  {
    id: 'u0609', doctorId: 'hamdi', patientId: named('Dalila F.'), openedAt: at(-7, 11, 48), closedAt: at(-7, 11, 57),
    purpose: 'Patient incapable de communiquer',
    justification: 'Patiente désorientée, sans accompagnant ni papiers médicaux.',
    review: { status: 'closed', verdict: 'justified', closedAt: at(-6, 9, 40), comment: 'Justification suffisante.' },
  },
  {
    id: 'u0605', doctorId: 'trabelsi', patientId: named('Hayet Z.'), openedAt: at(-11, 17, 30), closedAt: at(-11, 17, 36),
    purpose: 'Patient incapable de communiquer',
    justification: 'Consultation du dossier avant la visite.',
    review: {
      status: 'closed', verdict: 'unjustified', closedAt: at(-9, 14, 0), requestedAt: at(-10, 9, 0), question: EXAMPLES.question,
      answeredAt: at(-10, 15, 35), answer: 'La patiente dormait. Je n’ai pas voulu la réveiller pour demander le code.',
      comment: 'La patiente pouvait donner un code à son réveil. Rappel des règles fait avec le médecin.',
    },
  },
]
export const REPLIES = Object.fromEntries(EMERGENCIES.filter((e) => e.reply).map((e) => [e.id, e.reply]))
export const OTHER_REVIEWS = EMERGENCIES.map(({ id, review }) => ({ eventId: id, answer: '', ...review }))

function makeLog() {
  const log = EMERGENCIES.map(({ review, reply, service, ...e }) => ({
    ...e, kind: 'emergency', closedBy: 'doctor', serviceId: service ?? doctorById(e.doctorId).service,
  }))
  const add = (patient, doctorId, openedAt, minutes, purpose = 'Suivi') => log.push({
    id: '', kind: 'consultation', doctorId, patientId: patient.id, serviceId: patient.service, purpose,
    justification: '', openedAt, closedAt: openedAt + minutes * MINUTE, closedBy: minutes === 15 ? 'timeout' : 'doctor',
  })
  const scripted = [
    ['Salah M.', 'hamdi', 13, 14, 9], ['Ines K.', 'hamdi', 13, 52, 7], ['Salah M.', 'hamdi', 14, 8, 6],
    ['Mongi R.', 'belhaj', 14, 21, 15], ['Olfa S.', 'sassi', 14, 24, 15],
  ]
  for (const [name, doctorId, h, m, length] of scripted) add(patientById(named(name)), doctorId, at(0, h, m), length, name === 'Mongi R.' ? 'Suivi' : 'Consultation')

  PATIENTS.forEach((patient, i) => {
    if (patient.id === FATMA || !patient.doctor) return
    for (let day = dayIndex(patient.arrivedAt); day <= 10; day++) {
      const from = Math.max(patient.arrivedAt + 6 * MINUTE, at(day, 8, 15))
      const to = Math.min(patient.leftAt ?? Infinity, at(day, 17, 40))
      if (patient.leftAt && at(day, 0) > patient.leftAt) break
      if (to - from < 20 * MINUTE || (day === 0 && ['Salah M.', 'Ines K.'].includes(patient.name))) continue
      const random = seeded(i * 97 + day * 13 + 500)
      const weekend = [0, 6].includes(new Date(at(day, 12)).getUTCDay())
      const count = weekend ? Number(random() < 0.5) : 1 + (random() < 0.5) + (random() < 0.18)
      const team = STAFF.filter((d) => d.service === patient.service && d.id !== SOUKI && d.id !== 'zribi' && !d.off?.includes(day))
      for (let k = 0; k < count; k++) {
        let openedAt = from + Math.floor((random() ** 1.5 * (to - from)) / MINUTE) * MINUTE
        // Keep the first half hour of the demo for what happens to Fatma.
        if (day === 0 && openedAt > at(0, 14, 26) && openedAt < at(0, 15, 15)) openedAt -= 75 * MINUTE
        const own = team.find((d) => d.id === patient.doctor)
        const doctor = own && random() < 0.8 ? own : pick(random, team)
        const minutes = random() < 0.1 ? 15 : 3 + Math.floor(random() * 10)
        if (openedAt < from || !isOnDuty(doctor, openedAt)) continue
        add(patient, doctor.id, openedAt, minutes, k === 0 && day === dayIndex(patient.arrivedAt) ? 'Consultation' : 'Suivi')
      }
    }
  })
  log.sort((a, b) => a.openedAt - b.openedAt)
  log.forEach((e, i) => { if (!e.id) e.id = `h${String(i + 1).padStart(4, '0')}` })
  return log
}
const LOG = makeLog()

// The whole journal at a given time, newest first. An access whose end is
// still ahead of the clock is an open one.
export function hospitalLog(state, now) {
  const live = state.auditEvents.map((e) => ({ ...e, doctorId: SOUKI, patientId: FATMA, serviceId: 'urgences' }))
  const past = LOG.filter((e) => e.openedAt <= now).map((e) => (e.closedAt > now ? { ...e, closedAt: null, closedBy: null, endsAt: e.closedAt } : e))
  return [...live, ...past].sort((a, b) => b.openedAt - a.openedAt)
}
export const onDay = (log, day) => log.filter((e) => dayIndex(e.openedAt) === day)
export const patientsAt = (now) => PATIENTS.filter((p) => p.arrivedAt <= now)
export const isPresent = (patient, now) => patient.arrivedAt <= now && !(patient.leftAt <= now && patient.leftAt)

// Every check, with its access: Dr Souki's come from the demo, the rest from above.
export function allReviews(state, now) {
  const log = hospitalLog(state, now)
  return [...state.reviews, ...state.hospitalReviews]
    .map((review) => ({ ...review, event: log.find((e) => e.id === review.eventId) }))
    .filter((r) => r.event)
    .sort((a, b) => b.event.openedAt - a.event.openedAt)
}
export const needsDecision = (review) => Boolean(review.event.closedAt) && ['scheduled', 'answered'].includes(review.status)
