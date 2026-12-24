import { useEffect, useRef, useState } from 'react'
import { ArrowUp, TriangleAlert, X } from 'lucide-react'
import { PATIENT } from '../fixtures.js'
import { date, longDate, relativeDay, time } from '../format.js'
import { useNow } from '../store.js'
import { EchoSketch, Landmark } from '../ui/Art.jsx'
import { Button, Empty, Sector } from '../ui/bits.jsx'

export const Allergy = () => (
  <p className="allergy"><TriangleAlert size={20} aria-hidden="true" />{PATIENT.allergy}</p>
)

export function Brief({ heading: Heading = 'h3' }) {
  return (
    <div className="brief">
      <div>
        <Heading>Traitements en cours</Heading>
        <ul>{PATIENT.treatments.map((t) => <li key={t.name}><b>{t.name}</b> <span className="num">{t.dose}</span></li>)}</ul>
      </div>
      <div>
        <Heading>Antécédents</Heading>
        <ul>{PATIENT.history.map((h) => <li key={h}><b>{h}</b></li>)}</ul>
      </div>
    </div>
  )
}

const LANDMARK_OF = { Kairouan: 'kairouan', Sousse: 'sousse' }

// The three stops stand on one line, as in the opening drawing.
export function Journey({ exams, today, onOpen }) {
  return (
    <ol className="journey">
      {exams.map((exam) => (
        <li key={exam.ref}>
          <Landmark name={LANDMARK_OF[exam.city]} />
          <div>
            <span className="when">{date(exam.at)}</span>
            {onOpen
              ? <button type="button" className="link" onClick={(e) => onOpen(exam.ref, e.currentTarget)}>{exam.title}</button>
              : <b>{exam.title}</b>}
            <span>{exam.city} <Sector value={exam.sector} /></span>
          </div>
        </li>
      ))}
      <li className="now">
        <Landmark name="tunis" />
        <div>
          <span className="when">{date(today.at)}</span>
          <b>{today.text}</b>
          <span>Tunis, CHU <Sector value="Public" /></span>
        </div>
      </li>
    </ol>
  )
}

const FILTERS = ['Tous', 'Analyses', 'Imagerie', 'Ordonnances']

export function Documents({ exams, onOpen, title = 'Documents' }) {
  const [filter, setFilter] = useState('Tous')
  const count = (f) => exams.filter((e) => f === 'Tous' || e.type === f).length
  const shown = exams.filter((e) => filter === 'Tous' || e.type === filter).toSorted((a, b) => b.at - a.at)
  return (
    <section className="documents" aria-labelledby="documents">
      <div className="section-head">
        <h2 id="documents">{title}</h2>
        <div className="filters" role="group" aria-label="Filtrer les documents">
          {FILTERS.map((f) => (
            <button type="button" key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f} <span className="num">{count(f)}</span></button>
          ))}
        </div>
      </div>
      {shown.length === 0
        ? <Empty>Aucune ordonnance n’a été transmise. <button type="button" className="link" onClick={() => setFilter('Tous')}>Voir tous les documents</button></Empty>
        : (
          <ul className="rows">
            {shown.map((exam) => (
              <li key={exam.ref} className="doc-row">
                <span className="num">{date(exam.at)}</span>
                <span className="doc-name"><b>{exam.title}</b><small>{exam.place} <Sector value={exam.sector} /></small></span>
                <span className="doc-author"><small>{exam.author}</small><small className="num">Réf. {exam.ref}</small></span>
                <Button className="btn-small" aria-label={`Lire : ${exam.title}`} onClick={(e) => onOpen(exam.ref, e.currentTarget)}>Lire</Button>
              </li>
            ))}
          </ul>
        )}
    </section>
  )
}

export function Notes({ notes }) {
  const now = useNow()
  return (
    <ul className="notes">
      {notes.map((note) => (
        <li key={note.id}>
          <p>{note.text}</p>
          <small>{note.author}, {relativeDay(note.at, now)} à {time(note.at)}</small>
        </li>
      ))}
    </ul>
  )
}

export function ExamPanel({ exam, onClose }) {
  const heading = useRef(null)
  useEffect(() => { heading.current.focus({ preventScroll: true }) }, [exam.ref])
  useEffect(() => {
    const escape = (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) onClose() }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  })
  return (
    <aside className="exam-panel" aria-labelledby="exam-title">
      <div className="exam-bar">
        <span>{exam.type}</span>
        <Button className="btn-small" onClick={onClose}><X size={16} aria-hidden="true" />Retour au dossier</Button>
      </div>
      <article>
        <header>
          <p>{exam.place} <Sector value={exam.sector} /></p>
          <h2 id="exam-title" ref={heading} tabIndex={-1}>{exam.title}</h2>
          <dl>
            <div><dt>Patiente</dt><dd>{PATIENT.name}, {PATIENT.age} ans</dd></div>
            <div><dt>Date</dt><dd>{longDate(exam.at)}</dd></div>
            <div><dt>Auteur</dt><dd>{exam.author}</dd></div>
            <div><dt>Référence</dt><dd className="num">{exam.ref}</dd></div>
          </dl>
        </header>
        {exam.type === 'Imagerie' && <EchoSketch />}
        <table>
          <thead><tr><th scope="col">Mesure</th><th scope="col">Résultat</th><th scope="col">Référence</th></tr></thead>
          <tbody>
            {exam.rows.map((row) => (
              <tr key={row.label} className={row.above ? 'above' : undefined}>
                <th scope="row">{row.label}</th>
                <td><b>{row.value}</b> {row.unit}{row.above && <small><ArrowUp size={12} aria-hidden="true" />au-dessus</small>}</td>
                <td>{row.range}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>{exam.note}</p>
        <footer>Document pédagogique, valeurs fictives.</footer>
      </article>
    </aside>
  )
}
