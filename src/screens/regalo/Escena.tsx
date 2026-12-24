import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { ESCENAS } from '../../logic/regalo'
import { silbido } from './sonido'

/** Un momento del día por capítulo. Imágenes hechas en 3D, en public/r. */
export type Tema = 'noche' | 'amanecer' | 'danza' | 'jardin' | 'gente' | 'logro' | 'fiesta'
export function temaDe(at: number, off: number): Tema {
  const h = new Date(at + off * 3600e3).getUTCHours()
  return h < 5 ? 'noche' : h < 9 ? 'amanecer' : h < 12 ? 'danza' : h < 15 ? 'jardin' : h < 18 ? 'gente' : h < 20 ? 'logro' : 'fiesta'
}
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches
/** Escenas propias además de las del día; cada una dice qué fondo usa. */
export type Esc = Tema | 'linternas' | 'nacer' | 'venezuela' | 'crecer' | 'vitral' | 'infancia' | 'cielo' | 'mapa'
const FONDO: Partial<Record<Esc, string>> = { nacer: 'amanecer', crecer: 'infancia' }
export const escDe = (d: { at: number; esc?: string }, off: number): Esc => d.esc && d.esc in ESCENAS ? d.esc as Esc : temaDe(d.at, off)
export const Fondo = ({ t }: { t: Esc | 'inicio' }) => <span className={`rg-bg f-${t}`} aria-hidden><img src={`/r/bg-${FONDO[t as Esc] ?? t}.webp`} alt="" decoding="async" /></span>
export const Candado = () => <svg className="rg-lock" viewBox="0 0 24 24" aria-hidden><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /><rect x="4.5" y="10.5" width="15" height="11" rx="3" fill="currentColor" /></svg>

/** Empaque de cada casilla, según su objeto. Cada uno se abre a su manera (regalo.css, .k-…). */
const ENVOLTURA: Record<string, string> = { '💜': 'corazon', '💌': 'sobre', '🎟': 'bolsa', '🏡': 'cofre', '🌎': 'aereo', '👯': 'frasco', '🧸': 'caja-danza', '🩰': 'corazon', '🌱': 'sobre', '🐾': 'caja-jardin', '🎧': 'bolsa', '🙏': 'cofre', '✈': 'aereo', '🫶': 'frasco', '🎓': 'cofre', '⭐': 'frasco', '🎬': 'caja-fiesta', '🎈': 'bolsa' }
export function Empaque({ icon, t }: { icon: string; t: Esc }) {
  const k = ENVOLTURA[icon.replace(/\uFE0F/g, '')] ?? `caja-${['danza', 'jardin'].includes(t) ? t : 'fiesta'}`
  return <span className={`rg-caja k-${k.split('-')[0]}`} aria-hidden><img src={`/r/base-${k}.webp`} alt="" /><img className="tapa" src={`/r/tapa-${k}.webp`} alt="" /></span>
}

