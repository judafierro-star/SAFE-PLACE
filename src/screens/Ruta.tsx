import { useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { createPortal } from 'react-dom'
import { getDoc, patchDoc, subscribeDoc } from '../data/store'
import { papeles } from '../firebase/papeles'
import { claveRuta } from '../firebase/rutaclave'
import { DEFAULT_PROFILES } from '../auth/session'
import type { Person } from '../data/types'
import { useNav } from '../ui/nav'
import '../styles/ruta.css'

type Doc = Record<string, unknown>

/** El asesor de viaje es una página aparte (public/ruta). Aquí se abre y se conecta con los datos compartidos. */
export function Ruta({ who }: { who: Person }) {
  const { pop } = useNav()
  const [listo, setListo] = useState(false)
  const atras = useRef<HTMLButtonElement>(null)
  const zona = useRef<HTMLElement>(null)
  // Dentro de un iframe el iPhone no informa la zona de la barra de inicio: se mide aquí y se le pasa a la página.
  const borde = (e: SyntheticEvent<HTMLIFrameElement>) => {
    const h = zona.current?.offsetHeight ?? 0
    e.currentTarget.contentDocument?.documentElement.style.setProperty('--sb', `${Math.max(0, h - 16)}px`)
  }
  useEffect(() => {
    const w = window as unknown as { RUTA?: unknown }
    let stop = () => {}
    w.RUTA = {
      papeles,
      quien: () => who, nombres: () => { const p = getDoc('profiles', DEFAULT_PROFILES); return { j: p.j.name, s: p.s.name } },
      clave: claveRuta,
      lee: () => getDoc<Doc>('ruta', {}),
      escribe: (c: Doc) => patchDoc<Doc>('ruta', {}, c),
      escucha: (f: (d: Doc) => void) => { stop(); stop = subscribeDoc('ruta', () => f(getDoc<Doc>('ruta', {}))) },
    }
    setListo(true); atras.current?.focus({ preventScroll: true })
    const o = document.body.style.overflow; document.body.style.overflow = 'hidden'
    return () => { stop(); delete w.RUTA; document.body.style.overflow = o }
  }, [who])
  return createPortal(
    <div className="ruta" role="dialog" aria-modal="true" aria-label="Nuestra ruta">
      <header><button ref={atras} onClick={pop}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>Volver a la app</button></header>
      {listo && <iframe src="/ruta/index.html" title="Nuestra ruta" allow="clipboard-write" onLoad={borde} />}
      <i ref={zona} aria-hidden="true" />
    </div>, document.body)
}
