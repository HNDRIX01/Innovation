import { EXAMS } from '../fixtures.js'
import { capital, weekDate } from '../format.js'
import { navigate, useNow, useStore } from '../store.js'
import { PageHead } from '../ui/Shell.jsx'
import { CurrentAccess } from './Journal.jsx'
import { Ledger } from './Ledger.jsx'
import { Allergy, Brief, Documents } from './RecordParts.jsx'

export function PatientHome() {
  const { auditEvents } = useStore()
  const now = useNow()
  return (
    <>
      <PageHead title="Bonjour, Fatma">{capital(weekDate(now))}</PageHead>
      <CurrentAccess />
      <div className="columns">
        <div>
          <Documents exams={EXAMS} title="Mes documents" onOpen={(ref) => navigate(`/patiente/dossier/${ref}`)} />
          <section aria-labelledby="recent">
            <div className="section-head"><h2 id="recent">Qui a consulté mon dossier ?</h2>{auditEvents.length > 0 && <a className="link" href="#/patiente/acces">Tout le journal</a>}</div>
            <Ledger events={auditEvents.slice(0, 2)} empty="Personne n’a ouvert votre dossier." />
          </section>
        </div>
        <section className="summary" aria-labelledby="health">
          <div className="section-head"><h2 id="health">Ma santé en bref</h2></div>
          <Allergy />
          <Brief />
        </section>
      </div>
    </>
  )
}