/** Animación de 16 cuadros hechos en 3D. */
const Bucle = ({ n, s }: { n: string; s: number }) => <i className="rg-bucle" style={{ backgroundImage: `url(/r/m-${n}.webp)`, animationDuration: `${s}s` }} />
const DICE: Record<string, [string, string]> = { presley: ['Presley', '¡Guau! ¿Jugamos?'], joy: ['Joy', '¡Estoy feliz de verte!'], jessi: ['Jessi', 'Miau… ¿y mi comida?'], sanemi: ['Sanemi', 'Prrr… te estaba esperando'], mono: ['El monito', '¡Hoy se celebra!'] }
/** Mascota viva: respira, mueve la cola, parpadea; al tocarla salta y habla. */
export function Mascota({ n, x, w }: { n: string; x: number; w: number }) {
  const [hop, setHop] = useState(0)
  useEffect(() => { if (!hop) return; const t = setTimeout(() => setHop(0), 2600); return () => clearTimeout(t) }, [hop])
  return <button className="rg-pet" style={{ left: `${x}%`, width: `${w}%` }} onClick={() => setHop(h => h + 1)} aria-label={`${DICE[n][0]} dice: ${DICE[n][1]}`}>
    {hop > 0 && <span key={hop} className="rg-dice" style={{ ['--x' as string]: `${50 - x - w / 2}%` }}>{DICE[n][1]}</span>}
    <span key={'s' + hop} className={hop ? 'salta' : ''}><Bucle n={n} s={n === 'presley' || n === 'joy' ? 1.7 : 2.6} />{hop > 0 && [0, 1, 2, 3, 4].map(i => <b key={i} style={{ ['--i' as string]: i }}>💜</b>)}</span>
  </button>
}
export const Mariposa = ({ x, y, w, d }: { x: number; y: number; w: number; d: number }) => <span className="rg-mari" style={{ left: `${x}%`, top: `${y}%`, width: w, animationDelay: `${-d}s` }} aria-hidden><i><img className="iz" src="/r/ala.webp" alt="" /><img className="de" src="/r/ala.webp" alt="" /><b /></i></span>
const Flota = ({ n, x, y, w, d = 0 }: { n: string; x: number; y: number; w: number; d?: number }) => <img className="rg-flota" src={`/r/${n}.webp`} alt="" loading="lazy" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, animationDelay: `${-d}s` }} />
/** Pétalos de rosa o confeti que caen. */
export function Lluvia({ tipo }: { tipo: 'petalos' | 'confeti' }) {
  const ps = useMemo(() => Array.from({ length: tipo === 'confeti' ? 16 : 9 }, (_, i) => {
    const r = (k: number) => { const v = Math.sin(i * 12.9 + k * 78.2) * 43758.5; return v - Math.floor(v) }
    const c = tipo === 'confeti' ? ['#A98BE0', '#D8C4F5', '#EBC878', '#E9A9BF', '#FFF8EE'] : ['#D98A9C', '#EDB6C4', '#C3A6E6']
    return { left: `${r(1) * 100}%`, background: c[i % c.length], animationDuration: `${6 + r(2) * 6}s`, animationDelay: `${-r(3) * 12}s`, ['--dx' as string]: `${r(4) * 120 - 60}px`, scale: 0.7 + r(5) * 0.8 } as CSSProperties
  }), [tipo])
  return <span className={`rg-llu ${tipo}`} aria-hidden>{ps.map((st, i) => <i key={i} style={st} />)}</span>
}
/** Linternas de papel que suben; al tocar una, se va volando con un deseo. */
function Linternas({ n }: { n: number }) {
  const [ido, setIdo] = useState<number[]>([])
  return <>{Array.from({ length: n }, (_, i) => {
    const w = [25, 15, 19, 11, 22, 13, 9, 17, 10][i % 9], x = [6, 71, 40, 24, 66, 88, 55, 8, 33][i % 9]
    return <button key={i} className={'rg-lin' + (ido.includes(i) ? ' ido' : '')} style={{ left: `${x}%`, width: `${w}%`, animationDuration: `${17 + (25 - w) * 0.9}s`, animationDelay: `${-i * 3.7}s`, zIndex: w > 18 ? 1 : 0 }} tabIndex={-1} aria-hidden onClick={() => setIdo(a => [...a, i])}><img src="/r/linterna.webp" alt="" /></button>
  })}</>
}
/** Lo que vive en cada escena. */
export function Adorno({ t }: { t: Esc }) {
  return <div className="rg-ador">
    {t === 'linternas' && <Linternas n={7} />}
    {t === 'noche' && <><Mariposa x={12} y={56} w={62} d={0} /><Mariposa x={72} y={62} w={46} d={3} /><Mascota n="sanemi" x={30} w={40} /></>}
    {t === 'amanecer' && <><Lluvia tipo="petalos" /><Mascota n="joy" x={8} w={42} /><Flota n="rosa" x={62} y={66} w={27} /></>}
    {t === 'nacer' && <><Flota n="cuna" x={24} y={61} w={52} /><Mariposa x={6} y={60} w={50} d={2} /><Mariposa x={80} y={64} w={40} d={6} /></>}
    {t === 'venezuela' && <><Flota n="guacamaya" x={64} y={59} w={34} d={2} /><img className="rg-pie" src="/r/araguaney.webp" alt="" style={{ left: '-9%', width: '66%' }} /><img className="rg-pie" src="/r/bandera.webp" alt="" style={{ left: '55%', width: '30%' }} /></>}
    {t === 'crecer' && <><Mariposa x={8} y={58} w={48} d={2} /><img className="rg-pie crece" src="/r/capullo.webp" alt="" style={{ left: '27%', width: '38%', animationDelay: '1.1s' }} /><img className="rg-pie crece" src="/r/florecida.webp" alt="" style={{ left: '52%', width: '56%', animationDelay: '1.9s' }} /><span className="rg-pie crece brote" style={{ left: '3%', width: '26%', animationDelay: '.3s' }} /></>}
    {t === 'vitral' && <><Flota n="estandarte" x={3} y={69} w={44} /><Flota n="pandero" x={53} y={69} w={42} d={2} /></>}
    {t === 'infancia' && <><Lluvia tipo="petalos" /><Mariposa x={10} y={58} w={54} d={1} /><Mariposa x={74} y={60} w={44} d={5} /><i className="rg-osito" /></>}
    {t === 'cielo' && <><img className="rg-pie cruz" src="/r/cruz.webp" alt="" style={{ left: '20%', width: '60%' }} /><span className="rg-vuela"><Flota n="paloma" x={0} y={0} w={100} /></span></>}
    {t === 'danza' && <><Lluvia tipo="petalos" /><Mascota n="mono" x={31} w={38} /></>}
    {t === 'jardin' && <><Mariposa x={8} y={56} w={58} d={1} /><Mariposa x={66} y={54} w={70} d={4} /><Mascota n="presley" x={6} w={43} /><Mascota n="jessi" x={52} w={41} /></>}
    {t === 'gente' && <><Flota n="helado" x={14} y={66} w={32} /><Flota n="limonada" x={54} y={68} w={32} d={2} /></>}
    {t === 'logro' && <><Lluvia tipo="confeti" /><Mascota n="joy" x={30} w={40} /></>}
    {t === 'fiesta' && <><Mascota n="sanemi" x={0} w={30} /><Mascota n="presley" x={23} w={31} /><Mascota n="joy" x={47} w={31} /><Mascota n="jessi" x={70} w={30} /></>}
  </div>
}

