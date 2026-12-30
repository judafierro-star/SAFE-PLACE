import { useState } from 'react'
import { arma, CABEN, corre, COSAS, cumple, dice, FILAS, frascos, junto, listos, pegadas, puntua, resuelveFrascos, ROMPE, SECRETAS, TRAZOS, vierte } from '../logic/pistas'
import { Ayuda, vibra, type P } from './pistaKit'

const TONO = ['#FF6B8A', '#FFD35C', '#6FD0A0', '#6FA8FF', '#B07BF2', '#FFA25C', '#4FC9D6']

export function PalabraOculta({ nv, sigue }: P) {
  const [q, setQ] = useState(0), cl = SECRETAS[nv][q % 2]
  const [l, setL] = useState<string[]>([]), [v, setV] = useState(''), [fi, setFi] = useState<number[]>([]), [di, setDi] = useState('Escribe cualquier palabra de cinco letras')
  const mejor: Record<string, number> = {}
  l.forEach(w => puntua(cl, w).forEach((x, i) => { mejor[w[i]] = Math.max(mejor[w[i]] ?? 0, x) }))
  const prueba = () => {
    const a = [...l, v]; setV('')
    if (v === cl) { setL(a); setDi('Esa es'); vibra([20, 40, 60]); setTimeout(sigue, 800); return }
    vibra(15)
    if (a.length === 6) { setDi(`Era ${cl}. Va otra distinta`); setL([]); setFi([]); setQ(q + 1) } else { setL(a); setDi(`Te quedan ${6 - a.length} intentos`) }
  }
  return <>
    <div className="wo">{Array.from({ length: 6 }, (_, f) => { const w = l[f], p = w && puntua(cl, w); return <div key={f}>{Array.from({ length: 5 }, (_, i) => <b key={i} className={p ? `r${p[i]}` : f === l.length && !v[i] && fi.includes(i) ? 'fi' : ''}>{w ? w[i] : f === l.length ? v[i] ?? (fi.includes(i) ? cl[i] : '') : ''}</b>)}</div> })}</div>
    <p className="wo-l"><b className="r2" /> en su sitio <b className="r1" /> en otro <b className="r0" /> no está</p>
    <div className="te">{[...'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'].map(c => <button key={c} className={mejor[c] === undefined ? '' : `r${mejor[c]}`} disabled={v.length === 5} onClick={() => { vibra(8); setV(v + c) }}>{c}</button>)}</div>
    <p className="pi-m" role="status">{di}</p>
    <div className="pi-p"><button className="go" disabled={v.length < 5} onClick={prueba}>Probar</button></div>
    <div className="pi-p"><button disabled={!v} onClick={() => setV(v.slice(0, -1))}>Borrar</button><Ayuda da={() => { const i = [0, 1, 2, 3, 4].find(j => !fi.includes(j)); if (i !== undefined) { setFi([...fi, i]); setV('') } }} /></div>
  </>
}

