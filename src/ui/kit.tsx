import { useEffect, useState, type ReactNode } from 'react'
import { dismissStorageFull, useStorageFull } from '../data/store'

export function Sheet({ title, onClose, children, action }: { title: string; onClose: () => void; children: ReactNode; action?: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [onClose])
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal aria-label={title}>
        <div className="grab" />
        <div className="sheet-h">
          <button className="btn plain" onClick={onClose}>Cancelar</button>
          <h2>{title}</h2>
          <span style={{ minWidth: 70, textAlign: 'right' }}>{action}</span>
        </div>
        {children}
      </div>
    </>
  )
}

let pushToast: (m: string) => void = () => {}
export const toast = (m: string) => pushToast(m)
export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => {
    let t: number
    pushToast = m => { setMsg(m); clearTimeout(t); t = window.setTimeout(() => setMsg(null), 2400) }
  }, [])
  const full = useStorageFull()
  return (
    <>
      {msg && <div className="toast" role="status">{msg}</div>}
      {full && (
        <div className="memoria" role="alert">
          <span>La memoria de la app en este teléfono está llena. Con tu cuenta conectada (Más → Cuenta en la nube) e internet, lo nuevo queda guardado en la nube.</span>
          <button className="btn plain" onClick={dismissStorageFull}>Entendido</button>
        </div>
      )}
    </>
  )
}

export function Avatar({ name, src, size = 40, color }: { name: string; src?: string; size?: number; color: string }) {
  return (
    <span className="avatar" style={{ width: size, height: size, background: color, fontSize: size * 0.4 }}>
      {src ? <img src={src} alt="" /> : name.slice(0, 1)}
    </span>
  )
}

export function Logo({ size = 72 }: { size?: number }) {
  return <img src="/logo.svg" width={size} height={size} alt="Safe Place" style={{ borderRadius: size * 0.22 }} />
}

export function Section({ title, footer, children }: { title?: string; footer?: string; children: ReactNode }) {
  return (
    <section>
      {title && <h2 className="section-h">{title}</h2>}
      {children}
      {footer && <p className="section-f">{footer}</p>}
    </section>
  )
}
