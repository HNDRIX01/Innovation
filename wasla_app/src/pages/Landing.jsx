import { useState } from 'react'
import { DOCTOR, EXAMS, PATIENT, START } from '../fixtures.js'
import { date, time } from '../format.js'
import { dispatch, navigate, useStore } from '../store.js'
import { Landmark, Logo, RouteDrawing } from '../ui/Art.jsx'
import { AccessKind, Button } from '../ui/bits.jsx'
import { FICTION } from '../ui/Shell.jsx'
import { ROUTE } from '../ui/thread.js'
import { Facade } from '../ui/Facade.jsx'
import { dayIndex, hospitalLog, onDay } from '../hospital.js'
import { initialState } from '../rules.js'
import { Booking } from './Booking.jsx'
import { Allergy, Brief, Journey } from './RecordParts.jsx'

const CAPTIONS = [
  ['Le sachet', 'Resté à la maison', 'Radios, analyses, ordonnances'],
  ['Kairouan', date(EXAMS[0].at), 'Bilan sanguin, CSB public'],
  ['Sousse', date(EXAMS[1].at), 'Échographie, cabinet privé'],
  ['Tunis', 'Aujourd’hui', 'Urgences, CHU de Tunis'],
]

const FIRST_DAY = onDay(hospitalLog(initialState(), START), dayIndex(START))

export function Landing() {
  const { booking } = useStore()
  const [asking, setAsking] = useState(false)
  const enter = (role) => { dispatch({ type: 'SIGN_IN', role }); navigate(`/${role}`) }

  return (
    <div className="landing">
      <header className="site-head">
        <Logo size={36} />
        <span className="fiction">{FICTION}</span>
        <Button onClick={() => navigate('/connexion')}>Se connecter</Button>
      </header>

      <main>
      <section className="hero">
        <div className="hero-text">
          <h1 tabIndex={-1}>Le dossier médical qui suit le patient. <span>Pas l’inverse.</span></h1>
          <div>
            <p>Les papiers de Fatma sont restés à Kairouan, dans un sachet en plastique. Elle est aux urgences à Tunis, et le Dr Souki cherche son échographie de mars.</p>
            <div className="actions">
              <Button kind="white" onClick={() => enter('medecin')}>Explorer le cas de Fatma</Button>
              <Button kind="ghost" onClick={() => setAsking(true)}>Demander une démo de 15 min</Button>
            </div>
          </div>
        </div>
        <div className="route">
          <RouteDrawing />
          <ol>
            {CAPTIONS.map(([place, when, what], i) => (
              <li key={place} style={{ '--x': `${(ROUTE.stops[i][1] / ROUTE.width) * 100}%` }}>
                <Landmark name={ROUTE.stops[i][0]} />
                <div><b>{place}</b><span>{when}</span><span>{what}</span></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="pitch">
        <div className="pitch-text">
          <h2>À Tunis, le Dr Souki lit l’examen fait à Sousse.</h2>
          <dl>
            <dt>L’allergie en premier</dt>
            <dd>Avant les documents, avant l’historique.</dd>
            <dt>Public et privé sur la même ligne</dt>
            <dd>Chaque document garde sa source, sa date et son auteur.</dd>
            <dt>Une trace à chaque ouverture</dt>
            <dd>Fatma sait qui a lu son dossier, quand et pourquoi.</dd>
          </dl>
        </div>
        <div className="sheet preview" aria-label="Aperçu du dossier de Fatma" role="group">
          <div className="record-head">
            <div><h3>{PATIENT.name}</h3><p>{PATIENT.age} ans · {PATIENT.city} · {PATIENT.cin}</p></div>
            <Allergy />
          </div>
          <Journey exams={EXAMS} today={{ at: START, text: 'Consultation en cours' }} />
          <Brief />
          <p className="trace"><AccessKind kind="consultation" /><span>{DOCTOR.name}, {DOCTOR.unit}, {DOCTOR.institution} · {time(START)}</span></p>
        </div>
      </section>

      <section className="consent">
        <h2>Sans l’accord de Fatma, le dossier reste fermé.</h2>
        <div>
          <h3>Elle peut répondre</h3>
          <p>Elle reçoit un code à six chiffres, valable cinq minutes. Elle le dit au médecin, ou elle refuse. Elle peut retirer l’accès à tout moment.</p>
        </div>
        <div>
          <h3>Elle ne peut pas répondre</h3>
          <p>L’accès d’urgence s’ouvre tout de suite, sur motif écrit. L’établissement le vérifie ensuite, et Fatma le voit dans son journal.</p>
        </div>
      </section>

      <section className="for-hospital">
        <div className="for-hospital-text">
          <h2>L’hôpital voit qui ouvre quoi, et pourquoi.</h2>
          <div>
            <p>Chaque fenêtre allumée est un dossier ouvert aujourd’hui. En orange, un accès d’urgence que la direction médicale doit vérifier. Elle ne lit jamais le contenu des dossiers.</p>
            <div className="actions"><Button kind="white" onClick={() => enter('hopital')}>Entrer dans l’espace hôpital</Button></div>
          </div>
        </div>
        <Facade events={FIRST_DAY} now={START} />
      </section>

      <section className="closing">
        <Landmark name="sachet" />
        <div>
          <h2>Le sachet en plastique peut enfin prendre sa retraite.</h2>
          <p>Vous dirigez un hôpital, une clinique ou un laboratoire ? Quinze minutes suffisent pour voir le parcours de Fatma en entier.</p>
          <div className="actions">
            <Button kind="white" onClick={() => setAsking(true)}>{booking.confirmed ? 'Voir ma demande de démo' : 'Choisir un créneau'}</Button>
          </div>
        </div>
      </section>

      </main>

      <footer className="site-foot">
        <Logo size={28} />
        <p>Projet étudiant, Design et ingénierie de l’innovation. {FICTION}. Aucun déploiement ni partenariat public en cours.</p>
      </footer>
      {asking && <Booking onClose={() => setAsking(false)} />}
    </div>
  )
}