export function Trazo({ nv, sigue }: P) {
  const [n, sol] = TRAZOS[nv], c = 330 / n
  const [cam, setCam] = useState([sol[0]]), [baja, setBaja] = useState(false)
  const pasa = (i: number) => {
    if (cam.length === sol.length || !sol.includes(i)) return
    const j = cam.indexOf(i); if (j >= 0) { if (j < cam.length - 1) setCam(cam.slice(0, j + 1)); return }
    if (!pegadas(n, i, cam[cam.length - 1])) return
    vibra(6); const q = [...cam, i]; setCam(q); if (q.length === sol.length) { setBaja(false); vibra([20, 40, 60]); setTimeout(sigue, 700) }
  }
  const en = (e: React.PointerEvent) => { const b = e.currentTarget.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * n | 0, y = (e.clientY - b.top) / b.height * n | 0; if (x >= 0 && y >= 0 && x < n && y < n) pasa(y * n + x) }
  const xy = (i: number) => [(i % n + .5) * c, ((i / n | 0) + .5) * c]
  const igual = cam.findIndex((x, i) => x !== sol[i])
  return <>
    <svg className="ve" style={{ background: '#CFE3B4' }} viewBox="0 0 330 330" role="group" aria-label="Jardín para recorrer completo" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setBaja(true); en(e) }} onPointerMove={e => { if (baja) en(e) }} onPointerUp={() => setBaja(false)} onPointerCancel={() => setBaja(false)}>
      {Array.from({ length: n * n }, (_, i) => { const [x, y] = xy(i); return sol.includes(i) ? <rect key={i} data-i={i} x={x - c / 2 + 2} y={y - c / 2 + 2} width={c - 4} height={c - 4} rx="7" fill={cam.includes(i) ? '#D9C2F5' : '#FFF9EC'} /> : <g key={i} transform={`translate(${x} ${y}) scale(${c / 60})`}><path d="M-12 4H12L8 22H-8Z" fill="#B8683F" />{[0, 60, 120, 180, 240, 300].map(a => <ellipse key={a} cy="-17" rx="5" ry="8" fill="#F6C93F" transform={`translate(0 -6) rotate(${a}) translate(0 6)`} />)}<circle cy="-6" r="6" fill="#5A2E18" /></g> })}
      <polyline points={cam.map(i => xy(i).join()).join(' ')} fill="none" stroke="#6B3FB0" strokeWidth={c * .26} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={xy(sol[0])[0]} cy={xy(sol[0])[1]} r={c * .24} fill="#33205A" /><circle cx={xy(cam[cam.length - 1])[0]} cy={xy(cam[cam.length - 1])[1]} r={c * .2} fill="#EDB93A" />
    </svg>
    <p className="pi-m" role="status">{cam.length === sol.length ? 'Completo' : `Te faltan ${sol.length - cam.length} casillas`}</p>
    <div className="pi-p"><button onClick={() => setCam([sol[0]])}>Volver a empezar</button><Ayuda da={() => { const k = igual < 0 ? cam.length : igual; setCam(sol.slice(0, Math.min(sol.length - 1, k + 3))) }} /></div>
  </>
}

export function Frascos({ nv, sigue }: P) {
  const [ini] = useState(() => frascos(5 + nv)), [h, setH] = useState([ini]), [s, setS] = useState(-1), [ay, setAy] = useState<number[]>([]), [di, setDi] = useState('Solo cae sobre su mismo color o en un frasco vacío')
  const f = h[h.length - 1]
  const toca = (i: number) => {
    if (listos(f)) return
    vibra(8); setAy([])
    if (s < 0) { if (f[i].length) setS(i); return }
    const q = vierte(f, s, i); setS(q || s === i || !f[i].length ? -1 : i)
    if (!q) return
    setH([...h, q]); setDi(''); if (listos(q)) { vibra([20, 40, 60]); setDi('Cada una con las suyas'); setTimeout(sigue, 700) }
  }
  return <>
    <div className="fr">{f.map((q, i) => <button key={i} className={`${s === i ? 'se' : ''}${ay.includes(i) ? ' ay' : ''}`} onClick={() => toca(i)} aria-label={`Frasco ${i + 1}: ${q.length ? q.map(c => COSAS[c] ?? 'celeste').join(', ') : 'vacío'}`}>{Array.from({ length: CABEN }, (_, k) => q[k] === undefined ? <i key={k} /> : <i key={k} style={{ background: TONO[q[k]] }} />)}</button>)}</div>
    <p className="pi-m" role="status">{di}</p>
    <div className="pi-p"><button disabled={h.length < 2} onClick={() => { setH(h.slice(0, -1)); setS(-1); setAy([]) }}>Deshacer</button><Ayuda da={() => { const r = resuelveFrascos(f); setS(-1); if (r?.length) { setAy(r[0]); setDi('Pasa de un frasco marcado al otro') } else { setH([ini]); setDi('Por ahí ya no salía. Empieza de nuevo') } }} /></div>
  </>
}

