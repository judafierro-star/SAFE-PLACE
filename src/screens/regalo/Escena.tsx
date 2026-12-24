import { useEffect, useRef, type PointerEvent } from 'react'

/** Un momento del día por capítulo. Imágenes hechas en 3D, en public/r. */
export type Tema = 'noche' | 'amanecer' | 'danza' | 'jardin' | 'gente' | 'logro' | 'fiesta'
export function temaDe(at: number, off: number): Tema {
  const h = new Date(at + off * 3600e3).getUTCHours()
  return h < 5 ? 'noche' : h < 9 ? 'amanecer' : h < 12 ? 'danza' : h < 15 ? 'jardin' : h < 18 ? 'gente' : h < 20 ? 'logro' : 'fiesta'
}
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches
export const Fondo = ({ t }: { t: Tema | 'inicio' }) => <span className="rg-bg" aria-hidden><img src={`/r/bg-${t}.webp`} alt="" loading={t === 'inicio' || t === 'noche' ? 'eager' : 'lazy'} decoding="async" /></span>
export const Candado = () => <svg className="rg-lock" viewBox="0 0 24 24" aria-hidden><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /><rect x="4.5" y="10.5" width="15" height="11" rx="3" fill="currentColor" /></svg>

export const Caja = ({ t }: { t: Tema }) => <span className="rg-caja" aria-hidden><img src={`/r/base-${t}.webp`} alt="" loading="lazy" /><img className="tapa" src={`/r/tapa-${t}.webp`} alt="" loading="lazy" /></span>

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
    const pal = [gold, ['255,120,170', '255,205,225'], ['176,140,255', '226,212,255'], ['120,205,255', '255,255,255']]
    const step = (t: number) => {
      if (!on) return
      const dt = Math.min(0.04, (t - last) / 1000 || 0.016); last = t
      if (modo === 'fuegos') {
        g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(0, 0, w, h)
        if (t > next) { next = t + R(600, 1500); burst(R(w * 0.12, w * 0.88), R(h * 0.1, h * 0.55), 90, R(90, 170), pal[Math.floor(R(0, 4))]) }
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
