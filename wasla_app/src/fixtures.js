// Every person, facility, reference and value below is fictional.

export const MINUTE = 60_000
export const DAY = 24 * 60 * MINUTE

// Tuesday 16 June 2026, 14:30 in Tunis (UTC+1, no daylight saving).
export const START = Date.UTC(2026, 5, 16, 13, 30)
export const TIME_ZONE = 'Africa/Tunis'

export const REQUEST_TTL = 5 * MINUTE
export const GRANT_TTL = 15 * MINUTE
export const MAX_ATTEMPTS = 3
export const CIN_LENGTH = 8

export const DOCTOR = {
  name: 'Dr Souki',
  title: 'Médecin urgentiste',
  unit: 'Urgences',
  institution: 'CHU de Tunis',
  contact: 's•••@example.test',
}

// The key of a record is the national identity card number (CIN): 8 digits.
// This one is made up. Screens other than the search field only show its end.
export const PATIENT = {
  id: '09644821',
  name: 'Fatma B.',
  age: 62,
  city: 'Kairouan',
  cin: 'CIN •••• 4821',
  contact: 'f•••@example.test',
  allergy: 'Allergie à la pénicilline',
  history: ['Diabète de type 2', 'Hypertension artérielle'],
  treatments: [
    { name: 'Metformine', dose: '850 mg' },
    { name: 'Amlodipine', dose: '5 mg' },
  ],
  arrivedAt: Date.UTC(2026, 5, 16, 13, 10),
}

export const EXAMS = [
  {
    ref: 'KRN-0114',
    type: 'Analyses',
    title: 'Bilan sanguin',
    at: Date.UTC(2026, 0, 14, 8, 20),
    city: 'Kairouan',
    place: 'CSB de Kairouan',
    sector: 'Public',
    author: 'Dr L. Mansour, biologiste',
    rows: [
      { label: 'Glycémie à jeun', value: '1,48', unit: 'g/L', range: '0,70 – 1,10', above: true },
      { label: 'HbA1c', value: '7,8', unit: '%', range: '4,0 – 6,0', above: true },
      { label: 'Créatinine', value: '78', unit: 'µmol/L', range: '45 – 84' },
      { label: 'Potassium', value: '4,3', unit: 'mmol/L', range: '3,5 – 5,0' },
      { label: 'Hémoglobine', value: '12,9', unit: 'g/dL', range: '12,0 – 16,0' },
      { label: 'Plaquettes', value: '248', unit: 'G/L', range: '150 – 400' },
    ],
    note: 'Prélèvement à jeun. Résultats transmis par le laboratoire du CSB.',
  },
  {
    ref: 'SOU-0311',
    type: 'Imagerie',
    title: 'Échographie cardiaque',
    at: Date.UTC(2026, 2, 11, 9, 45),
    city: 'Sousse',
    place: 'Cabinet de cardiologie, Sousse',
    sector: 'Privé',
    author: 'Dr H. Karoui, cardiologue',
    rows: [
      { label: 'Fraction d’éjection (VG)', value: '60', unit: '%', range: '≥ 55' },
      { label: 'Diamètre télédiastolique (VG)', value: '48', unit: 'mm', range: '38 – 52' },
      { label: 'Septum interventriculaire', value: '11', unit: 'mm', range: '6 – 9', above: true },
      { label: 'Oreillette gauche', value: '37', unit: 'mm', range: '27 – 38' },
    ],
    note: 'Ventricule gauche non dilaté. Pas d’épanchement péricardique. Images conservées au cabinet.',
  },
]

// Other people on the emergency board. They belong to other doctors, so they
// are displayed as information only and carry no control.
export const BOARD = [
  { time: '13 h 05', name: 'Salah M.', age: 47, room: 'Box 1', doctor: 'Dr Hamdi', status: 'Autre médecin' },
  { time: '13 h 40', name: 'Ines K.', age: 29, room: 'Box 3', doctor: 'Dr Hamdi', status: 'Autre médecin' },
  { time: '14 h 10', patient: true, room: 'Box 4', doctor: 'Dr Souki' },
  { time: '14 h 25', name: 'Habib T.', age: 71, room: 'Accueil', doctor: 'À attribuer', status: 'En attente' },
]

export const PURPOSES = ['Consultation', 'Suivi']
export const EMERGENCY_REASONS = [
  'Patiente inconsciente',
  'Patiente incapable de communiquer',
  'Pronostic vital engagé',
]

export const EXAMPLES = {
  justification: 'Malaise à l’accueil, aucune réponse aux questions. Recherche d’allergies et de traitements.',
  note: 'Compte rendu de Sousse consulté avec la patiente.',
  question: 'Bonjour, pouvez-vous préciser pourquoi le patient ne pouvait pas donner de code, et ce que vous avez consulté ?',
  answer: 'La patiente ne pouvait pas répondre à son arrivée. J’ai consulté ses allergies, ses traitements et l’échographie de mars.',
}

export const SLOTS = [
  { id: 'jeu-10', at: Date.UTC(2026, 5, 18, 9, 0) },
  { id: 'jeu-14', at: Date.UTC(2026, 5, 18, 13, 0) },
  { id: 'ven-09', at: Date.UTC(2026, 5, 19, 8, 30) },
  { id: 'lun-11', at: Date.UTC(2026, 5, 22, 10, 0) },
]

export const DEFAULT_BOOKING = {
  clinic: 'Clinique Démo Sousse',
  email: 'direction@clinique-demo.example',
  slot: 'jeu-10',
  confirmed: false,
}

export const DEFAULT_SETTINGS = {
  medecin: { largeText: false, compactLists: false, defaultPurpose: 'Consultation' },
  patiente: { largeText: false, compactLists: false, noteMessages: true, endMessages: false },
  hopital: { largeText: false, compactLists: false },
}
