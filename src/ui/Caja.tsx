import { useEffect, useRef, useState } from 'react'
import { ENTRA, type Indice } from '../logic/caja'
import '../styles/caja.css'

let abrir: (() => void) | null = null
export const abreCaja = () => abrir?.()
/** Botón para volver a entrar cuando quiera. */
export const CajaTarjeta = () => <button className="caja-t" onClick={abreCaja}><span aria-hidden="true">🎁</span><span style={{ fontSize: 'inherit' }}><b>Tu regalo</b>Entra otra vez cuando quieras</span></button>
const visto = () => { try { return !!localStorage.getItem('caja:vista') } catch { return false } }

/** Baja el paquete en silencio desde antes y lo muestra a su hora, por encima de todo. */
export function Caja({ who }: { who: string }) {
  const [ix, setIx] = useState<Indice | null>(null), [pc, setPc] = useState(0), [listo, setListo] = useState(false), [ver, setVer] = useState(false)
  const [falta, setFalta] = useState<'' | 'cuenta' | 'otra'>(''), [lleno, setLleno] = useState(false)
  const [ya, setYa] = useState(() => Date.now() >= ENTRA), [mal, setMal] = useState(false), cerro = useRef(false), corre = useRef(false)
  useEffect(() => { if (ya) return; const t = setInterval(() => { if (Date.now() >= ENTRA) setYa(true) }, 500); return () => clearInterval(t) }, [ya])
  useEffect(() => {
    if (who !== 's') return
    let on = true
    const va = async () => {
      if (corre.current) return; corre.current = true
      try {
        const c = await import('../firebase/caja')
        // Recién instalada, la app no recuerda la cuenta: sin eso no se puede bajar nada, así que se pide
        if (!await c.sesion()) { if (on) setFalta('cuenta'); return }
        const i = await c.indice(); if (!on) return
        if (!i) { if (navigator.onLine) setFalta('otra'); return }
        setFalta(''); setIx(i); navigator.storage?.persist?.().catch(() => {})
        const ok = await c.prepara(i, (n, t) => { if (on) setPc(Math.floor(n / t * 100)) })
        if (on && ok && await c.atiende()) { setListo(true); setMal(false) }
      } catch (e) { if (on) { setMal(true); setLleno((e as Error).name === 'QuotaExceededError') } } finally { corre.current = false }
    }
    va()
    let off = () => {}, quieto = false
    Promise.all([import('../firebase/app'), import('firebase/auth')]).then(([a, f]) => { if (!quieto) off = f.onAuthStateChanged(a.auth, u => { if (u) va() }) })
    const t = setInterval(va, ya ? (listo ? 600e3 : 4000) : 60e3), v = () => { if (document.visibilityState === 'visible') va() }
    document.addEventListener('visibilitychange', v)
    return () => { on = false; quieto = true; off(); clearInterval(t); document.removeEventListener('visibilitychange', v) }
  }, [who, ya, listo])
  useEffect(() => { abrir = () => { cerro.current = false; setVer(true) }; return () => { abrir = null } }, [])
  // La primera vez entra sola; después queda la tarjeta en el inicio.
  useEffect(() => { if (who === 's' && (ix || falta) && ya && !cerro.current && !visto()) setVer(true) }, [who, ix, falta, ya])
  if (!ver || who !== 's') return null
  if (falta && !listo) return <Entra otra={falta === 'otra'} onClose={() => { cerro.current = true; setVer(false) }} />
  return <Marco listo={listo} pc={pc} mal={mal} lleno={lleno} onClose={() => { cerro.current = true; try { localStorage.setItem('caja:vista', '1') } catch { /* sin espacio */ } setVer(false) }} />
}

/** Pide la cuenta cuando el celular no la tiene o entró con otra. */
function Entra({ otra, onClose }: { otra: boolean; onClose: () => void }) {
  const [est, setEst] = useState('')
  const va = async () => {
    setEst('Abriendo…')
    try { await (await import('../firebase/app')).googleSignIn(); setEst('Listo, ya casi') }
    catch { setEst('No se pudo entrar. Toca otra vez') }
  }
  return <div className="caja" role="dialog" aria-modal="true" aria-label="Tu caja">
    <div className="caja-e"><span aria-hidden="true">🎁</span><b>Tu caja te está esperando</b>
      <p>{otra ? 'Esta cuenta no puede abrirla. Entra con la tuya de siempre' : 'Entra con tu cuenta de Google de siempre para abrirla'}</p>
      <button className="caja-g" onClick={va}>Entrar con Google</button><p role="status">{est}</p></div>
    <button className="caja-x" onClick={onClose}>Volver a la app</button>
  </div>
}

export function Marco({ listo, pc, mal, lleno, prueba, onClose }: { listo: boolean; pc: number; mal?: boolean; lleno?: boolean; prueba?: boolean; onClose: () => void }) {
  const f = useRef<HTMLIFrameElement>(null), cierra = useRef(onClose); cierra.current = onClose
  useEffect(() => {
    const o = document.body.style.overflow; document.body.style.overflow = 'hidden'
    const m = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.caja === 'sal') cierra.current() }
    addEventListener('message', m)
    return () => { document.body.style.overflow = o; removeEventListener('message', m) }
  }, [])
  return <div className="caja" role="dialog" aria-modal="true" aria-label="Tu caja">
    {listo ? <iframe ref={f} title="Tu caja" src={'/caja/index.html' + (prueba ? '?prueba' : '')} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" onLoad={() => f.current?.focus()} />
      : <div className="caja-e" role="status"><span aria-hidden="true">🎁</span><b>Tu caja se está abriendo</b><i><u style={{ width: `${Math.max(3, pc)}%` }} /></i><p>{lleno ? 'El celular no tiene espacio. Libera un poco y sigue solita' : mal ? 'Se fue el internet un momentico. Sigue solita cuando vuelva' : 'La primera vez se demora un poquito. Usa wifi y no cierres la app'}</p></div>}
    {(prueba || !listo) && <button className="caja-x" onClick={onClose}>Volver a la app</button>}
  </div>
}