/** Mapa: dos caminos salen de Venezuela; el avión cruza el mar y vuelve con el mensaje. Un toque lo salta. */
const MW = 2400, MH = 1841, VE = [545, 1408], CO = [401, 1472], DE = [2020, 428], MID = [900, 560]
export function Viaje({ onEnd }: { onEnd: () => void }) {
  const map = useRef<HTMLDivElement>(null), av = useRef<HTMLImageElement>(null), a = useRef<SVGPathElement>(null), b = useRef<SVGPathElement>(null), end = useRef(onEnd)
  const [fase, setFase] = useState(0)
  end.current = onEnd
  useEffect(() => {
    let id = 0, t0 = 0, f = 0
    const box = map.current!.parentElement!, W = box.clientWidth, H = box.clientHeight
    const ease = (x: number) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q) }, mix = (p: number, q: number, k: number) => p + (q - p) * k
    const step = (ms: number) => {
      t0 ||= ms; const t = (ms - t0) / 1000
      const co = ease((t - 2.4) / 1.6), p = ease((t - 4.4) / 4.6), u = 1 - p
      const px = u * u * VE[0] + 2 * u * p * MID[0] + p * p * DE[0], py = u * u * VE[1] + 2 * u * p * MID[1] + p * p * DE[1]
      const z = (1.05 + 0.25 * ease(t / 2.4)) * (1 - 0.52 * Math.sin(Math.PI * p)) * W / 390, s = Math.max(z, H / MH)
      const cx = mix(mix(VE[0], (VE[0] + CO[0]) / 2, co), px, ease((t - 4.4) / 1)), cy = mix(mix(VE[1], (VE[1] + CO[1]) / 2, co), py, ease((t - 4.4) / 1))
      const x = Math.min(0, Math.max(W - MW * s, W / 2 - cx * s)), y = Math.min(0, Math.max(H - MH * s, H * 0.5 - cy * s))
      map.current!.style.transform = `translate(${x}px,${y}px) scale(${s})`
      a.current!.style.strokeDashoffset = String(1 - co); b.current!.style.strokeDashoffset = String(1 - p)
      const k = 96 / s; av.current!.style.cssText = `width:${k}px;left:${px - k / 2}px;top:${py - k / 2}px;opacity:${t > 4.2 && t < 10 ? 1 : 0};rotate:${mix(-18, 22, p)}deg`
      const g = t < 2.4 ? 0 : t < 4.4 ? 1 : t < 9 ? 2 : 3
      if (g !== f) { f = g; setFase(g) }
      if (t < 12) id = requestAnimationFrame(step); else end.current()
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [])
  const punto = (p: number[], n: string, on: boolean, c: string) => <span className={'rg-punto' + (on ? ' on' : '')} style={{ left: p[0], top: p[1], ['--c' as string]: c }}><i />{n}</span>
  return <div className="rg-viaje" onClick={onEnd}>
    <div className="rg-mapa" ref={map}><img src="/r/bg-mapa.webp" alt="" />
      <svg viewBox={`0 0 ${MW} ${MH}`} aria-hidden><path ref={a} pathLength={1} d={`M${VE} Q470 1360 ${CO}`} stroke="#FF9DBE" /><path ref={b} pathLength={1} d={`M${VE} Q${MID} ${DE}`} stroke="#FFD75E" /></svg>
      {punto(VE, 'Venezuela', fase < 2, '#FFC93C')}{punto(CO, 'Colombia', fase === 1, '#FF7FA8')}{punto(DE, 'Alemania', fase === 3, '#FF9A4A')}
      <img ref={av} className="rg-avion" src="/r/avion.webp" alt="" />
    </div>
    <p key={fase} role="status">{['Todo empezó en el mismo lugar', 'Un camino llegó a Colombia', 'El otro cruzó todo un océano', 'Y desde Alemania, esto es para ti'][fase]}</p>
    {fase === 3 && <span className="rg-llega"><Empaque icon="✈" t="gente" /></span>}
    <small>Toca para saltar</small>
  </div>
}
/** Portada: el anuncio de los 18 con globos metálicos. Los globos rebotan al tocarlos. */
export function Portada({ onGo, texto }: { onGo: () => void; texto: string }) {
  const [hit, setHit] = useState<Record<number, number>>({})
  const globo = (n: string, i: number) => <button key={i} className="rg-globo" style={{ ['--i' as string]: i }} onClick={() => setHit(h => ({ ...h, [i]: (h[i] ?? 0) + 1 }))} tabIndex={-1} aria-hidden><span key={hit[i] ?? 0} className={hit[i] ? 'bota' : ''}><Bucle n={`g-${n}`} s={2.6 + (i % 3) * 0.4} /></span></button>
  return <header className="rg-ban">
    <Fondo t="inicio" /><i className="rg-fugaz" aria-hidden /><Lluvia tipo="confeti" />
    <h1 aria-label="¡Ya eres legal! 18"><span className="rg-ya">¡Ya eres</span></h1>
    <div className="rg-legal">{['l', 'e', 'g', 'a', 'l'].map(globo)}</div>
    <div className="rg-18">{['uno', 'ocho'].map((n, i) => globo(n, i + 5))}</div>
    <Mariposa x={5} y={40} w={60} d={1} /><Mariposa x={78} y={46} w={48} d={5} />
    <p className="rg-feliz">¡Feliz cumpleaños, Sai!</p>
    <button className="rg-btn sun" onClick={onGo}>{texto}</button>
    <div className="rg-fila"><Mascota n="sanemi" x={0} w={30} /><Mascota n="presley" x={23} w={31} /><Mascota n="joy" x={47} w={31} /><Mascota n="jessi" x={70} w={30} /></div>
  </header>
}

