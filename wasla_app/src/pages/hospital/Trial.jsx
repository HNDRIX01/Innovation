import { DAY } from '../../fixtures.js'
import { download } from '../../csv.js'
import { longDate } from '../../format.js'
import { dayIndex, HOSPITAL, PATIENTS, SERVICES, STAFF, TRIAL } from '../../hospital.js'
import { dispatch } from '../../store.js'
import { Button } from '../../ui/bits.jsx'
import { PageHead } from '../../ui/Shell.jsx'
import { lastDays } from './Doctors.jsx'
import { Columns, plural, ServiceLink, split, useHospital } from './parts.jsx'

export function Trial() {
  const { now, log, reviews } = useHospital()
  const day = dayIndex(now) - dayIndex(TRIAL.start) + 1
  const end = TRIAL.start + (TRIAL.days - 1) * DAY
  const rows = SERVICES.map((s) => {
    const events = log.filter((e) => e.serviceId === s.id)
    return {
      ...s, ...split(events), active: new Set(events.map((e) => e.doctorId)).size, team: STAFF.filter((d) => d.service === s.id).length,
      patients: PATIENTS.filter((p) => p.service === s.id && events.some((e) => e.patientId === p.id)).length,
    }
  })
  const save = () => {
    download('wasla-bilan-essai.csv', [
      ['Service', 'Démarrage', 'Médecins actifs', 'Médecins habilités', 'Patients', 'Dossiers ouverts avec le code', 'Dossiers ouverts sans code'],
      ...rows.map((r) => [r.name, longDate(r.since), r.active, r.team, r.patients, r.code, r.emergency]),
    ])
    dispatch({ type: 'NOTICE', text: 'Bilan enregistré : wasla-bilan-essai.csv.', tone: 'done' })
  }
  const checked = reviews.filter((r) => r.status === 'closed').length
  return (
    <div className="page">
      <PageHead title="Essai Wasla">Le {HOSPITAL.name} essaie Wasla gratuitement pendant {TRIAL.days} jours, service par service.</PageHead>
      <section className="trial" aria-labelledby="trial">
        <h2 id="trial">Jour {day} sur {TRIAL.days}</h2>
        <div className="trial-days" aria-hidden="true">{Array.from({ length: TRIAL.days }, (_, i) => <i key={i} data-past={i < day || undefined} data-today={i === day - 1 || undefined} />)}</div>
        <p><span>{longDate(TRIAL.start)}</span><span>Fin de l’essai : {longDate(end)}</span></p>
      </section>
      <div className="lead">
        <section aria-labelledby="usage">
          <div className="section-head"><h2 id="usage">Dossiers ouverts depuis le premier jour</h2></div>
          <Columns data={lastDays(log, now, day)} title="Dossiers ouverts chaque jour depuis le début de l’essai" height={190} every={3} />
        </section>
        <section aria-labelledby="terms">
          <div className="section-head"><h2 id="terms">Après l’essai</h2></div>
          <dl className="facts">
            <div><dt>Hôpital public</dt><dd>Contrat annuel, sur devis</dd></div>
            <div><dt>Clinique privée</dt><dd>1 500 TND par mois, plus l’installation</dd></div>
            <div><dt>Renouvellement</dt><dd>Bilan envoyé par e-mail avant l’échéance</dd></div>
            <div><dt>Vérifications</dt><dd>{plural(checked, 'accès vérifié', 'accès vérifiés')} sur {reviews.length} ouverts sans code</dd></div>
          </dl>
          <div className="actions"><Button kind="primary" onClick={save}>Télécharger le bilan (CSV)</Button></div>
        </section>
      </div>
      <section aria-labelledby="rollout">
        <div className="section-head"><h2 id="rollout">Le déploiement, service par service</h2></div>
        <table className="log roomy">
          <caption className="sr">Usage par service depuis le début de l’essai</caption>
          <thead><tr><th scope="col">Service</th><th scope="col">Démarrage</th><th scope="col" className="col-num">Médecins actifs</th><th scope="col" className="col-num col-wide">Patients</th><th scope="col" className="col-num">Avec le code</th><th scope="col" className="col-num">Sans code</th></tr></thead>
          <tbody>
            {rows.map((r) => <tr key={r.id}><th scope="row"><ServiceLink id={r.id} /></th><td>{longDate(r.since)}</td><td className="col-num">{r.active} sur {r.team}</td><td className="col-num col-wide">{r.patients}</td><td className="col-num">{r.code}</td><td className="col-num">{r.emergency}</td></tr>)}
          </tbody>
        </table>
      </section>
    </div>
  )
}
