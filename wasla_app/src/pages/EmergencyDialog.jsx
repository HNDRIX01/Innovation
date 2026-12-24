import { useState } from 'react'
import { EMERGENCY_REASONS, EXAMPLES } from '../fixtures.js'
import { dispatch, navigate } from '../store.js'
import { Button, Dialog } from '../ui/bits.jsx'

export function EmergencyDialog({ onClose }) {
  const [reason, setReason] = useState('')
  const [justification, setJustification] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [errors, setErrors] = useState({})

  function submit(e) {
    e.preventDefault()
    const found = {}
    if (!reason) found.reason = 'Choisissez un motif.'
    if (!justification.trim()) found.justification = 'Décrivez la situation en une phrase.'
    if (!agreed) found.agreed = 'Cochez cette case pour continuer.'
    setErrors(found)
    if (Object.keys(found).length) return
    onClose()
    dispatch({ type: 'CONFIRM_EMERGENCY', reason, justification })
    navigate('/medecin/dossier')
  }
  const example = () => { setReason(EMERGENCY_REASONS[0]); setJustification(EXAMPLES.justification); setErrors({}) }

  return (
    <Dialog title="Accès d’urgence" onClose={onClose} wide>
      <p className="warning">Vous allez accéder au dossier sans code patient. Cet accès sera enregistré et fera l’objet d’une vérification ultérieure par l’établissement. Vous n’avez pas à attendre cette vérification pour consulter le dossier.</p>
      <form onSubmit={submit} noValidate>
        <label className="field">Motif
          <select value={reason} aria-invalid={Boolean(errors.reason)} aria-describedby="e-reason" onChange={(e) => setReason(e.target.value)}>
            <option value="" disabled>Choisir un motif</option>
            {EMERGENCY_REASONS.map((r) => <option key={r}>{r}</option>)}
          </select>
          <span className="error" id="e-reason" role="alert">{errors.reason}</span>
        </label>
        <label className="field">Justification
          <textarea rows={2} maxLength={300} value={justification} aria-invalid={Boolean(errors.justification)} aria-describedby="e-just" onChange={(e) => setJustification(e.target.value)} />
          <span className="error" id="e-just" role="alert">{errors.justification}</span>
        </label>
        <button type="button" className="link" onClick={example}>Utiliser un exemple</button>
        <label className="check">
          <input type="checkbox" checked={agreed} aria-describedby="e-agree" onChange={(e) => setAgreed(e.target.checked)} />
          <span>Je confirme que la patiente ne peut pas communiquer de code.</span>
        </label>
        <span className="error" id="e-agree" role="alert">{errors.agreed}</span>
        <div className="actions">
          <Button kind="amber" type="submit">Confirmer l’accès d’urgence</Button>
          <Button onClick={onClose}>Annuler</Button>
        </div>
      </form>
    </Dialog>
  )
}
