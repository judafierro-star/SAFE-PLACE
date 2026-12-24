import type { ReactNode } from 'react'
import { PetSvg } from '../../ui/alma/art'

/** Un momento del día por capítulo: el cielo de uno empieza donde termina el anterior. */
export type Tema = 'noche' | 'amanecer' | 'danza' | 'jardin' | 'gente' | 'logro' | 'fiesta'
export const CIELO: Record<Tema, { mid: string; end: string; dark: boolean }> = {
  noche: { mid: '#251A5C', end: '#45307F', dark: true },
  amanecer: { mid: '#B9608F', end: '#FFC9A0', dark: true },
  danza: { mid: '#FFC4CB', end: '#F6A9C4', dark: false },
  jardin: { mid: '#BFD9F6', end: '#A5DCF7', dark: false },
  gente: { mid: '#FBE3A6', end: '#FFC966', dark: false },
  logro: { mid: '#FF9C5B', end: '#E0575F', dark: false },
  fiesta: { mid: '#5B2B80', end: '#1A1145', dark: true },
}
export function temaDe(at: number, off: number): Tema {
  const h = new Date(at + off * 3600e3).getUTCHours()
  return h < 5 ? 'noche' : h < 9 ? 'amanecer' : h < 12 ? 'danza' : h < 15 ? 'jardin' : h < 18 ? 'gente' : h < 20 ? 'logro' : 'fiesta'
}

export const Estrellas = ({ n = 42 }: { n?: number }) => (
  <svg className="rg-stars" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden>
    {Array.from({ length: n }, (_, i) => <circle key={i} cx={(i * 97 + 13) % 400} cy={(i * 61 + (i % 7) * 23) % 400} r={i % 9 === 0 ? 2.2 : i % 3 ? 0.9 : 1.4} fill={i % 5 ? '#fff' : '#FFE9A8'} opacity={0.45 + (i % 4) * 0.17} />)}
  </svg>
)

