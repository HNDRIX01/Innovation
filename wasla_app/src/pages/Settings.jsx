import { useState } from 'react'
import { DOCTOR, PATIENT, PURPOSES } from '../fixtures.js'
import { HOSPITAL } from '../hospital.js'
import { dispatch, useStore } from '../store.js'
import { Button, Choice } from '../ui/bits.jsx'
import { PageHead, ResetDialog } from '../ui/Shell.jsx'

const IDENTITY = {
  medecin: [['Nom', DOCTOR.name], ['Rôle', DOCTOR.title], ['Établissement', `${DOCTOR.unit}, ${DOCTOR.institution}`], ['Contact', DOCTOR.contact]],
  patiente: [['Nom', PATIENT.name], ['Rôle', 'Patiente'], ['Ville', PATIENT.city], ['CIN', PATIENT.cin.replace('CIN ', '')], ['Contact', PATIENT.contact]],
  hopital: [['Nom', HOSPITAL.person], ['Rôle', HOSPITAL.office], ['Établissement', HOSPITAL.name], ['Droits', 'Accès et vérifications, sans contenu médical']],
}

function Toggle({ checked, onChange, locked, children, hint }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} disabled={locked} onChange={(e) => onChange?.(e.target.checked)} />
      <span>{children}{hint && <small>{hint}</small>}</span>
    </label>
  )
}

export function Settings() {
  const { currentViewer: role, settings } = useStore()
  const saved = settings[role]
  const [draft, setDraft] = useState(saved)
  const [resetting, setResetting] = useState(false)
  const set = (key) => (value) => setDraft({ ...draft, [key]: value })
  const dirty = Object.keys(saved).some((key) => saved[key] !== draft[key])

  return (
    <div className="page">
      <PageHead title="Paramètres" />
      <div className="settings">
        <section aria-labelledby="identity">
          <h2 id="identity">Identité</h2>
          <dl className="facts">{IDENTITY[role].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <p className="quiet">Identité fictive, non modifiable.</p>
        </section>
        <form aria-labelledby="preferences" onSubmit={(e) => { e.preventDefault(); dispatch({ type: 'SAVE_SETTINGS', role, values: draft }) }}>
          <h2 id="preferences">Préférences</h2>
          <Toggle checked={draft.largeText} onChange={set('largeText')}>Agrandir le texte</Toggle>
          <Toggle checked={draft.compactLists} onChange={set('compactLists')} hint="Plus de lignes visibles à l’écran">Listes compactes</Toggle>
          {role === 'medecin' && <Choice legend="Motif proposé par défaut" name="defaultPurpose" options={PURPOSES} value={draft.defaultPurpose} onChange={set('defaultPurpose')} />}
          {role === 'patiente' && (
            <>
              <h3>Messages</h3>
              <Toggle checked locked hint="Toujours activé : c’est votre garantie">Quelqu’un demande ou ouvre mon dossier</Toggle>
              <Toggle checked={draft.noteMessages} onChange={set('noteMessages')}>Un médecin ajoute une note</Toggle>
              <Toggle checked={draft.endMessages} onChange={set('endMessages')}>Mon dossier est refermé</Toggle>
            </>
          )}
          <div className="actions">
            <Button kind="primary" type="submit" disabled={!dirty}>Enregistrer</Button>
            <Button disabled={!dirty} onClick={() => setDraft(saved)}>Annuler</Button>
          </div>
        </form>
        <section aria-labelledby="demo">
          <h2 id="demo">Démonstration</h2>
          <p>Remet le scénario, l’horloge et les préférences à leur état de départ.</p>
          <Button onClick={() => setResetting(true)}>Réinitialiser la démonstration</Button>
        </section>
      </div>
      {resetting && <ResetDialog onClose={() => setResetting(false)} />}
    </div>
  )
}
