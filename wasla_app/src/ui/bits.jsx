import { useEffect, useId, useRef, useState } from 'react'
import { KeyRound, Siren } from 'lucide-react'
import { remaining } from '../format.js'
import { useNow } from '../store.js'

export function Button({ kind = 'line', className = '', ...props }) {
  return <button type="button" className={`btn btn-${kind} ${className}`} {...props} />
}

// Presenter shortcuts inside a page never look like product controls.
export function DemoButton({ children, ...props }) {
  return (
    <button type="button" className="demo-button" {...props}>
      <span>Mode démo</span>{children}
    </button>
  )
}

export function Dialog({ title, onClose, children, wide }) {
  const ref = useRef(null)
  const heading = useId()
  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
  }, [])
  return (
    <dialog ref={ref} className={wide ? 'dialog dialog-wide' : 'dialog'} aria-labelledby={heading}
      onCancel={(e) => { e.preventDefault(); onClose() }}>
      <h2 id={heading}>{title}</h2>
      {children}
    </dialog>
  )
}

export function Menu({ label, trigger, className = '', align = 'left', children }) {
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  useEffect(() => {
    if (!open) return
    const outside = (e) => { if (!box.current.contains(e.target)) setOpen(false) }
    const escape = (e) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setOpen(false)
      box.current.querySelector('button').focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape, true)
    }
  }, [open])
  return (
    <div className={`menu ${className}`} ref={box}>
      <button type="button" className="menu-trigger" aria-expanded={open} aria-label={label} onClick={() => setOpen(!open)}>
        {trigger}
      </button>
      {open && <div className={`menu-panel menu-${align}`}>{children(() => setOpen(false))}</div>}
    </div>
  )
}

export function Countdown({ until }) {
  return <span className="num">{remaining(until - useNow())}</span>
}

export function Sector({ value }) {
  return <span className={`sector sector-${value === 'Public' ? 'public' : 'private'}`}>{value}</span>
}

export function AccessKind({ kind, patient }) {
  return kind === 'emergency'
    ? <span className="kind kind-emergency"><Siren size={16} aria-hidden="true" />Accès d’urgence, sans code</span>
    : <span className="kind kind-code"><KeyRound size={16} aria-hidden="true" />{patient ? 'Avec votre code' : 'Avec le code de la patiente'}</span>
}

export function Choice({ legend, name, options, value, onChange }) {
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div>
        {options.map((option) => {
          const { id, label } = typeof option === 'string' ? { id: option, label: option } : option
          return (
            <label key={id}>
              <input type="radio" name={name} value={id} checked={value === id} onChange={() => onChange(id)} />
              <span>{label}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export const Empty = ({ children }) => <p className="empty">{children}</p>
