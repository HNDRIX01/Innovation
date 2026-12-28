import { useState } from 'react'
import { activate, check, deactivate, useDelivery } from '../delivery.js'
import { dispatch } from '../store.js'
import { Button, Choice, Dialog } from './bits.jsx'

const NAMES = { sms: 'SMS', mail: 'E-mail' }

// Presenter control: also send the code to a real phone or address.
export function DeliveryDialog({ onClose }) {
  const delivery = useDelivery()
  const { channels, left, limit, active } = delivery
  const [channel, setChannel] = useState(delivery.channel ?? channels[0])
  const [to, setTo] = useState('')
  const [error, setError] = useState('')
  const [test, setTest] = useState(null)

  if (channels.length === 0) {
    return (
      <Dialog title="Envoyer un vrai code" onClose={onClose}>
        <p>Les codes sont simulés : ils arrivent dans la boîte de Fatma, dans l’application.</p>
        <p>Pour en envoyer un à un vrai téléphone ou à une vraie adresse, remplissez le fichier <b>.env</b>, puis relancez <b>npm start</b>. Les étapes sont dans README.md.</p>
        <div className="actions"><Button kind="primary" onClick={onClose}>Fermer</Button></div>
      </Dialog>
    )
  }
  if (active) {
    return (
      <Dialog title="Envoi réel activé" onClose={onClose}>
        <p>Le prochain code partira par {NAMES[delivery.channel]} à <b>{delivery.masked}</b>. Il reste {left} {left > 1 ? 'envois' : 'envoi'} sur {limit}.</p>
        <div className="actions">
          <Button kind="primary" onClick={onClose}>Fermer</Button>
          <Button onClick={() => { deactivate(); setTo('') }}>Revenir aux codes simulés</Button>
        </div>
      </Dialog>
    )
  }
  const sms = channel === 'sms'
  function submit(e) {
    e.preventDefault()
    if (!activate(channel, to)) return setError(sms ? 'Saisissez un numéro tunisien de huit chiffres, ou un numéro international qui commence par +.' : 'Saisissez une adresse e-mail complète.')
    dispatch({ type: 'NOTICE', text: `Envoi réel activé par ${NAMES[channel]}.`, tone: 'done' })
    onClose()
  }
  async function verify() {
    setTest({ text: 'Vérification…' })
    setTest(await check(channel))
  }
  return (
    <Dialog title="Envoyer un vrai code" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p>Le code arrive aussi chez la personne qui joue Fatma. Demandez-lui son accord. Il reste {left} {left > 1 ? 'envois' : 'envoi'} sur {limit}.</p>
        {channels.length > 1 && <Choice legend="Moyen d’envoi" name="channel" value={channel} onChange={(id) => { setChannel(id); setTo(''); setError(''); setTest(null) }} options={channels.map((id) => ({ id, label: NAMES[id] }))} />}
        <label className="field">{sms ? 'Téléphone de cette personne' : 'Adresse de cette personne'}
          <input key={channel} type={sms ? 'tel' : 'email'} value={to} placeholder={sms ? '20 123 456' : 'nom@exemple.tn'} autoComplete="off" aria-invalid={Boolean(error)} aria-describedby="e-to h-to"
            onChange={(e) => { setTo(e.target.value); setError('') }} />
          <span className="error" id="e-to" role="alert">{error}</span>
        </label>
        <p className="quiet" id="h-to">Gardé en mémoire seulement, effacé au rechargement ou à la réinitialisation.</p>
        <div className="actions">
          <Button kind="primary" type="submit">Activer l’envoi réel</Button>
          <Button onClick={verify}>{sms ? 'Tester la liaison avec le téléphone' : 'Tester la messagerie'}</Button>
          <Button kind="quiet" onClick={onClose}>Annuler</Button>
        </div>
        <p className={test?.ok === false ? 'delivery-test error' : 'delivery-test'} role="status">{test?.text}</p>
      </form>
    </Dialog>
  )
}
