import { useState } from 'react'
import { add, remove, setDoc, useDoc, useList } from '../data/store'
import type { Person } from '../data/types'
import { today, fmt } from '../logic/dates'
import { pickNote, type LoveNote } from '../logic/fe'
import { toast } from './kit'
import '../styles/fe.css'

/** Mensajes de Juanda para Saimar: Juanda escribe/programa, Saimar ve el post-it del día. */
export function Mensajitos({ who }: { who: Person | 'm' }) {
  const notes = useList<LoveNote>('lovenotes').filter(n => n.by === 'j')
  const read = useDoc<string[]>('lnread', [])
  const [text, setText] = useState(''), [showOn, setShowOn] = useState('')
  if (who === 's') {
    const n = pickNote(notes, today(), read)
    if (!n) return null
    return (
      <section className="fe-postit" aria-label="Mensaje de Juanda">
        <small>💌 Mensaje de Juanda</small>
        <p>{n.text}</p>
        {n.showOn !== today() && <button className="chip" onClick={() => setDoc('lnread', [...read, n.id])}>Ya la leí 💛</button>}
      </section>
    )
  }
  if (who !== 'j') return null
  const send = () => {
    if (!text.trim()) return
    add<LoveNote>('lovenotes', showOn ? { text: text.trim(), showOn } : { text: text.trim() }, 'j', 'compartido')
    setText(''); setShowOn(''); toast('Mensajito guardado 💌')
  }
  const list = [...notes].sort((a, b) => b.ts - a.ts)
  return (
    <section className="card fe-card">
      <span className="kpi-l">Mensajes para Saimar</span>
      <textarea className="field" rows={2} placeholder="Escribe una notita…" value={text} onChange={e => setText(e.target.value)} />
      <div className="fe-actions">
        <label className="fe-share">Mostrar el <input type="date" className="field" value={showOn} onChange={e => setShowOn(e.target.value)} /></label>
        <button className="chip" onClick={send}>Enviar 💌</button>
      </div>
      {list.map(n => (
        <div key={n.id} className="row">
          <span className="grow">{n.text}<span className="sub">{n.showOn ? `Se muestra el ${fmt(n.showOn, { day: 'numeric', month: 'short' })}` : 'Sin fecha'}</span></span>
          <button className="chip" onClick={() => remove('lovenotes', n.id)}>Borrar</button>
        </div>
      ))}
    </section>
  )
}
