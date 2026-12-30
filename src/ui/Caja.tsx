import { useEffect, useRef, useState } from 'react'
import { ENTRA, type Indice } from '../logic/caja'
import '../styles/caja.css'

let abrir: (() => void) | null = null
export const abreCaja = () => abrir?.()
const visto = () => { try { return !!localStorage.getItem('caja:vista') } catch { return false } }

/** Baja el paquete en silencio desde antes y lo muestra a su hora, por encima de todo. */
export function Caja({ who }: { who: string }) {
  const [ix, setIx] = useState<Indice | null>(null), [pc, setPc] = useState(0), [listo, setListo] = useState(false), [ver, setVer] = useState(false)
  const [ya, setYa] = useState(() => Date.now() >= ENTRA), [mal, setMal] = useState(false), cerro = useRef(false), corre = useRef(false)
  useEffect(() => { if (ya) return; const t = setInterval(() => { if (Date.now() >= ENTRA) setYa(true) }, 500); return () => clearInterval(t) }, [ya])
  useEffect(() => {
    if (who !== 's') return
    let on = true
    const va = async () => {
      if (corre.current) return; corre.current = true
      try {
        const c = await import('../firebase/caja')
        if (!await c.sesion()) return
        const i = await c.indice(); if (!on || !i) return
        setIx(i); navigator.storage?.persist?.().catch(() => {})
        const ok = await c.prepara(i, (n, t) => { if (on) setPc(Math.floor(n / t * 100)) })
        if (on && ok && await c.atiende()) { setListo(true); setMal(false) }
      } catch { if (on) setMal(true) } finally { corre.current = false }
    }
    va()
    const t = setInterval(va, ya ? (listo ? 600e3 : 4000) : 60e3), v = () => { if (document.visibilityState === 'visible') va() }
    document.addEventListener('visibilitychange', v)
    return () => { on = false; clearInterval(t); document.removeEventListener('visibilitychange', v) }
  }, [who, ya, listo])
  useEffect(() => { abrir = () => { cerro.current = false; setVer(true) }; return () => { abrir = null } }, [])
  // La primera vez entra sola; después queda la tarjeta en el inicio.
  useEffect(() => { if (who === 's' && ix && ya && !cerro.current && !visto()) setVer(true) }, [who, ix, ya])
  if (!ver || who !== 's') return null
  return <Marco listo={listo} pc={pc} mal={mal} onClose={() => { cerro.current = true; try { localStorage.setItem('caja:vista', '1') } catch { /* sin espacio */ } setVer(false) }} />
}

export function Marco({ listo, pc, mal, prueba, onClose }: { listo: boolean; pc: number; mal?: boolean; prueba?: boolean; onClose: () => void }) {
  const f = useRef<HTMLIFrameElement>(null), cierra = useRef(onClose); cierra.current = onClose
  useEffect(() => {
    const o = document.body.style.overflow; document.body.style.overflow = 'hidden'
    const m = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.caja === 'sal') cierra.current() }
    addEventListener('message', m)
    return () => { document.body.style.overflow = o; removeEventListener('message', m) }
  }, [])
  return <div className="caja" role="dialog" aria-modal="true" aria-label="Tu caja">
    {listo ? <iframe ref={f} title="Tu caja" src={'/caja/index.html' + (prueba ? '?prueba' : '')} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" onLoad={() => f.current?.focus()} />
      : <div className="caja-e" role="status"><span aria-hidden="true">🎁</span><b>Tu caja se está abriendo</b><i><u style={{ width: `${Math.max(3, pc)}%` }} /></i><p>{mal ? 'Se fue el internet un momentico. Sigue solita cuando vuelva' : 'No cierres la app, ya casi'}</p></div>}
    {(prueba || !listo) && <button className="caja-x" onClick={onClose}>Volver a la app</button>}
  </div>
}