/** Emoji de la casilla → objeto en 3D. Si no hay objeto, se muestra el emoji. */
const ARTE: Record<string, string> = { '💜': 'corazon', '👯': 'hermanas', '💌': 'carta', '🎟': 'vale', '🏡': 'casa', '🌎': 'mundo', '🧸': 'oso', '🩰': 'zapatillas', '🌱': 'brote', '🐾': 'huella', '🎧': 'audifonos', '🙏': 'libro', '✈': 'avion', '🫶': 'globos', '🎓': 'birrete', '⭐': 'estrella', '🎬': 'claqueta', '🏠': 'casa', '✉': 'carta', '❤': 'corazon', '🎵': 'audifonos', '🎈': 'globos' }
const N = 13
/** Con `live` gira solo y sigue el dedo. */
export function Objeto({ icon, live }: { icon: string; live?: boolean }) {
  const el = useRef<HTMLSpanElement>(null), drag = useRef<{ x: number; f: number } | null>(null), pos = useRef(6)
  const name = ARTE[icon.replace(/\uFE0F/g, '')]
  const show = (f: number) => { pos.current = f; if (el.current) el.current.style.backgroundPositionX = `${Math.round(Math.min(N - 1, Math.max(0, f))) / (N - 1) * 100}%` }
  useEffect(() => {
    if (!live || !name || calm()) return
    let id = 0, t0 = 0
    const step = (t: number) => { t0 ||= t; if (!drag.current) { const target = 6 + 6 * Math.sin((t - t0) / 1500); show(pos.current + (target - pos.current) * 0.12) } id = requestAnimationFrame(step) }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [live, name])
  if (icon === '🌻') return <img className="rg-obj" src="/r/flor.webp" alt="" />
  if (!name) return <span className="rg-emoji" aria-hidden>{icon}</span>
  const ev = live ? {
    onPointerDown: (e: PointerEvent<HTMLSpanElement>) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, f: pos.current } },
    onPointerMove: (e: PointerEvent<HTMLSpanElement>) => { if (drag.current) show(drag.current.f + (e.clientX - drag.current.x) / 14) },
    onPointerUp: () => { drag.current = null }, onPointerCancel: () => { drag.current = null },
  } : {}
  return <span ref={el} className={'rg-obj' + (live ? ' live' : '')} style={{ backgroundImage: `url(/r/k-${name}.webp)` }} aria-hidden {...ev} />
}

