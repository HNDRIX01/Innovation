import { dispatch, navigate } from '../store.js'
import { Logo } from '../ui/Art.jsx'
import { Button } from '../ui/bits.jsx'
import { FICTION, PEOPLE } from '../ui/Shell.jsx'

const DOORS = [
  { role: 'medecin', title: 'Professionnel de santé', text: 'Chercher un patient et demander l’accès à son dossier.' },
  { role: 'hopital', title: 'Établissement', text: 'Suivre les accès de tout l’hôpital et vérifier ceux qui ont été ouverts sans code.' },
  { role: 'patiente', title: 'Patient', text: 'Lire ses documents et décider qui peut les consulter.' },
]

export function SignIn() {
  const enter = (role) => { dispatch({ type: 'SIGN_IN', role }); navigate(`/${role}`) }
  return (
    <div className="signin">
      <header className="site-head">
        <a href="#/" aria-label="Wasla, retour à l’accueil"><Logo size={36} /></a>
        <span className="fiction">{FICTION}</span>
      </header>
      <main>
        <h1 tabIndex={-1}>Par quelle porte entrez-vous ?</h1>
        <p>Identités fictives, sans mot de passe.</p>
        <div className="doors">
          {DOORS.map(({ role, title, text }) => (
            <section key={role} className={`door door-${role}`} aria-labelledby={`door-${role}`}>
              <h2 id={`door-${role}`}>{title}</h2>
              <p className="door-who"><b>{PEOPLE[role].name}</b>{PEOPLE[role].place}</p>
              <p>{text}</p>
              <Button kind={role === 'medecin' ? 'primary' : 'white'} onClick={() => enter(role)} aria-label={`Entrer en mode démo, ${title}`}>Entrer en mode démo</Button>
            </section>
          ))}
        </div>
      </main>
    </div>
  )
}
