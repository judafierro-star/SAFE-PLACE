import { useEffect, useState, type ImgHTMLAttributes } from 'react'
import { alCambiarNube, cargarFoto } from '../data/fotos'
import { esRef } from '../logic/fotos'

function useFoto(src: string) {
  const [got, setGot] = useState<{ ref: string; data: string }>()
  useEffect(() => {
    if (!esRef(src)) return
    let vivo = true, listo = false
    const traer = () => { if (!listo) cargarFoto(src).then(d => { if (vivo && d) { listo = true; setGot({ ref: src, data: d }) } }) }
    traer()
    const quitar = alCambiarNube(traer)
    window.addEventListener('online', traer)
    const cada = window.setInterval(traer, 30_000) // la otra persona puede estar subiéndola
    return () => { vivo = false; quitar(); window.removeEventListener('online', traer); clearInterval(cada) }
  }, [src])
  return esRef(src) ? (got?.ref === src ? got.data : undefined) : src
}

/** Como <img>, pero acepta también una foto guardada en la nube. */
export function Foto({ src, alt = '', ...p }: ImgHTMLAttributes<HTMLImageElement> & { src: string }) {
  const url = useFoto(src)
  return url ? <img {...p} src={url} alt={alt} /> : <span className="foto-espera" role="img" aria-label="Foto en camino">📷 Foto en camino</span>
}
