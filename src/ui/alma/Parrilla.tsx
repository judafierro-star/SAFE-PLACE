import { useEffect, useRef, useState } from 'react'
import { today } from '../../logic/dates'
import { toast } from '../kit'

const ENGINE = 'sp:engine', CELEBRATED = 'sp:celebrated'
const get = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const put = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* sin almacenamiento */ } }

/** Rugido de motor corto (WebAudio): sube de ralentí a vueltas altas. */
export function revSound() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AC(), t = ctx.currentTime
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    o.type = 'sawtooth'; o2.type = 'square'
    o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(420, t + 1.5)
    o2.frequency.setValueAtTime(35, t); o2.frequency.exponentialRampToValueAtTime(210, t + 1.5)
    f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1800, t + 1.5)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 2)
    o.connect(f); o2.connect(f); f.connect(g); g.connect(ctx.destination)
    o.start(t); o2.start(t); o.stop(t + 2.1); o2.stop(t + 2.1)
    o.onended = () => { void ctx.close() }
  } catch { /* sin audio */ }
}


/** Semáforo de 5 luces: parrilla de salida. Celebra solo la transición a día completo. */
export function Parrilla({ done, total }: { done: number; total: number }) {
  const full = total > 0 && done === total
  const lit = full ? 5 : total ? Math.min(4, Math.floor((5 * done) / total)) : 0
  const prev = useRef(full)
  const [engine, setEngine] = useState(() => get(ENGINE) !== '0')

  useEffect(() => {
    if (full && !prev.current && get(CELEBRATED) !== today()) {
      put(CELEBRATED, today())
      if (get(ENGINE) !== '0') revSound()
      toast('🟢 Luz verde: todo cumplido hoy')
    } else if (full && get(CELEBRATED) !== today() && prev.current) put(CELEBRATED, today())
    prev.current = full
  }, [full])

  const toggle = () => { const n = !engine; setEngine(n); put(ENGINE, n ? '1' : '0'); if (n) revSound() }
  const txt = full ? 'Luz verde. Todo cumplido hoy' : total ? `Parrilla de salida: ${done} de ${total}` : 'Parrilla de salida: sin hábitos hoy'
  return (
    <div className="card al-grid" aria-label={txt}>
      <div className="al-lights" role="img" aria-label={txt}>
        {Array.from({ length: 5 }, (_, i) => <span key={i} className={'al-light' + (i < lit ? (full ? ' go' : ' on') : '')} />)}
      </div>
      <div className="al-grid-t"><span className="kpi-l">Salida</span><b>{txt}</b></div>
      <button className="al-engine" role="switch" aria-checked={engine} aria-label="Sonido de motor al cumplir el día" onClick={toggle}>{engine ? '🔊' : '🔈'}<span> Motor</span></button>
    </div>
  )
}
