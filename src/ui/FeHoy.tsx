import { useState } from 'react'
import { add, remove, useList } from '../data/store'
import type { Person } from '../data/types'
import { useProfiles } from '../auth/session'
import { today } from '../logic/dates'
import { hasPrayed, other, phraseOfDay, prayedForMe, verseOfDay, type Prayed } from '../logic/fe'
import { toast } from './kit'
import '../styles/fe.css'

export interface Verse { id: string; by: Person; vis: 'privado' | 'compartido' | 'juntos'; ts: number; updated: number; ref: string; text: string }

/** Tarjeta del versículo del día + Guardar + "Oré por ti" + aviso del otro. */
export function FeHoy({ who }: { who: Person }) {
  const date = today(), v = verseOfDay(date), names = useProfiles(), el = other(who)
  const saved = useList<Verse>('verses'), prayed = useList<Prayed>('prayedfor')
  const [share, setShare] = useState(false)
  const mine = saved.find(s => s.by === who && s.ref === v.ref)
  const done = hasPrayed(prayed, who, el, date)
  const by = prayedForMe(prayed, who, date)
  const save = () => {
    if (mine) { remove('verses', mine.id); toast('Versículo quitado de Guardados'); return }
    add<Verse>('verses', { ref: v.ref, text: v.text }, who, share ? 'compartido' : 'privado')
    toast('Versículo guardado 📖')
  }
  const pray = () => {
    if (done) return
    add<Prayed>('prayedfor', { date, to: el }, who, 'compartido')
    toast(`Le avisamos a ${names[el].name} 🙏`)
  }
  return (
    <section className="card fe-card">
      <span className="kpi-l">Versículo del día</span>
      <p className="fe-verse">“{v.text}”</p>
      <span className="fe-ref">{v.ref}</span>
      <div className="fe-actions">
        <button className="chip" onClick={save}>{mine ? '✓ Guardado' : 'Guardar versículo'}</button>
        {!mine && <label className="fe-share"><input type="checkbox" checked={share} onChange={e => setShare(e.target.checked)} />Compartir</label>}
        <button className="chip fe-pray" onClick={pray} disabled={done}>{done ? `Oraste por ${names[el].name} hoy 🙏` : 'Oré por ti 🙏'}</button>
      </div>
      {by && <div className="fe-notice">{names[by].name} oró por ti hoy 🙏</div>}
    </section>
  )
}

/** Frase bonita del día (Saimar). */
export function FraseDia() {
  return <section className="card fe-frase">✨ {phraseOfDay(today())}</section>
}