/** Girasol de casillas: cada pétalo aparece al abrir la suya. */
export function Girasol({ petals, open }: { petals: boolean[]; open: boolean }) {
  const n = petals.length || 1, w = Math.min(1.5, 18 / n)
  const lay = (src: string, d: number) => petals.map((on, i) => <img key={src + i} className={'rg-pt' + (on ? ' on' : '')} src={`/r/${src}.webp`} alt="" style={{ rotate: `${(360 / n) * (i + d)}deg`, ['--w' as string]: w, animationDelay: open ? `${i * 45}ms` : undefined }} />)
  return <span className="rg-gira" aria-hidden>{lay('petalo2', 0.5)}{lay('petalo', 0)}<img className="rg-ce" src="/r/centro.webp" alt="" /></span>
}

/** Partículas con luz. Solo trabaja cuando se ve en pantalla. */
export function Chispas({ modo }: { modo: 'polvo' | 'fuegos' | 'oro' }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = cv.current, g = c?.getContext('2d')
    if (!c || !g || calm()) return
    const k = Math.min(2, devicePixelRatio || 1), box = c.getBoundingClientRect(), w = box.width, h = box.height
    c.width = w * k; c.height = h * k; g.scale(k, k)
    type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; hue: string }
    let ps: P[] = [], id = 0, last = 0, next = 0, on = false
    const R = (a: number, b: number) => a + Math.random() * (b - a)
    const gold = ['255,214,120', '255,240,200', '255,176,70']
    const burst = (x: number, y: number, n: number, pow: number, hues: string[]) => { for (let i = 0; i < n; i++) { const a = R(0, 7), v = pow * Math.sqrt(Math.random()); ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: R(0.9, 1.9), r: R(0.8, 2), hue: hues[i % hues.length] }) } }
    const mote = (): P => ({ x: R(0, w), y: R(h * 0.2, h), vx: R(-7, 7), vy: R(-16, -4), life: 0, max: R(4, 9), r: R(0.7, 2.1), hue: gold[Math.floor(R(0, 3))] })
    if (modo === 'polvo') ps = Array.from({ length: 34 }, () => { const p = mote(); p.life = R(0, p.max); return p })
    if (modo === 'oro') burst(w / 2, h * 0.5, 170, 330, gold)
    const subir: { x: number; y: number; t: number; hue: string[] }[] = []
    const pal = [gold, ['255,120,170', '255,205,225'], ['176,140,255', '226,212,255'], ['120,205,255', '255,255,255']]
    const step = (t: number) => {
      if (!on) return
      const dt = Math.min(0.04, (t - last) / 1000 || 0.016); last = t
      if (modo === 'fuegos') {
        g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(0, 0, w, h)
        if (t > next) { next = t + R(1100, 2400); subir.push({ x: R(w * 0.14, w * 0.86), y: R(h * 0.12, h * 0.46), t: 0, hue: pal[Math.floor(R(0, 4))] }); silbido() }
        // Sube con silbido y estela; explota sin sonido.
        for (let i = subir.length - 1; i >= 0; i--) { const c = subir[i]; c.t += dt / 1.05; const q = 1 - (1 - c.t) ** 2, y = h - (h - c.y) * q; if (c.t >= 1) { burst(c.x, c.y, 130, R(120, 210), c.hue); subir.splice(i, 1) } else ps.push({ x: c.x + Math.sin(c.t * 26) * 1.6, y, vx: R(-6, 6), vy: 20, life: 0, max: 0.5, r: 1.5, hue: '255,225,160' }) }
      } else g.clearRect(0, 0, w, h)
      g.globalCompositeOperation = 'lighter'
      ps = ps.filter(p => (p.life += dt) < p.max)
      for (const p of ps) {
        if (modo !== 'polvo') { p.vx *= 1 - 1.5 * dt; p.vy = p.vy * (1 - 1.5 * dt) + 42 * dt }
        p.x += p.vx * dt; p.y += p.vy * dt
        const q = p.life / p.max, a = modo === 'polvo' ? Math.sin(q * Math.PI) * 0.8 : (1 - q) ** 1.4
        g.fillStyle = `rgba(${p.hue},${a})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill()
        g.fillStyle = `rgba(${p.hue},${a * 0.14})`; g.beginPath(); g.arc(p.x, p.y, p.r * 4.5, 0, 7); g.fill()
      }
      if (modo === 'polvo') while (ps.length < 34) ps.push(mote())
      if (modo !== 'oro' || ps.length) id = requestAnimationFrame(step)
    }
    const io = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = 0; id = requestAnimationFrame(step) } })
    io.observe(c)
    return () => { on = false; cancelAnimationFrame(id); io.disconnect() }
  }, [modo])
  return <canvas ref={cv} className="rg-fx" aria-hidden />
}
