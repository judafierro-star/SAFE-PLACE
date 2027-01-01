import { useDoc } from '../data/store'
import '../styles/ruta.css'

/** Casilla de «Nuestra ruta» en Más. */
export function RutaTarjeta({ onOpen }: { onOpen: () => void }) {
  const n = Object.keys(useDoc<{ st?: Record<string, unknown> }>('ruta', {}).st ?? {}).length
  return (
    <button className="ruta-t" onClick={onOpen}>
      <svg viewBox="0 0 360 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M150-10 178 22l-16 30 34 22 48-10 22-34-12-40z" fill="#8be3b0" /><path d="M254-10 266 30l-22 34 30 26 52-6 44-26V-10z" fill="#ffd166" />
        <path d="M82 62l80-10 34 22-8 40-40 30-56-4-18-36z" fill="#ff9d76" /><path d="M82 62l-8 42 18 36-16 2-14-40z" fill="#ffb3cf" /><path d="M274 90l52-6 20 40 24 10v20h-50l-22-34z" fill="#c9b2f5" />
        <path d="M112 58Q190 0 292 44" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 11" />
        <circle cx="112" cy="60" r="10" fill="#e0224f" stroke="#fff" strokeWidth="4" /><circle cx="294" cy="47" r="10" fill="#e0224f" stroke="#fff" strokeWidth="4" />
        <path d="M0 78h360v72H0z" fill="url(#rutag)" /><defs><linearGradient id="rutag" x2="0" y2="1"><stop stopColor="#2b1055" stopOpacity="0" /><stop offset=".62" stopColor="#2b1055" stopOpacity=".92" /></linearGradient></defs>
      </svg>
      <span><b>Nuestra ruta</b>{n ? `${n} ${n === 1 ? 'parada' : 'paradas'} para Europa` : 'Armen su viaje a Europa'}</span>
    </button>
  )
}
