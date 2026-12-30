import { useState } from 'react'
import { PISTAS, revuelve } from '../logic/espera'

const VOC = /[aeiouáéíóú]/i
const vibra = (n: number | number[]) => { navigator.vibrate?.(n) }

/** Le faltan las vocales: cada toque devuelve una. */
function Vocales({ t }: { t: string }) {
  const tot = [...new Set([...t.toLowerCase()].filter(c => VOC.test(c)))]
  const [ya, setYa] = useState<string[]>([])
  const listo = tot.every(v => ya.includes(v))
  return <>
    <p className="pi-l" aria-live="polite">{t.split(' ').map((w, i) => <span key={i}>{[...w].map((c, j) => VOC.test(c) && !ya.includes(c.toLowerCase()) ? <i key={j}>_</i> : c)}{' '}</span>)}</p>
    <div className="pi-b">{listo ? <em>Y son bastantes</em> : ['a', 'e', 'i', 'o', 'u'].map(v => <button key={v} disabled={ya.includes(v)} onClick={() => { vibra(12); setYa([...ya, v]) }}>{v}</button>)}</div>
  </>
}
/** Escrita en lo oscuro: se lee pasando el dedo como una linterna. */
function Linterna({ t }: { t: string }) {
  const [p, setP] = useState([50, 130]), [n, setN] = useState(0)
  const mueve = (e: React.PointerEvent<HTMLButtonElement>) => { const b = e.currentTarget.getBoundingClientRect(); setP([(e.clientX - b.left) / b.width * 100, (e.clientY - b.top) / b.height * 100]); setN(n + 1) }
  const luz = n > 90
  return <button className={`pi-o${luz ? ' luz' : ''}`} onPointerMove={mueve} onPointerDown={mueve} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') setN(99) }} aria-label={luz ? t : 'Pasa el dedo para alumbrar'} style={{ '--x': `${p[0]}%`, '--y': `${p[1]}%` } as React.CSSProperties}><span>{t}</span></button>
}
function Acertijo({ t, r }: { t: string; r: string[] }) {
  const [k, setK] = useState(-1)
  return <>
    <p className="pi-v">{t.split('\n').map(l => <span key={l}>{l}</span>)}</p>
    <div className="pi-b"><button className="lar" onClick={() => { vibra(12); setK((k + 1) % r.length) }}>{k < 0 ? 'Me rindo' : 'Dime, porfa'}</button></div>
    <p className="pi-r" aria-live="polite">{k < 0 ? '' : r[k]}</p>
  </>
}
/** Un candado de seis ruedas que hoy no abre con nada. */
function Clave({ t, r }: { t: string; r: string[] }) {
  const [d, setD] = useState([0, 0, 0, 0, 0, 0]), [k, setK] = useState(-1)
  return <>
    <p>{t}</p>
    <div className="pi-d">{d.map((x, i) => <button key={i} aria-label={`Rueda ${i + 1}, va en ${x}`} onClick={() => { vibra(8); setD(d.map((y, j) => j === i ? (y + 1) % 10 : y)) }}>{x}</button>)}</div>
    <div className="pi-b"><button className="lar" onClick={() => { vibra([20, 50, 20]); setK((k + 1) % r.length) }}>Probar</button></div>
    <p className="pi-r" aria-live="polite">{k < 0 ? '' : r[k]}</p>
  </>
}
/** Palabras revueltas: se tocan en orden. */
function Orden({ t }: { t: string }) {
  const w = t.split(' ')
  const [n, setN] = useState(0), [mal, setMal] = useState(-1), [usa, setUsa] = useState<number[]>([])
  const rev = revuelve(w.length)
  return <>
    <p className="pi-l" aria-live="polite">{n ? w.slice(0, n).map((x, i) => <span key={i}>{x}{' '}</span>) : 'Se cayó y se revolvió. Toca las palabras en orden'}</p>
    <div className="pi-b">{n === w.length ? <em>Eso. Ni un minuto antes</em> : rev.map(i => <button key={i} disabled={usa.includes(i)} className={mal === i ? 'no' : ''} onAnimationEnd={() => setMal(-1)} onClick={() => { if (w[i] === w[n]) { vibra(12); setUsa([...usa, i]); setN(n + 1) } else { vibra([15, 30, 15]); setMal(i) } }}>{w[i]}</button>)}</div>
  </>
}

export function Pista({ i, cierra }: { i: number; cierra: () => void }) {
  const { h, tipo, t, r = [] } = PISTAS[i]
  return (
    <div className="esp-hoja" role="group" aria-label={`Pista de las ${h}`}>
      <div className="pi">
        <small>Pista de las {h}</small>
        {tipo === 'vocales' ? <Vocales t={t} /> : tipo === 'linterna' ? <Linterna t={t} /> : tipo === 'acertijo' ? <Acertijo t={t} r={r} /> : tipo === 'clave' ? <Clave t={t} r={r} /> : <Orden t={t} />}
        <button className="pi-x" onClick={cierra}>Guardar la pista</button>
      </div>
    </div>
  )
}
