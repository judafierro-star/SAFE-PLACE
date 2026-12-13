import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Sunflower } from './alma/art'
import '../styles/legal.css'

const TARGET = new Date(2026, 11, 31, 0, 0, 0).getTime()
const DAY = '2026-12-31'
const KEY = 'sp:legal-seen'
const COLORS = ['#7B5CD6', '#F25C8B', '#F6C026', '#fff', '#5AD1C4', '#FFE58A']

/** Bandera para volver a abrir el banner desde la tarjeta. */
let forced = false
const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export function openLegalBanner() { forced = true; emit() }

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const seen = () => { try { return localStorage.getItem(KEY) === DAY } catch { return false } }

export function LegalCountdown() {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  const d = new Date(now)
  if (d.getFullYear() >= 2027) return null
  const isDay = today() === DAY
  const s = Math.max(0, Math.floor((TARGET - now) / 1000))
  const parts = [[Math.floor(s / 86400), 'días'], [Math.floor(s / 3600) % 24, 'horas'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 'seg']] as const
  return (
    <button className="card lg-card" onClick={isDay ? openLegalBanner : undefined} aria-label="Cuenta regresiva al 31 de diciembre">
      <span className="lg-sun" aria-hidden><Sunflower lit={12} size={64} /></span>
      <span className="lg-kicker">18 años</span>
      <b className="lg-title">Cuenta regresiva · 31 de diciembre</b>
      {isDay ? <span className="lg-open">¡Hoy es el día! Toca para celebrar</span> : (
        <div className="lg-grid">{parts.map(([n, l]) => <span key={l}><b>{String(n).padStart(2, '0')}</b><small>{l}</small></span>)}</div>
      )}
      <span className="lg-play">{isDay ? '¡Ya eres legal!' : 'Falta poquito para que seas legal 🌻'}</span>
    </button>
  )
}

export function Confetti({ n = 40 }: { n?: number }) {
  return (
    <div className="lg-conf" aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} style={{ '--x': `${(i * 37) % 100}%`, '--c': COLORS[i % COLORS.length], '--r': `${(i * 53) % 360}deg`, '--t': `${4 + (i % 5)}s`, '--d': `${-((i * 0.7) % 6)}s`, '--y': (i * 29) % 100 } as React.CSSProperties} />
      ))}
    </div>
  )
}

export function LegalBanner({ forceDate }: { forceDate?: string }) {
  const [, setN] = useState(0)
  const isForced = useSyncExternalStore(sub, () => forced)
  const btn = useRef<HTMLButtonElement>(null)
  const isDay = (forceDate ?? today()) === DAY
  const open = isForced || (isDay && !seen())
  useEffect(() => { if (open) btn.current?.focus() }, [open])
  if (!open) return null
  const close = () => { try { localStorage.setItem(KEY, DAY) } catch { /* sin almacenamiento */ } forced = false; emit(); setN(x => x + 1) }
  return (
    <div className="lg-ban" role="dialog" aria-modal="true" aria-labelledby="lg-h">
      <Confetti />
      <span className="lg-st" style={{ top: '14%', '--c': '#fff', '--a': '5deg' } as React.CSSProperties} aria-hidden />
      <span className="lg-st" style={{ bottom: '18%', '--c': '#7B5CD6' } as React.CSSProperties} aria-hidden />
      <span className="lg-sf a" aria-hidden><Sunflower lit={12} size={150} /></span>
      <span className="lg-sf b" aria-hidden><Sunflower lit={12} size={130} /></span>
      <span className="lg-sf c" aria-hidden><Sunflower lit={12} size={130} /></span>
      <span className="lg-sf d" aria-hidden><Sunflower lit={12} size={150} /></span>
      <span className="lg-bl" style={{ left: '4%', top: '24%', '--c': '#F25C8B', '--t': '5s' } as React.CSSProperties} aria-hidden />
      <span className="lg-bl" style={{ right: '5%', top: '30%', '--c': '#7B5CD6', '--t': '6.5s', '--d': '-2s' } as React.CSSProperties} aria-hidden />
      <span className="lg-bl" style={{ left: '5%', bottom: '10%', '--c': '#F6C026', '--t': '7s', '--d': '-1s' } as React.CSSProperties} aria-hidden />
      <span className="lg-bl" style={{ right: '6%', bottom: '9%', '--c': '#5AD1C4', '--t': '5.5s', '--d': '-3s' } as React.CSSProperties} aria-hidden />
      <div className="lg-in">
        <h1 id="lg-h" style={{ margin: 0, display: 'contents' }}>
          <span className="lg-ya">¡YA ERES</span>
          <span className="lg-legal">LEGAL!</span>
        </h1>
        <div className="lg-18" aria-label="18 años">18</div>
        <div className="lg-sub">Feliz cumpleaños, mi amor 🌻</div>
        <div className="lg-msg">Hoy el mundo te queda chiquito. Con todo mi cariño, Juanda 💜</div>
        <button ref={btn} className="lg-btn" onClick={close}>Gracias 💜</button>
      </div>
    </div>
  )
}