const Girasol = ({ x, y, h = 60, r = 13 }: { x: number; y: number; h?: number; r?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M0 0Q4 ${-h / 2} 0 ${-h}`} stroke="#3C7F45" strokeWidth="4" fill="none" /><path d={`M1 ${-h * 0.4}q14 -12 20 -2q-8 10 -20 2`} fill="#4E9A54" />
    <g transform={`translate(0 ${-h})`}>{Array.from({ length: 12 }, (_, i) => <ellipse key={i} rx={r * 0.3} ry={r * 0.62} cy={-r * 0.98} transform={`rotate(${i * 30})`} fill={i % 2 ? '#FFC93C' : '#FFB71F'} />)}<circle r={r * 0.62} fill="#6B3F1D" /></g>
  </g>
)
const Fuego = ({ x, y, r, c }: { x: number; y: number; r: number; c: string }) => (
  <g transform={`translate(${x} ${y})`} stroke={c} strokeWidth="2.4" strokeLinecap="round">
    {Array.from({ length: 14 }, (_, i) => { const a = i * Math.PI / 7, k = i % 2 ? 0.72 : 1; return <g key={i}><path d={`M${Math.cos(a) * r * 0.35} ${Math.sin(a) * r * 0.35}L${Math.cos(a) * r * 0.8 * k} ${Math.sin(a) * r * 0.8 * k}`} /><circle cx={Math.cos(a) * r * k} cy={Math.sin(a) * r * k} r="1.8" fill={c} stroke="none" /></g> })}
  </g>
)
const ventanas = (x: number, y: number, cols: number, rows: number, on: string) => Array.from({ length: cols * rows }, (_, i) => (i * 7 + x) % 3 ? <rect key={i} x={x + (i % cols) * 11} y={y + Math.floor(i / cols) * 14} width="5" height="7" rx="1" fill={on} /> : null)

const PAISAJE: Record<Tema, ReactNode> = {
  noche: <>
    <path d="M0 120Q90 70 190 112T400 88V200H0Z" fill="#33246F" />
    <g fill="#1C1349"><path d="M22 138h46v62H22zM16 140l29-25 29 25zM96 126h34v74H96zM150 146h54v54h-54zM143 148l34-26 34 26zM230 120h36v80h-36zM288 142h48v58h-48zM281 144l31-26 31 26zM352 130h34v70h-34z" /></g>
    {ventanas(33, 150, 3, 2, '#FFD97A')}{ventanas(102, 136, 2, 4, '#FFD97A')}{ventanas(162, 158, 3, 2, '#FFD97A')}{ventanas(238, 130, 2, 4, '#FFD97A')}{ventanas(298, 154, 3, 2, '#FFD97A')}{ventanas(358, 140, 2, 3, '#FFD97A')}
    <path d="M0 184Q200 168 400 184V200H0Z" fill="#150E3A" />
  </>,
  amanecer: <>
    <circle cx="200" cy="112" r="74" fill="#FFE2A6" opacity=".45" /><circle cx="200" cy="112" r="50" fill="#FFE08A" />
    <path d="M0 132L62 78L112 122L172 88L226 128L300 66L400 134V200H0Z" fill="#C96F8E" /><path d="M300 66l24 17-13 3-11-6-15 9-6-4z" fill="#FFE9E0" />
    <path d="M0 152Q110 118 220 148T400 140V200H0Z" fill="#8F4C7C" />
    <g transform="translate(262 112)"><path d="M0 28h58v38H0z" fill="#FFF2DF" /><path d="M-9 30L29 0L67 30z" fill="#D9484F" /><path d="M23 44h14v22H23z" fill="#7A3E5E" /><path d="M6 38h12v11H6zM43 38h11v11H43z" fill="#FFCB55" /><path d="M46 14V0h8v20z" fill="#A93845" /></g>
    <path d="M0 178Q200 158 400 176V200H0Z" fill="#5E3565" />
  </>,
  danza: <>
    <path d="M200 -40L108 176H292Z" fill="#fff" opacity=".38" /><ellipse cx="200" cy="176" rx="104" ry="13" fill="#fff" opacity=".65" />
    <path d="M0 168H400V200H0Z" fill="#B5596F" /><path d="M0 168H400M0 184H400" stroke="#97435A" strokeWidth="2" /><ellipse cx="200" cy="177" rx="78" ry="8" fill="#FFDCE0" opacity=".75" />
    <g fill="#5A2350"><circle cx="200" cy="66" r="9.5" /><circle cx="205" cy="54" r="5" /><path d="M196 74h8l5 27h-18z" /><path d="M192 82Q168 62 186 34M208 82Q234 62 216 34" fill="none" stroke="#5A2350" strokeWidth="4.5" strokeLinecap="round" /><path d="M197 112L199 174M205 112Q228 132 202 146" fill="none" stroke="#5A2350" strokeWidth="5.5" strokeLinecap="round" /></g>
    <path d="M190 97Q160 100 148 113Q174 124 200 120Q226 124 252 113Q240 100 210 97Z" fill="#fff" /><path d="M190 97Q170 103 160 112M200 98V119M210 97Q230 103 240 112" stroke="#F3B1C6" strokeWidth="2" fill="none" />
    <path d="M0 0H62Q70 90 30 172H0Z" fill="#D63A5B" /><path d="M400 0H338Q330 90 370 172H400Z" fill="#D63A5B" /><path d="M20 0Q26 90 10 172M42 0Q48 90 22 172M380 0Q374 90 390 172M358 0Q352 90 378 172" stroke="#A92546" strokeWidth="3" fill="none" />
  </>,
  jardin: <>
    <g fill="#fff" opacity=".9"><path d="M40 50a16 16 0 0 1 30-8a14 14 0 0 1 24 8zM286 34a14 14 0 0 1 26-7a13 13 0 0 1 22 7z" /></g>
    <path d="M0 132Q100 84 210 126T400 108V200H0Z" fill="#8CCB7C" /><path d="M0 160Q130 128 260 156T400 146V200H0Z" fill="#62AE62" />
    <Girasol x={34} y={182} h={74} r={17} /><Girasol x={74} y={186} h={52} r={13} /><Girasol x={336} y={180} h={62} r={15} /><Girasol x={372} y={186} h={82} r={18} />
    <svg x="126" y="112" width="74" height="74" viewBox="0 0 74 74"><PetSvg kind="dogCurly" size={74} /></svg><svg x="204" y="118" width="68" height="68" viewBox="0 0 68 68"><PetSvg kind="catPatch" size={68} /></svg>
    <path d="M0 186Q200 176 400 186V200H0Z" fill="#418C4B" />
  </>,
  gente: <>
    <path d="M18 74Q120 6 244 40" stroke="#fff" strokeWidth="3" strokeDasharray="3 9" strokeLinecap="round" fill="none" />
    <g transform="translate(262 42) rotate(14)"><path d="M-30 -4Q0 -13 28 -3Q35 1 28 4Q0 9 -30 4Z" fill="#fff" /><path d="M-4 0L-20 24H-10L12 1ZM-4 -5L-14 -22H-6L10 -6Z" fill="#7B5CD6" /><path d="M-30 -3L-38 -17H-31L-20 -4Z" fill="#E8384F" /></g>
    <path d="M0 134Q120 100 240 130T400 116V200H0Z" fill="#F0A347" />
    {[[70, '#7B5CD6', '#5A2D1C'], [112, '#E8384F', '#2B1A14'], [154, '#3E8ED0', '#8A4B22'], [196, '#FFF4DA', '#2B1A14'], [238, '#3C9A6B', '#5A2D1C'], [280, '#D9558F', '#D39A3C'], [322, '#4A3590', '#2B1A14']].map(([x, c, h], i) => (
      <g key={i} transform={`translate(${x} ${(i % 2) * 9})`}><path d="M-19 200v-34q0-20 19-20t19 20v34z" fill={c as string} /><circle cy="131" r="13" fill={i % 3 === 1 ? '#C98B62' : i % 3 ? '#F0C39C' : '#DDA47C'} /><path d={i % 2 ? 'M-14 131a14 14 0 0 1 28 0q-7-9-14-8t-14 8' : 'M-14 144q-3-28 14-28t14 28q-4-2-5-14q-9-1-14-6q-3 5-5 7q0 9-4 13'} fill={h as string} /></g>))}
    <path d="M0 192H400V200H0Z" fill="#C97A2C" />
  </>,
  logro: <>
    <circle cx="92" cy="104" r="40" fill="#FFE08A" />
    <path d="M0 150L84 104L150 146L252 44L400 160V200H0Z" fill="#A63C6B" /><path d="M252 44l30 24-14 4-16-8-18 10-9-3z" fill="#FFE9E0" />
    <path d="M252 44V8" stroke="#3B1D5E" strokeWidth="3.5" strokeLinecap="round" /><path d="M253 9Q268 3 280 11T302 11V28Q290 34 278 27T253 27Z" fill="#7B5CD6" />
    <path d="M150 200Q236 176 196 152T246 112T244 74" stroke="#FFD9B0" strokeWidth="4" strokeDasharray="2 9" strokeLinecap="round" fill="none" />
    <path d="M0 176Q110 148 220 170T400 160V200H0Z" fill="#6E2C66" />
  </>,
  fiesta: <>
    <Fuego x={86} y={48} r={42} c="#FFD75E" /><Fuego x={306} y={40} r={36} c="#FF8FB1" /><Fuego x={204} y={78} r={28} c="#B9A3FF" />
    <path d="M0 200v-54h30v-22h26v34h22v-48h30v66h20v-34h34v20h26v-52h28v58h24v-26h32v-22h22v40h26v-34h30v24h50v50z" fill="#100A2E" />
    {ventanas(86, 120, 2, 5, '#FFD97A')}{ventanas(196, 126, 2, 4, '#FFD97A')}{ventanas(246, 146, 2, 3, '#FFD97A')}{ventanas(34, 132, 2, 4, '#FFD97A')}{ventanas(330, 146, 2, 3, '#FFD97A')}
  </>,
}
export const Paisaje = ({ t }: { t: Tema }) => <svg className="rg-land" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden>{PAISAJE[t]}</svg>

/** La puerta de cada capítulo. Los colores vienen de CSS según el estado. */
const FORMA: Record<Tema, (shut: boolean) => ReactNode> = {
  noche: () => <><circle cx="50" cy="50" r="45" className="f" /><g className="d"><circle cx="22" cy="36" r="6" /><circle cx="78" cy="66" r="8" /><circle cx="68" cy="18" r="4" /><circle cx="30" cy="78" r="4" /></g></>,
  amanecer: shut => <><path d="M12 95V46a38 38 0 0 1 76 0v49z" className="f" />{shut && <path d="M50 9V95M20 60H42M20 72H42M20 84H42M58 60H80M58 72H80M58 84H80" className="l" />}<path d="M4 95h92" className="l b" /></>,
  danza: () => <><ellipse cx="50" cy="50" rx="39" ry="46" className="g" /><ellipse cx="50" cy="50" rx="33" ry="40" className="f" /></>,
  jardin: () => <>{Array.from({ length: 10 }, (_, i) => <ellipse key={i} cx="50" cy="16" rx="12.5" ry="15" transform={`rotate(${i * 36} 50 50)`} className="g" />)}<circle cx="50" cy="50" r="32" className="f" /></>,
  gente: shut => <>{!shut && <path d="M5 36L50 4L95 36z" className="f" />}<rect x="5" y="34" width="90" height="60" rx="5" className="f" /><path d={shut ? 'M6 36L50 68L94 36' : 'M6 93L36 68M94 93L64 68'} className="l" /></>,
  logro: () => <><path d="M26 62L18 98L36 89L46 99L54 66M74 62L82 98L64 89L54 99L46 66" className="g" /><circle cx="50" cy="43" r="39" className="f" /><circle cx="50" cy="43" r="32" className="l" /></>,
  fiesta: () => <><path d="M50 26Q24 28 22 13Q26 0 40 8Q49 15 50 26Q51 15 60 8Q74 0 78 13Q76 28 50 26Z" className="g" /><rect x="11" y="40" width="78" height="55" rx="5" className="f" /><rect x="5" y="25" width="90" height="19" rx="5" className="f" /></>,
}
export const Puerta = ({ t, shut }: { t: Tema; shut: boolean }) => <svg viewBox="0 0 100 100" aria-hidden>{FORMA[t](shut)}</svg>
export const Candado = () => <svg className="rg-lock" viewBox="0 0 24 24" aria-hidden><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /><rect x="4.5" y="10.5" width="15" height="11" rx="3" fill="currentColor" /></svg>
