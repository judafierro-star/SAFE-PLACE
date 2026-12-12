/** Ilustraciones SVG de "Safe Place" (trazo #3A2A40, lila / rosa / amarillo). Todas decorativas: aria-hidden. */
import type { CSSProperties } from 'react'

const S = '#3A2A40'
const P = { fill: 'none', stroke: S, strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** Girasol de 12 pétalos: `lit` (0–12) pétalos encendidos; el resto, apagados. */
export function Sunflower({ lit, size = 150 }: { lit: number; size?: number }) {
  return (
    <svg className="al-sun" width={size} height={size} viewBox="-60 -60 120 120" aria-hidden>
      {Array.from({ length: 12 }, (_, i) => {
        const on = i < lit
        return <ellipse key={i} cx="0" cy="-38" rx="9" ry="19" transform={`rotate(${i * 30})`} fill={on ? '#F6C026' : '#E8E0F0'} stroke={S} strokeWidth="1.6" opacity={on ? 1 : 0.7} />
      })}
      <circle r="21" fill="#7A4A2B" stroke={S} strokeWidth="1.6" />
      {[[-7, -5], [6, -8], [0, 2], [-9, 7], [8, 5], [1, 11], [-2, -12]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" fill="#3A2A40" opacity=".55" />)}
    </svg>
  )
}

/** Luna con estrellas para la noche. */
export function MoonStars({ size = 150 }: { size?: number }) {
  const star = (x: number, y: number, r: number, k: number) => (
    <path key={k} d={`M${x} ${y - r}L${x + r * 0.3} ${y - r * 0.3}L${x + r} ${y}L${x + r * 0.3} ${y + r * 0.3}L${x} ${y + r}L${x - r * 0.3} ${y + r * 0.3}L${x - r} ${y}L${x - r * 0.3} ${y - r * 0.3}Z`} fill="#FFE58A" stroke={S} strokeWidth="1.2" className="al-twinkle" style={{ animationDelay: `${k * 0.4}s` }} />
  )
  return (
    <svg className="al-sun" width={size} height={size} viewBox="-60 -60 120 120" aria-hidden>
      <path d="M18 -42 A44 44 0 1 0 40 22 A34 34 0 1 1 18 -42Z" fill="#FFE9A8" stroke={S} strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="-14" cy="-6" r="4" fill="#F3D27A" opacity=".8" /><circle cx="-24" cy="16" r="3" fill="#F3D27A" opacity=".8" />
      {star(34, -30, 9, 0)}{star(48, 2, 6, 1)}{star(-44, -38, 6, 2)}{star(22, 38, 5, 3)}
    </svg>
  )
}

/* ---------- mascotas ---------- */
export type PetKind = 'cat' | 'golden' | 'pig' | 'cat2'
export function PetSvg({ kind, size = 56 }: { kind: PetKind; size?: number }) {
  const fur = { cat: '#FFC27A', cat2: '#B8B2C8', golden: '#E8B45C', pig: '#FFB6C8' }[kind]
  return (
    <svg width={size} height={size} viewBox="0 0 60 60" aria-hidden>
      {kind === 'golden'
        ? <><ellipse cx="13" cy="26" rx="8" ry="15" fill="#C98E3A" {...{ stroke: S, strokeWidth: 1.6 }} transform="rotate(12 13 26)" /><ellipse cx="47" cy="26" rx="8" ry="15" fill="#C98E3A" stroke={S} strokeWidth="1.6" transform="rotate(-12 47 26)" /></>
        : kind === 'pig'
          ? <><path d="M14 18 L10 6 L24 12Z M46 18 L50 6 L36 12Z" fill={fur} stroke={S} strokeWidth="1.6" strokeLinejoin="round" /></>
          : <path d="M10 28 L12 6 L26 16 M50 28 L48 6 L34 16" fill={fur} stroke={S} strokeWidth="1.6" strokeLinejoin="round" />}
      <ellipse cx="30" cy="33" rx="21" ry="19" fill={fur} stroke={S} strokeWidth="1.6" />
      {kind === 'cat2' && <path d="M22 16 Q30 22 38 16 M30 14V24" {...P} />}
      <circle cx="22" cy="30" r="2.4" fill={S} /><circle cx="38" cy="30" r="2.4" fill={S} />
      <circle cx="16" cy="38" r="3.2" fill="#FF9DB8" opacity=".6" /><circle cx="44" cy="38" r="3.2" fill="#FF9DB8" opacity=".6" />
      {kind === 'pig'
        ? <><ellipse cx="30" cy="39" rx="8" ry="6" fill="#FF8FAE" stroke={S} strokeWidth="1.5" /><circle cx="27" cy="39" r="1.3" fill={S} /><circle cx="33" cy="39" r="1.3" fill={S} /></>
        : <><path d="M27 37 L33 37 L30 41Z" fill={kind === 'golden' ? S : '#FF8FAE'} stroke={S} strokeWidth="1.2" strokeLinejoin="round" /><path d="M30 41 Q27 46 23 44 M30 41 Q33 46 37 44" {...P} /></>}
      {(kind === 'cat' || kind === 'cat2') && <path d="M8 36H0 M9 40L2 43 M52 36H60 M51 40L58 43" {...P} strokeWidth="1.2" />}
    </svg>
  )
}
export const PETS: { id: string; name: string; kind: PetKind; says: string }[] = [
  { id: 'presley', name: 'Presley', kind: 'cat', says: 'Miau… ¡y quiere cariños!' },
  { id: 'joy', name: 'Joy', kind: 'golden', says: '¡Guau guau! 🐾' },
  { id: 'jessi', name: 'Jessi', kind: 'pig', says: 'Oink oink, ¡te quiero!' },
  { id: 'sanemi', name: 'Sanemi', kind: 'cat2', says: 'Mrrr… prrr… 💜' },
]

/** Vaquita tierna para secciones vacías. */
export function Cow({ size = 84 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden>
      <path d="M14 30 Q4 24 6 36 Q10 42 18 38Z M66 30 Q76 24 74 36 Q70 42 62 38Z" fill="#FFD9E4" stroke={S} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M22 20 L18 8 M58 20 L62 8" {...P} strokeWidth="2.4" />
      <ellipse cx="40" cy="38" rx="26" ry="23" fill="#FFFDF6" stroke={S} strokeWidth="1.8" />
      <path d="M22 26 Q30 18 36 26 Q32 36 22 34Z" fill="#3A2A40" opacity=".85" />
      <path d="M52 22 Q62 24 60 34 Q52 34 50 28Z" fill="#3A2A40" opacity=".85" />
      <circle cx="32" cy="40" r="2.6" fill={S} /><circle cx="49" cy="40" r="2.6" fill={S} />
      <ellipse cx="40" cy="55" rx="15" ry="10" fill="#FFC2D4" stroke={S} strokeWidth="1.6" />
      <ellipse cx="34" cy="55" rx="2" ry="3" fill={S} /><ellipse cx="46" cy="55" rx="2" ry="3" fill={S} />
      <circle cx="24" cy="48" r="3.4" fill="#FF9DB8" opacity=".55" /><circle cx="57" cy="48" r="3.4" fill="#FF9DB8" opacity=".55" />
    </svg>
  )
}

/* ---------- decoraciones (bordes del corcho) ---------- */
export type DecKind = 'mariposa' | 'flor' | 'ovillo' | 'postit' | 'clip' | 'corazon' | 'estrella' | 'boton' | 'pincel' | 'zapatilla'
export function Dec({ kind, size = 44 }: { kind: DecKind; size?: number }) {
  const body = (() => {
    switch (kind) {
      case 'mariposa': return <><path d="M24 24 Q6 4 6 20 Q6 32 24 26Z M24 24 Q42 4 42 20 Q42 32 24 26Z M24 26 Q8 30 12 42 Q22 44 24 28Z M24 26 Q40 30 36 42 Q26 44 24 28Z" fill="#C9A8F5" stroke={S} strokeWidth="1.5" strokeLinejoin="round" /><path d="M24 14V38M22 12Q20 6 16 6M26 12Q28 6 32 6" {...P} /></>
      case 'flor': return <>{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="24" cy="12" rx="7" ry="9" fill="#FFB6CF" stroke={S} strokeWidth="1.4" transform={`rotate(${a} 24 24)`} />)}<circle cx="24" cy="24" r="6" fill="#F6C026" stroke={S} strokeWidth="1.4" /></>
      case 'ovillo': return <><circle cx="22" cy="24" r="16" fill="#F7A3C0" stroke={S} strokeWidth="1.6" /><path d="M9 20Q22 28 35 16M8 28Q22 36 36 26M14 11Q26 18 34 10" {...P} stroke="#fff" strokeWidth="1.3" /><path d="M36 30Q44 34 40 44" {...P} /></>
      case 'postit': return <><path d="M8 8H40V32L32 42H8Z" fill="#FFE58A" stroke={S} strokeWidth="1.5" strokeLinejoin="round" /><path d="M32 42V32H40" fill="#F3D27A" stroke={S} strokeWidth="1.3" /><path d="M14 18H34M14 25H30" {...P} strokeWidth="1.2" /></>
      case 'clip': return <path d="M30 8 L14 26 Q8 34 16 38 Q22 40 28 33 L38 20 Q42 14 36 11 Q31 10 28 14 L18 28" {...P} stroke="#8B7BB5" strokeWidth="2" />
      case 'corazon': return <path d="M24 40 C4 26 8 8 24 18 C40 8 44 26 24 40Z" fill="#F25C8B" stroke={S} strokeWidth="1.6" strokeLinejoin="round" />
      case 'estrella': return <path d="M24 5 L29 18 L43 19 L32 28 L36 42 L24 34 L12 42 L16 28 L5 19 L19 18Z" fill="#FFE58A" stroke={S} strokeWidth="1.6" strokeLinejoin="round" />
      case 'boton': return <><circle cx="24" cy="24" r="16" fill="#9CD3F5" stroke={S} strokeWidth="1.6" /><circle cx="24" cy="24" r="11" fill="none" stroke={S} strokeWidth="1" /><circle cx="19" cy="20" r="2" fill={S} /><circle cx="29" cy="20" r="2" fill={S} /><circle cx="19" cy="29" r="2" fill={S} /><circle cx="29" cy="29" r="2" fill={S} /></>
      case 'pincel': return <><path d="M38 6 L16 28" {...P} stroke="#B07A4A" strokeWidth="4" /><path d="M16 28 Q8 30 8 40 Q18 40 20 32Z" fill="#C9A8F5" stroke={S} strokeWidth="1.5" strokeLinejoin="round" /></>
      case 'zapatilla': return <><path d="M6 30 Q6 16 16 16 L24 28 H40 Q44 28 44 34 V38 H6Z" fill="#FFFDF6" stroke={S} strokeWidth="1.6" strokeLinejoin="round" /><path d="M6 38H44" stroke="#F25C8B" strokeWidth="3" /><path d="M16 20L21 26M20 18L25 24" {...P} /></>
    }
  })()
  return <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden focusable="false">{body}</svg>
}

/** Posiciones de las decoraciones sobre el borde del corcho (no capturan toques). */
export const BDEC: { k: DecKind; style: CSSProperties; rot: number }[] = [
  { k: 'mariposa', style: { top: -14, right: -6 }, rot: 14 },
  { k: 'flor', style: { top: '14%', left: -16 }, rot: -10 },
  { k: 'postit', style: { top: '30%', right: -14 }, rot: 8 },
  { k: 'ovillo', style: { top: '47%', left: -16 }, rot: -6 },
  { k: 'corazon', style: { top: '60%', right: -10 }, rot: 12 },
  { k: 'estrella', style: { top: '74%', left: -12 }, rot: -14 },
  { k: 'boton', style: { bottom: '8%', right: -12 }, rot: 0 },
  { k: 'clip', style: { bottom: -14, left: 18 }, rot: -20 },
  { k: 'pincel', style: { bottom: -16, right: 26 }, rot: 10 },
]

/* ---------- carro F1 ---------- */
export function F1Car({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.45} viewBox="0 0 100 45" aria-hidden>
      <rect x="2" y="6" width="9" height="18" rx="2" fill="#E10600" stroke={S} strokeWidth="1.6" />
      <path d="M8 24 H78 L96 30 V34 H8Z" fill="#E10600" stroke={S} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M38 24 Q44 10 56 12 L62 24Z" fill="#fff" stroke={S} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M92 26 H99 V36 H92Z" fill="#fff" stroke={S} strokeWidth="1.4" />
      <circle cx="26" cy="34" r="9" fill="#222" stroke={S} strokeWidth="1.6" /><circle cx="26" cy="34" r="3.5" fill="#bbb" />
      <circle cx="74" cy="34" r="9" fill="#222" stroke={S} strokeWidth="1.6" /><circle cx="74" cy="34" r="3.5" fill="#bbb" />
    </svg>
  )
}