const Regalo = ({ c }: { c: number }) => <svg viewBox="0 0 40 44" aria-hidden="true"><path d="M5 18H35V41H5Z" fill={TONO[c]} /><path d="M2 11H38V19H2Z" fill={TONO[c]} /><path d="M2 17H38V19H2Z" fill="#33205A" opacity=".25" /><path d="M17 11H23V41H17Z" fill="#FFF6E2" /><path d="M20 11C10 9 8 1 14 2S20 11 20 11S20 1 26 2S30 9 20 11Z" fill="#FFF6E2" stroke="#33205A" strokeWidth="1.300" /></svg>
export function Fila({ nv, sigue }: P) {
  const { sol, c } = FILAS[nv]
  const [o, setO] = useState(() => [...sol.keys()]), [s, setS] = useState(-1), [di, setDi] = useState('Toca dos cajas para cambiarlas de puesto')
  const cambia = (i: number, j: number) => { const q = [...o];[q[i], q[j]] = [q[j], q[i]]; setO(q); setS(-1) }
  const toca = (i: number) => { vibra(8); if (s < 0) setS(i); else cambia(s, i) }
  const revisa = () => { const b = c.filter(x => cumple(x, o)).length; if (b === c.length) { vibra([20, 40, 60]); setDi('Todas en su puesto'); setTimeout(sigue, 700) } else { vibra([20, 40, 20]); setDi(`Se cumplen ${b} de ${c.length}`) } }
  return <>
    <div className="fi-c">{o.map((x, i) => <button key={x} className={s === i ? 'se' : ''} onClick={() => toca(i)} aria-label={`Puesto ${i + 1}, caja ${COSAS[x]}`}><Regalo c={x} /><small>{COSAS[x]}</small></button>)}</div>
    <ul className="fi-l">{c.map((x, i) => <li key={i}>{dice(x)}</li>)}</ul>
    <p className="pi-m" role="status">{di}</p>
    <div className="pi-p"><button className="go" onClick={revisa}>Revisar</button></div>
    <div className="pi-p"><Ayuda da={() => { const i = sol.findIndex((x, j) => o[j] !== x); if (i >= 0) { cambia(i, o.indexOf(sol[i])); setDi(`La ${COSAS[sol[i]]} va ahí, en el puesto ${i + 1}`) } }} /></div>
  </>
}

const Dibujo = () => <><path d="M0 0H300V300H0Z" fill="#33206E" /><circle cx="240" cy="52" r="26" fill="#FFF3CF" /><circle cx="229" cy="46" r="23" fill="#33206E" />{[[30, 40], [92, 22], [160, 58], [272, 128], [22, 130], [60, 88]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.500" fill="#FFE9A6" />)}<path d="M0 236Q80 200 160 232T300 222V300H0Z" fill="#3F7D4C" /><path d="M150 160Q142 230 154 300" stroke="#6FB06A" strokeWidth="11" fill="none" /><path d="M148 246Q96 214 74 244Q110 276 148 246ZM150 262Q200 226 228 254Q190 290 150 262Z" fill="#6FB06A" />{Array.from({ length: 16 }, (_, i) => <ellipse key={i} cx="150" cy="82" rx="13" ry="33" fill={i % 2 ? '#F2B632' : '#FFD95A'} transform={`rotate(${i * 22.5} 150 138)`} />)}<circle cx="150" cy="138" r="34" fill="#5A2E18" /><circle cx="150" cy="138" r="20" fill="#7A4326" /></>
export function Rompe({ nv, sigue }: P) {
  const [t, setT] = useState(ROMPE[nv]), [k, setK] = useState(0), [ay, setAy] = useState(-1), ok = t.every((v, i) => v === (i + 1) % 9)
  const toca = (i: number) => { if (ok || !junto(i, t.indexOf(0))) return; vibra(8); const q = corre(t, i); setT(q); setK(k + 1); setAy(-1); if (q.every((v, j) => v === (j + 1) % 9)) { vibra([20, 40, 60]); setTimeout(sigue, 1100) } }
  return <>
    <div className="ro">{t.map((v, i) => { const q = v || 9, x = (q - 1) % 3, y = (q - 1) / 3 | 0; return <button key={v} style={{ transform: `translate(${i % 3 * 100}%,${(i / 3 | 0) * 100}%)` }} className={`${v || ok ? '' : 'va'}${ay === i ? ' ay' : ''}`} onClick={() => toca(i)} disabled={!v} aria-label={v ? `Pieza ${v}, en el puesto ${i + 1}` : 'Hueco'}><svg viewBox={`${x * 100} ${y * 100} 100 100`} aria-hidden="true"><Dibujo /></svg>{!!v && !ok && <small>{v}</small>}</button> })}</div>
    <p className="pi-m" role="status">{ok ? 'Quedó' : ay >= 0 ? 'Mueve la que está marcada' : `Llevas ${k}. Se puede en ${[12, 18, 24][nv]}`}</p>
    <div className="pi-p"><button onClick={() => { setT(ROMPE[nv]); setK(0); setAy(-1) }}>Volver a empezar</button><Ayuda da={() => { const r = arma(t); if (r.length) setAy(r[0]) }} /></div>
  </>
}
