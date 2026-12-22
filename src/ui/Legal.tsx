import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { PetSvg, Sunflower, type PetKind } from './alma/art'
import '../styles/legal.css'

const TARGET = new Date(2026, 11, 31, 0, 0, 0).getTime()
const DAY = '2026-12-31'
const KEY = 'sp:legal-seen'
const COLORS = ['#7B5CD6', '#C9A8FF', '#E8384F', '#fff', '#4C8DF6', '#FFE58A']

/** Bandera para volver a abrir el banner desde la tarjeta. */
let forced = false
const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export function openLegalBanner() { forced = true; emit() }

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const seen = () => { try { return localStorage.getItem(KEY) === DAY } catch { return false } }

export function LegalCountdown({ who = 's' }: { who?: 'j' | 's' }) {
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
      <span className="lg-play">{who === 'j' ? (isDay ? '¡Hoy cumple 18 Sai! 🎉' : 'Falta poquito para el cumple 18 de Sai 🌻') : isDay ? '¡Ya eres legal!' : 'Falta poquito para que seas legal 🌻'}</span>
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


/* ---------- dibujitos de sus gustos (viewBox 60x60, trazo oscuro) ---------- */
const S = '#3A2A40'
const sv = (size: number, kids: ReactNode) => <svg width={size} height={size} viewBox="0 0 60 60" aria-hidden>{kids}</svg>
export const Rose = ({ size = 48 }: { size?: number }) => sv(size, <>
  <path d="M30 34V58" stroke="#2F8F5B" strokeWidth="3" strokeLinecap="round" />
  <path d="M30 48Q40 42 44 46Q38 54 30 50Z" fill="#3FB574" stroke={S} strokeWidth="1.4" strokeLinejoin="round" />
  <circle cx="30" cy="24" r="17" fill="#E8384F" stroke={S} strokeWidth="1.6" />
  <path d="M30 24Q25 18 31 15Q38 16 37 24Q35 31 27 30Q20 27 21 20" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity=".85" />
</>)
export const Monito = ({ size = 56 }: { size?: number }) => sv(size, <>
  <circle cx="8" cy="30" r="8" fill="#8A5A3C" stroke={S} strokeWidth="1.6" /><circle cx="52" cy="30" r="8" fill="#8A5A3C" stroke={S} strokeWidth="1.6" />
  <circle cx="8" cy="30" r="4" fill="#F3C9A6" /><circle cx="52" cy="30" r="4" fill="#F3C9A6" />
  <ellipse cx="30" cy="28" rx="20" ry="19" fill="#8A5A3C" stroke={S} strokeWidth="1.6" />
  <path d="M30 20Q19 14 15 26Q14 38 24 42Q30 44 36 42Q46 38 45 26Q41 14 30 20Z" fill="#F3C9A6" />
  <circle cx="23" cy="28" r="3" fill={S} /><circle cx="37" cy="28" r="3" fill={S} /><circle cx="24" cy="27" r="1" fill="#fff" /><circle cx="38" cy="27" r="1" fill="#fff" />
  <ellipse cx="30" cy="36" rx="7" ry="5" fill="#E8B48C" /><circle cx="27.5" cy="35" r="1" fill={S} /><circle cx="32.5" cy="35" r="1" fill={S} />
  <path d="M26 39Q30 42 34 39" fill="none" stroke={S} strokeWidth="1.4" strokeLinecap="round" />
  <circle cx="17" cy="35" r="2.6" fill="#FF9DB8" opacity=".6" /><circle cx="43" cy="35" r="2.6" fill="#FF9DB8" opacity=".6" />
  <path d="M22 50Q36 58 50 46" fill="none" stroke="#8A5A3C" strokeWidth="4" strokeLinecap="round" />
</>)
export const IceCream = ({ size = 56 }: { size?: number }) => sv(size, <>
  <path d="M17 30L30 58L43 30Z" fill="#E2A857" stroke={S} strokeWidth="1.6" strokeLinejoin="round" />
  <path d="M22 34L36 34M25 42L35 42M20 36L32 52M40 36L28 52" stroke="#B9782E" strokeWidth="1.2" />
  <path d="M13 31Q11 18 22 15Q24 6 33 8Q44 7 44 17Q50 22 46 31Q44 36 40 33Q36 38 31 33Q26 38 22 33Q16 36 13 31Z" fill="#FFF6D8" stroke={S} strokeWidth="1.6" strokeLinejoin="round" />
  <circle cx="30" cy="5" r="3.4" fill="#E8384F" stroke={S} strokeWidth="1.2" />
  <path d="M24 20Q27 16 31 18" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
</>)
export const Limonada = ({ size = 56 }: { size?: number }) => sv(size, <>
  <path d="M38 4L33 30" stroke="#E8384F" strokeWidth="3.4" strokeLinecap="round" />
  <path d="M13 14H47L42 56H18Z" fill="#fff" fillOpacity=".55" stroke={S} strokeWidth="1.6" strokeLinejoin="round" />
  <path d="M15 22H45L41.4 54H18.6Z" fill="#FFF3B0" />
  <circle cx="26" cy="34" r="2.6" fill="#fff" /><circle cx="35" cy="42" r="2" fill="#fff" /><circle cx="30" cy="48" r="1.6" fill="#fff" />
  <circle cx="46" cy="18" r="9" fill="#F6E04B" stroke={S} strokeWidth="1.6" /><path d="M46 9V27M37 18H55M40 12L52 24M52 12L40 24" stroke="#fff" strokeWidth="1.2" />
</>)
export const Pasta = ({ size = 56 }: { size?: number }) => sv(size, <>
  <ellipse cx="30" cy="44" rx="27" ry="12" fill="#fff" stroke={S} strokeWidth="1.6" />
  <ellipse cx="30" cy="42" rx="19" ry="7" fill="#F4E4AE" stroke={S} strokeWidth="1.2" />
  <path d="M14 40Q22 32 30 40T46 40M18 44Q26 36 34 44T46 44M20 36Q28 30 36 36" fill="none" stroke="#E5C25B" strokeWidth="2" strokeLinecap="round" />
  <circle cx="26" cy="33" r="7" fill="#C23A3A" stroke={S} strokeWidth="1.4" /><circle cx="37" cy="35" r="5.4" fill="#C23A3A" stroke={S} strokeWidth="1.4" />
  <path d="M24 22Q21 17 25 13M32 24Q29 19 33 14" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".8" />
</>)
export const Tequenos = ({ size = 56 }: { size?: number }) => sv(size, <>
  {[[10, 30, -12], [18, 22, 6], [24, 38, -4]].map(([x, y, r], i) => <g key={i} transform={`rotate(${r} ${x + 14} ${y})`}>
    <rect x={x} y={y - 6} width="28" height="12" rx="6" fill="#E8A53C" stroke={S} strokeWidth="1.6" />
    <path d={`M${x + 6} ${y - 3}Q${x + 14} ${y - 1} ${x + 22} ${y - 3}`} stroke="#FFD27A" strokeWidth="2" fill="none" strokeLinecap="round" />
  </g>)}
</>)
export const Claqueta = ({ size = 56 }: { size?: number }) => sv(size, <>
  <rect x="6" y="24" width="48" height="30" rx="4" fill="#3A2A40" stroke={S} strokeWidth="1.6" />
  <g transform="rotate(-10 6 24)"><rect x="6" y="12" width="48" height="12" rx="3" fill="#fff" stroke={S} strokeWidth="1.6" />
    <path d="M14 12L8 24M26 12L20 24M38 12L32 24M50 12L44 24" stroke="#7B5CD6" strokeWidth="5" /></g>
  <path d="M30 46Q22 40 24 35Q27 32 30 36Q33 32 36 35Q38 40 30 46Z" fill="#E8384F" />
  <path d="M12 31H20M40 31H48" stroke="#C9A8FF" strokeWidth="2" strokeLinecap="round" />
</>)
export const Nota = ({ size = 40, color = '#fff' }: { size?: number; color?: string }) => sv(size, <>
  <path d="M22 44V12L46 6V38" fill="none" stroke={color} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
  <ellipse cx="16" cy="45" rx="8" ry="6" fill={color} /><ellipse cx="40" cy="39" rx="8" ry="6" fill={color} />
</>)

type Deco = { k: string; st: CSSProperties; node: ReactNode }
const petNode = (kind: PetKind, size: number) => <span className="lg-pet"><PetSvg kind={kind} size={size} /></span>
const DECOS: Deco[] = [
  { k: 'rose1', st: { left: '30%', top: '2.5%', '--r': '-14deg' } as CSSProperties, node: <Rose size={46} /> },
  { k: 'mono', st: { left: '41.5%', top: '1.8%', '--r': '3deg' } as CSSProperties, node: <Monito size={62} /> },
  { k: 'rose2', st: { right: '29%', top: '3%', '--r': '14deg' } as CSSProperties, node: <Rose size={46} /> },
  { k: 'ice', st: { left: '2%', top: '31%', '--r': '-12deg' } as CSSProperties, node: <IceCream size={64} /> },
  { k: 'lim', st: { right: '2%', top: '31%', '--r': '10deg' } as CSSProperties, node: <Limonada size={64} /> },
  { k: 'pasta', st: { left: '1%', top: '47%', '--r': '8deg' } as CSSProperties, node: <Pasta size={64} /> },
  { k: 'teq', st: { right: '1%', top: '47%', '--r': '-8deg' } as CSSProperties, node: <Tequenos size={62} /> },
  { k: 'clap', st: { left: '1.5%', top: '84%', '--r': '-8deg' } as CSSProperties, node: <Claqueta size={52} /> },
  { k: 'nota1', st: { right: '3%', top: '85%', '--r': '8deg' } as CSSProperties, node: <Nota size={40} color="#C9A8FF" /> },
]
const PET_ROW: [PetKind, string][] = [['dogCurly', 'Presley'], ['dogGolden', 'Joy'], ['cat', 'Jessi'], ['catPatch', 'Sanemi']]
const CHIPS: { t: string; st: CSSProperties }[] = [
  { t: 'Primeras veces', st: { left: '4%', top: '12.5%', '--r': '-7deg' } as unknown as CSSProperties },
  { t: 'Lugar seguro', st: { right: '4%', top: '15.5%', '--r': '6deg' } as unknown as CSSProperties },
  { t: 'Canela', st: { left: '30%', top: '20%', '--r': '-3deg' } as unknown as CSSProperties },
]

/** Dibujos tiernos de los gustos de Sai, dispersos alrededor del texto. */
export function LegalArt() {
  return (
    <div className="lg-art" aria-hidden>
      {DECOS.map(d => <span key={d.k} className="lg-d" style={d.st}>{d.node}</span>)}
      {CHIPS.map(c => <span key={c.t} className="lg-d lg-chip" style={c.st}><Nota size={16} color="#7B5CD6" />{c.t}</span>)}
      <div className="lg-pets">{PET_ROW.map(([k, n]) => <span key={n}>{petNode(k, 54)}<small>{n}</small></span>)}</div>
      <div className="lg-vs">“Yo estoy contigo. Te protegeré por dondequiera que vayas.” <b>Génesis 28:15</b></div>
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
      <LegalArt />
      <span className="lg-st" style={{ top: '9%', '--c': '#fff', '--a': '5deg' } as React.CSSProperties} aria-hidden />
      <span className="lg-st" style={{ bottom: '16%', '--c': '#C9A8FF' } as React.CSSProperties} aria-hidden />
      <span className="lg-sf a" aria-hidden><Sunflower lit={12} size={110} /></span>
      <span className="lg-sf b" aria-hidden><Sunflower lit={12} size={110} /></span>
      <span className="lg-sf c" aria-hidden><Sunflower lit={12} size={90} /></span>
      <span className="lg-sf d" aria-hidden><Sunflower lit={12} size={90} /></span>
      <span className="lg-bl" style={{ left: '4%', top: '24%', '--c': '#E8384F', '--t': '5s' } as React.CSSProperties} aria-hidden />
      <span className="lg-bl" style={{ right: '5%', top: '30%', '--c': '#7B5CD6', '--t': '6.5s', '--d': '-2s' } as React.CSSProperties} aria-hidden />
      <span className="lg-bl" style={{ left: '5%', bottom: '10%', '--c': '#C9A8FF', '--t': '7s', '--d': '-1s' } as React.CSSProperties} aria-hidden />
      <span className="lg-bl" style={{ right: '6%', bottom: '9%', '--c': '#4C8DF6', '--t': '5.5s', '--d': '-3s' } as React.CSSProperties} aria-hidden />
      <div className="lg-in">
        <h1 id="lg-h" style={{ margin: 0, display: 'contents' }}>
          <span className="lg-ya">¡YA ERES</span>
          <span className="lg-legal">LEGAL!</span>
        </h1>
        <div className="lg-18" aria-label="18 años">18</div>
        <div className="lg-sub">¡Feliz cumpleaños, Sai! 🌻</div>
        <div className="lg-msg">Hoy el mundo te queda chiquito. Con todo mi cariño, Juanda 💜</div>
        <button ref={btn} className="lg-btn" onClick={close}>Gracias 💜</button>
      </div>
    </div>
  )
}
