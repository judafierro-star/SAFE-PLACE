import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'

/** Capa para raspar con el dedo. Siempre se puede saltar. */
export function Raspar({ done, onClear, children }: { done: boolean; onClear: () => void; children: ReactNode }) {
  const [clear, set] = useState(done)
  const setClear = () => { set(true); onClear() }
  const cv = useRef<HTMLCanvasElement>(null), last = useRef<[number, number] | null>(null), hits = useRef(new Set<number>())
  useEffect(() => {
    const c = cv.current, g = c?.getContext('2d')
    if (!c || !g) return
    const { width: w, height: h } = c.getBoundingClientRect(), k = devicePixelRatio || 1
    c.width = w * k; c.height = h * k; g.scale(k, k)
    g.fillStyle = '#6B46C9'; g.fillRect(0, 0, w, h)
    g.fillStyle = '#8A68DD'
    for (let y = 0; y < h; y += 22) for (let x = (y / 22) % 2 * 11; x < w; x += 22) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill() }
    g.fillStyle = '#fff'; g.font = '600 18px system-ui'; g.textAlign = 'center'; g.fillText('Raspa con el dedo', w / 2, h / 2 + 6)
  }, [])
  const rub = (e: PointerEvent<HTMLCanvasElement>) => {
    const c = cv.current!, g = c.getContext('2d')!, b = c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top
    const [px, py] = last.current ?? [x, y]
    g.globalCompositeOperation = 'destination-out'; g.lineWidth = 42; g.lineCap = 'round'
    g.beginPath(); g.moveTo(px, py); g.lineTo(x + 0.1, y); g.stroke()
    // Avance por cuadrícula de 8 × 4, sin leer píxeles.
    const steps = Math.ceil(Math.hypot(x - px, y - py) / 10) || 1
    for (let i = 0; i <= steps; i++) {
      const cx = Math.floor((px + (x - px) * i / steps) / b.width * 8), cy = Math.floor((py + (y - py) * i / steps) / b.height * 4)
      if (cx >= 0 && cx < 8 && cy >= 0 && cy < 4) hits.current.add(cy * 8 + cx)
    }
    last.current = [x, y]
    if (hits.current.size >= 15) setClear()
  }
  return <>
    <div className="rg-rasp">
      <div aria-hidden={!clear}>{children}</div>
      {!clear && <canvas ref={cv} aria-hidden onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); last.current = null; rub(e) }} onPointerMove={e => { if (e.buttons) rub(e) }} />}
    </div>
    {!clear && <button className="rg-skip" onClick={() => setClear()}>Descubrir sin raspar</button>}
  </>
}
