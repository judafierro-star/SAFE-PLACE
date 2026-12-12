import { useEffect, useRef, useState, type ReactNode } from 'react'
import { weekday } from '../../logic/dates'
import { BDEC, Cow, Dec, MoonStars, PETS, PetSvg, Sunflower } from './art'

/** Saludo según la hora (y el día: Sai despierta a las 6:30 entre semana ma–ju, 9:30 el resto). */
export function saludoDe(d: Date, dateKey: string) {
  const m = d.getHours() * 60 + d.getMinutes()
  const wd = weekday(dateKey)
  const wake = wd >= 1 && wd <= 3 ? 6 * 60 + 30 : 9 * 60 + 30
  if (m >= 22 * 60 || m < 4 * 60) return { t: 'A descansar', e: '😴', s: 'Mañana será otro día bonito. Dios te cuida mientras duermes.' }
  if (m >= 19 * 60) return { t: 'Buenas noches', e: '🌙', s: 'Cierra el día con calma y gratitud.' }
  if (m >= 14 * 60) return { t: 'Buenas tardes', e: '🌤️', s: 'Un traguito de agua y a seguir, tú puedes.' }
  if (m >= 12 * 60) return { t: 'Buen provecho', e: '🍽️', s: 'Come rico y descansa un ratico.' }
  if (m < wake) return { t: 'Buenos días', e: '🌅', s: 'Todavía es temprano: despierta con calma.' }
  return { t: 'Buenos días', e: '🌻', s: 'Que hoy sea un día lindo, Sai.' }
}
export const isNight = (d: Date) => d.getHours() >= 19 || d.getHours() < 4

export function Sky({ done, total, now }: { done: number; total: number; now: Date }) {
  const night = isNight(now)
  const lit = total ? Math.round((12 * done) / total) : 0
  return (
    <div className="al-sky" role="img" aria-label={night ? 'Luna con estrellas' : `Girasol: ${lit} de 12 pétalos encendidos`}>
      {night ? <MoonStars /> : <Sunflower lit={lit} />}
    </div>
  )
}

/** Fila de mascotas tocables: saltan y dicen su sonido. */
export function PetRow() {
  const [on, setOn] = useState<string | null>(null)
  const t = useRef(0)
  useEffect(() => () => clearTimeout(t.current), [])
  const tap = (id: string) => { setOn(null); requestAnimationFrame(() => setOn(id)); clearTimeout(t.current); t.current = window.setTimeout(() => setOn(null), 2200) }
  return (
    <div className="al-pets" role="group" aria-label="Mascotas">
      {PETS.map(p => (
        <button key={p.id} className={'al-pet' + (on === p.id ? ' hop' : '')} onClick={() => tap(p.id)} aria-label={`${p.name}: tócala para saludar`}>
          {on === p.id && <span className="al-bubble" role="status">{p.says}</span>}
          <PetSvg kind={p.kind} /><span>{p.name}</span>
        </button>
      ))}
    </div>
  )
}

/** Sección vacía: vaquita tierna. */
export function EmptyCow({ children }: { children: ReactNode }) {
  return <div className="al-empty"><Cow /><p className="hand">{children}</p></div>
}

/** Tablero de corcho con decoraciones en los bordes (sin capturar toques). */
export function Board({ children }: { children: ReactNode }) {
  return (
    <div className="al-board">
      <div className="cork al-cork">{children}</div>
      <div className="al-decs" aria-hidden>
        {BDEC.map((d, i) => <span key={i} className="al-dec" style={{ ...d.style, rotate: `${d.rot}deg` }}><Dec kind={d.k} /></span>)}
      </div>
    </div>
  )
}

/** Nota clavada con chinche, cinta washi opcional y rotación leve alternada. */
export function Note({ i = 0, washi, paper, children, className = '' }: { i?: number; washi?: boolean; paper?: boolean; children: ReactNode; className?: string }) {
  return (
    <section className={`pin-note al-note ${paper ? 'al-paper' : ''} ${className}`} style={{ rotate: `${i % 2 ? 0.8 : -0.8}deg` }}>
      {washi && <span className="al-washi" aria-hidden style={{ rotate: `${i % 2 ? 4 : -5}deg` }} />}
      {children}
    </section>
  )
}
