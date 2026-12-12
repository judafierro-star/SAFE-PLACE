import { useEffect, useRef, useState } from 'react'
import { today } from '../../logic/dates'
import { toast } from '../kit'
import { F1Car } from './art'

const ENGINE = 'sp:engine', CELEBRATED = 'sp:celebrated'
const get = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const put = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* sin almacenamiento */ } }
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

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

/** Overlay "¡Meta alcanzada!": carro subiendo la montaña + confeti. Se cierra al tocar o a los 4.5 s. */
function Summit({ onClose }: { onClose: () => void }) {
  useEffect(() => { const t = window.setTimeout(onClose, 4500); return () => clearTimeout(t) }, [onClose])
  const colors = ['#E10600', '#F6C026', '#fff', '#22C55E', '#A855F7']
  return (
    <button className="al-summit" onClick={onClose} aria-label="¡Meta alcanzada! Toca para cerrar" role="status">
      <svg viewBox="0 0 300 200" className="al-mount" aria-hidden>
        <path d="M0 200 L110 50 L150 100 L200 30 L300 200Z" fill="#2B2B33" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
        <path d="M188 52 L200 30 L214 54 L205 50 L198 56Z" fill="#fff" />
        <path d="M-10 190 Q80 150 140 112 T208 40" fill="none" stroke="#777" strokeWidth="9" strokeLinecap="round" strokeDasharray="1 0" />
        <path d="M-10 190 Q80 150 140 112 T208 40" fill="none" stroke="#fff" strokeWidth="1.5" strokeDasharray="6 7" />
        <path d="M208 40 V12 L232 20 L208 28" fill="#E10600" stroke="#fff" strokeWidth="1.5" />
      </svg>
      <span className="al-car"><F1Car size={64} /></span>
      <span className="al-confetti" aria-hidden>
        {Array.from({ length: 28 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, background: colors[i % 5], animationDelay: `${(i % 7) * 0.18}s`, ['--dx' as string]: `${((i * 53) % 80) - 40}px` }} />
        ))}
      </span>
      <b className="al-meta">¡Meta alcanzada!</b>
      <span className="al-meta-s">Todos los hábitos de hoy. Bandera a cuadros.</span>
    </button>
  )
}

/** Semáforo de 5 luces: parrilla de salida. Celebra solo la transición a día completo. */
export function Parrilla({ done, total }: { done: number; total: number }) {
  const full = total > 0 && done === total
  const lit = full ? 5 : total ? Math.min(4, Math.floor((5 * done) / total)) : 0
  const prev = useRef(full)
  const [show, setShow] = useState(false)
  const [engine, setEngine] = useState(() => get(ENGINE) === '1')
  const close = () => setShow(false)

  useEffect(() => {
    if (full && !prev.current && get(CELEBRATED) !== today()) {
      put(CELEBRATED, today())
      if (get(ENGINE) === '1') revSound()
      if (reduced()) toast('¡Meta alcanzada! Todo cumplido hoy')
      else setShow(true)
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
      {show && <Summit onClose={close} />}
    </div>
  )
}
