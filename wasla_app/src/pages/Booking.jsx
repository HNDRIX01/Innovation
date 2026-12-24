import { useState } from 'react'
import { SLOTS } from '../fixtures.js'
import { time, weekDate } from '../format.js'
import { dispatch, useStore } from '../store.js'
import { Button, Choice, Dialog } from '../ui/bits.jsx'

const slotLabel = (id) => {
  const { at } = SLOTS.find((s) => s.id === id)
  return `${weekDate(at)}, ${time(at)}`
}

export function Booking({ onClose }) {
  const { booking } = useStore()
  const [editing, setEditing] = useState(!booking.confirmed)
  const [form, setForm] = useState(booking)
  const [errors, setErrors] = useState({})
  const set = (key) => (value) => setForm({ ...form, [key]: value })

  function submit(e) {
    e.preventDefault()
    const found = {}
    if (!form.clinic.trim()) found.clinic = 'Indiquez le nom de l’établissement.'
    if (!/^[^\s@]+@[^\s@]+\.example$/i.test(form.email.trim())) found.email = 'Utilisez une adresse fictive qui se termine par .example.'
    setErrors(found)
    if (Object.keys(found).length) return
    dispatch({ type: 'BOOK', booking: { ...form, clinic: form.clinic.trim(), email: form.email.trim() } })
    setEditing(false)
  }

  if (!editing) {
    return (
      <Dialog title="Demande simulée" onClose={onClose}>
        <p className="booked"><b>{slotLabel(booking.slot)}</b>15 minutes, avec le cas de Fatma</p>
        <p>{booking.clinic}<br />{booking.email}</p>
        <p className="quiet">Demande simulée · Aucun e-mail envoyé</p>
        <div className="actions">
          <Button kind="primary" onClick={onClose}>Fermer</Button>
          <Button onClick={() => setEditing(true)}>Modifier la demande</Button>
        </div>
      </Dialog>
    )
  }
  return (
    <Dialog title="Demander une démo de 15 min" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <label className="field">Établissement
          <input value={form.clinic} onChange={(e) => set('clinic')(e.target.value)} aria-invalid={Boolean(errors.clinic)} aria-describedby="e-clinic" />
          <span className="error" id="e-clinic" role="alert">{errors.clinic}</span>
        </label>
        <label className="field">Adresse professionnelle fictive
          <input type="email" value={form.email} onChange={(e) => set('email')(e.target.value)} aria-invalid={Boolean(errors.email)} aria-describedby="e-email" />
          <span className="error" id="e-email" role="alert">{errors.email}</span>
        </label>
        <Choice legend="Créneau" name="slot" value={form.slot} onChange={set('slot')}
          options={SLOTS.map((s) => ({ id: s.id, label: slotLabel(s.id) }))} />
        <div className="actions">
          <Button kind="primary" type="submit">Confirmer le créneau</Button>
          <Button onClick={onClose}>Annuler</Button>
        </div>
      </form>
    </Dialog>
  )
}
