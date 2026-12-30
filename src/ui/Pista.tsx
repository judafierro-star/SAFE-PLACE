import { useEffect, useRef, useState } from 'react'
import { PISTAS } from '../logic/espera'
import { busca, CASI, cifra, CIFRADAS, compara, desliza, mezcla, PALABRA, ruta, RUTAS, toca, type Dir } from '../logic/pistas'

const vibra = (n: number | number[]) => { navigator.vibrate?.(n) }
const ESPERA = 40
interface P { sigue: () => void }

let ac: AudioContext | null = null
const nota = (f: number, d = .3) => { try { ac ??= new AudioContext(); void ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(); o.stop(t + d) } catch { /* sin sonido */ } }

/** Ayuda que se recarga: así es difícil, pero nadie se queda trancado. */
function Ayuda({ da }: { da: () => void }) {
  const [s, setS] = useState(ESPERA)
  useEffect(() => { if (s <= 0) return; const id = setTimeout(() => setS(s - 1), 1000); return () => clearTimeout(id) }, [s])
  return <button disabled={s > 0} onClick={() => { da(); setS(ESPERA) }}>{s > 0 ? `Ayuda en ${s} s` : 'Dame una ayuda'}</button>
}
const Nivel = ({ n, de }: { n: number; de: number }) => <div className="pi-ni">{Array.from({ length: de }, (_, i) => <i key={i} className={i < n ? 'ok' : ''} />)}<span>Nivel {n + 1} de {de}</span></div>

function Cifra({ nv, sigue }: P & { nv: number }) {
  const { t, da } = CIFRADAS[nv], num = cifra(t), letras = Object.keys(num)
  const ini = Object.fromEntries([...da].map(c => [num[c], c]))
  const [fijas, setFijas] = useState<Record<number, string>>(ini), [m, setM] = useState<Record<number, string>>(ini)
  const [sel, setSel] = useState(0), [dice, setDice] = useState('')
  const pon = (nm: Record<number, string>) => {
    setM(nm); setDice('')
    if (letras.some(c => !nm[num[c]])) return
    const e = letras.filter(c => nm[num[c]] !== c).length
    if (e) { vibra([20, 40, 20]); setDice(e === 1 ? 'Ya casi: hay un número con la letra que no es' : `Hay ${e} números con la letra que no es`) } else sigue()
  }
  const tecla = (c: string) => { if (!sel || fijas[sel]) return; vibra(8); pon({ ...Object.fromEntries(Object.entries(m).filter(([k, v]) => v !== c || fijas[+k])), [sel]: c }) }
  const ayuda = () => {
    const c = letras.find(x => m[num[x]] !== x); if (!c) return
    const k = num[c], f = { ...fijas, [k]: c }
    setFijas(f); pon({ ...Object.fromEntries(Object.entries(m).filter(([q, v]) => v !== c || +q === k)), [k]: c })
  }
  return <>
    <div className="ci">{t.split(' ').map((w, i) => <div key={i}>{[...w].map((c, j) => { const k = num[c]; return <button key={j} className={fijas[k] ? 'da' : sel === k ? 'se' : ''} onClick={() => setSel(k)} aria-label={`Número ${k}, ${m[k] || 'sin letra'}`}>{m[k] || '\u00a0'}<small>{k}</small></button> })}</div>)}</div>
    <div className="te">{[...'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'].map(c => <button key={c} className={Object.values(m).includes(c) ? 'us' : ''} disabled={Object.values(fijas).includes(c)} onClick={() => tecla(c)}>{c}</button>)}</div>
    <p className="pi-m" role="status">{dice || (sel ? '' : 'Empieza por el número que más se repite')}</p>
    <div className="pi-p"><Ayuda da={ayuda} /></div>
  </>
}

const LUZ = [['#FF6B8A', 392, 'roja'], ['#FFD35C', 440, 'amarilla'], ['#6FD0A0', 523, 'verde'], ['#7DB8FF', 587, 'azul'], ['#C79BFF', 659, 'morada'], ['#FFA25C', 784, 'naranja']] as const
function Luces({ nv, sigue }: P & { nv: number }) {
  const largo = [5, 7, 9][nv], ms = [560, 470, 390][nv]
  const nueva = () => { const a: number[] = []; while (a.length < largo) { const x = Math.random() * 6 | 0; if (x !== a[a.length - 1]) a.push(x) } return a }
  const [sec, setSec] = useState(nueva), [on, setOn] = useState(-1), [k, setK] = useState(-1), [ronda, setRonda] = useState(0), [dice, setDice] = useState('')
  const ids = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => {
    if (!ronda) return
    const l = sec.flatMap((x, i) => [setTimeout(() => { setOn(x); nota(LUZ[x][1]) }, 600 + i * ms), setTimeout(() => setOn(-1), 600 + i * ms + ms * .65)])
    l.push(setTimeout(() => { setK(0); setDice('Te toca') }, 600 + sec.length * ms)); ids.current = l
    return () => l.forEach(clearTimeout)
  }, [ronda, sec, ms])
  const da = (x: number) => {
    if (k < 0) return
    nota(LUZ[x][1]); setOn(x); setTimeout(() => setOn(o => o === x ? -1 : o), 170)
    if (sec[k] !== x) { vibra([30, 50, 30]); setK(-1); setDice(`Era la ${LUZ[sec[k]][2]}. Va otra distinta`); ids.current.push(setTimeout(() => { setSec(nueva()); setRonda(r => r + 1) }, 1500)); return }
    vibra(8)
    if (k + 1 === sec.length) { setK(-1); setDice('Eso'); setTimeout(sigue, 500) } else { setK(k + 1); setDice(`${k + 1} de ${sec.length}`) }
  }
  return <>
    <div className="lu">{LUZ.map(([c, , n], i) => <button key={n} className={on === i ? 'on' : ''} style={{ '--c': c } as React.CSSProperties} onClick={() => da(i)} aria-label={`Luz ${n}`} />)}</div>
    <p className="pi-m" role="status">{ronda ? dice || 'Mira bien' : `Son ${largo} luces seguidas`}</p>
    <div className="pi-p">{ronda ? <button disabled={k < 0} onClick={() => { setK(-1); setDice('Mira bien'); setRonda(ronda + 1) }}>Verla otra vez</button> : <button className="go" style={{ textDecoration: 'none', color: '#FFF6E2' }} onClick={() => setRonda(1)}>Empezar</button>}</div>
  </>
}

const FLE: [Dir, string, number][] = [['l', 'Izquierda', 180], ['u', 'Arriba', 270], ['d', 'Abajo', 90], ['r', 'Derecha', 0]]
function Velero({ nv, sigue }: P & { nv: number }) {
  const m = RUTAS[nv], w = m[0].length, ini = busca(m, 'V'), c = 330 / w
  const [p, setP] = useState(ini), [n, setN] = useState(0), [ay, setAy] = useState<Dir | ''>(''), fin = busca(m, 'F')
  const de = useRef<[number, number] | null>(null)
  const ve = (d: Dir) => { if (p === fin) return; const q = desliza(m, p, d); setAy(''); if (q === p) { vibra(20); return } vibra(8); setP(q); setN(n + 1); if (q === fin) setTimeout(sigue, 650) }
  const suelta = (e: React.PointerEvent) => { const a = de.current; de.current = null; if (!a) return; const x = e.clientX - a[0], y = e.clientY - a[1]; if (Math.max(Math.abs(x), Math.abs(y)) > 16) ve(Math.abs(x) > Math.abs(y) ? x > 0 ? 'r' : 'l' : y > 0 ? 'd' : 'u') }
  const xy = (i: number) => `translate(${(i % w + .5) * c} ${((i / w | 0) + .5) * c}) scale(${c / 40})`
  return <>
    <svg className="ve" viewBox="0 0 330 330" role="img" aria-label="Mapa del lago con rocas, un velero y un faro" onPointerDown={e => { de.current = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerUp={suelta} onPointerCancel={() => { de.current = null }}>
      {[...m.join('')].map((_, i) => (i % w + (i / w | 0)) % 2 ? <rect key={i} x={i % w * c} y={(i / w | 0) * c} width={c} height={c} fill="#3A7DB8" /> : null)}
      {[...m.join('')].map((ch, i) => ch === '#' ? <g key={i} transform={xy(i)}><path d="M-17 13L-13 -5L-3 -14L9 -11L17 3L15 13Z" fill="#6E6A86" /><path d="M-13 -5L-3 -14L9 -11L0 -2Z" fill="#9C97B4" /></g> : ch === 'F' ? <g key={i} transform={xy(i)}><circle r="19" fill="#FFE08A" opacity=".45" /><path d="M-7 15L-4 -8H4L7 15Z" fill="#fff" /><path d="M-6 7H6L5 0H-5Z" fill="#E2506E" /><path d="M-6 -8L0 -17L6 -8Z" fill="#E2506E" /></g> : null)}
      <g className="bo" style={{ transform: `translate(${(p % w + .5) * c}px,${((p / w | 0) + .5) * c}px) scale(${c / 40})` }}><path d="M-15 6H15L9 15H-9Z" fill="#8A4F2E" /><path d="M-1 4V-17L-13 4Z" fill="#FFF3CF" /><path d="M2 4V-14L12 4Z" fill="#B98AF0" /></g>
    </svg>
    <div className="fl">{FLE.map(([d, t, g]) => <button key={d} className={ay === d ? 'ay' : ''} onClick={() => ve(d)} aria-label={t}><svg width="26" height="26" viewBox="-13 -13 26 26" aria-hidden="true"><path d="M-9 0H8M1 -7L8 0L1 7" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" transform={`rotate(${g})`} /></svg></button>)}</div>
    <p className="pi-m" role="status">{p === fin ? 'Llegaste' : ay ? 'Prueba por ahí' : `Llevas ${n}. Se puede en ${ruta(m, ini)!.length}`}</p>
    <div className="pi-p"><button onClick={() => { setP(ini); setN(0); setAy('') }}>Volver a empezar</button><Ayuda da={() => { const r = ruta(m, p); if (r?.length) setAy(r[0]); else { setP(ini); setN(0) } }} /></div>
  </>
}

function Candado({ nv, sigue }: P & { nv: number }) {
  const largo = 3 + nv, nueva = () => mezcla([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, largo)
  const [cl, setCl] = useState(nueva), [l, setL] = useState<number[][]>([]), [v, setV] = useState<number[]>([]), [fi, setFi] = useState<number[]>([]), [dice, setDice] = useState('')
  const prueba = () => {
    const [b] = compara(cl, v), q = [...l, v]; setV([])
    if (b === largo) { vibra([20, 40, 60]); setL(q); setDice('Abrió'); setTimeout(sigue, 700); return }
    vibra(15)
    if (q.length === 7) { setDice(`Era ${cl.join('')}. Se trabó y cambió de clave`); setCl(nueva()); setL([]); setFi([]) } else { setL(q); setDice(`Te quedan ${7 - q.length} intentos`) }
  }
  return <>
    <div className="cn">{l.map((x, i) => { const [b, o] = compara(cl, x); return <div key={i}>{x.map((d, j) => <b key={j}>{d}</b>)}<span>{b || o ? `${b} en su sitio, ${o} en otro` : 'Ninguno está'}</span></div> })}
      <div className="va">{cl.map((d, i) => <b key={i} className={v[i] === undefined && fi.includes(i) ? 'fi' : ''}>{v[i] ?? (fi.includes(i) ? d : '')}</b>)}<span /></div></div>
    <div className="nu2">{[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(d => <button key={d} disabled={v.includes(d) || v.length === largo} onClick={() => { vibra(8); setV([...v, d]) }}>{d}</button>)}</div>
    <p className="pi-m" role="status">{dice || 'Tienes 7 intentos'}</p>
    <button className="go" disabled={v.length < largo} onClick={prueba}>Probar</button>
    <div className="pi-p"><button disabled={!v.length} onClick={() => setV(v.slice(0, -1))}>Borrar</button><Ayuda da={() => { const i = cl.findIndex((_, j) => !fi.includes(j)); if (i >= 0) { setFi([...fi, i]); setV([]) } }} /></div>
  </>
}

function Casa({ nv, sigue }: P & { nv: number }) {
  const n = 3 + nv
  const [{ ini, sol0 }] = useState(() => { const sol0 = mezcla(Array.from({ length: n * n }, (_, i) => i)).slice(0, [4, 6, 9][nv]); return { sol0, ini: sol0.reduce((l, i) => toca(n, l, i), Array<boolean>(n * n).fill(false)) } })
  const [l, setL] = useState(ini), [sol, setSol] = useState(sol0), [ay, setAy] = useState(-1), [k, setK] = useState(0)
  const da = (i: number) => {
    if (!l.some(Boolean)) return
    const q = toca(n, l, i); vibra(8); setL(q); setAy(-1); setK(k + 1); setSol(sol.includes(i) ? sol.filter(x => x !== i) : [...sol, i])
    if (!q.some(Boolean)) setTimeout(sigue, 600)
  }
  return <>
    <div className="ca" style={{ gridTemplateColumns: `repeat(${n},1fr)` }}>{l.map((x, i) => <button key={i} className={`${x ? 'on' : ''}${ay === i ? ' ay' : ''}`} onClick={() => da(i)} aria-label={`Ventana ${i + 1}, ${x ? 'prendida' : 'apagada'}`} />)}</div>
    <p className="pi-m" role="status">{l.some(Boolean) ? ay >= 0 ? 'Toca la que está marcada' : `Llevas ${k}. Se puede en ${sol0.length}` : 'Todo a oscuras'}</p>
    <div className="pi-p"><button onClick={() => { setL(ini); setSol(sol0); setK(0); setAy(-1) }}>Volver a empezar</button><Ayuda da={() => { if (sol.length) setAy(sol[0]) }} /></div>
  </>
}

/** Con las cinco letras se arma la última palabra. */
function Palabra() {
  const [l, setL] = useState(() => PISTAS.map(p => p.letra)), [s, setS] = useState(-1), w = l.join('')
  const t = (i: number) => { vibra(8); if (s < 0) { setS(i); return } const q = [...l];[q[s], q[i]] = [q[i], q[s]]; setL(q); setS(-1) }
  const ok = w === PALABRA
  return <>
    <div className="le">{l.map((c, i) => <button key={i} disabled={ok} className={`ok${s === i ? ' se' : ''}`} onClick={() => t(i)}>{c}</button>)}</div>
    <p className="pi-m" role="status">{ok ? 'Eso. Unas se soplan y otras te llevan. Esta noche hay de las dos' : CASI[w] || 'Ya tienes las cinco. Toca dos letras para cambiarlas de puesto y arma la palabra'}</p>
  </>
}

const JUEGO = { cifra: Cifra, luces: Luces, velero: Velero, candado: Candado, casa: Casa }, NIV = { cifra: 2, luces: 3, velero: 3, candado: 2, casa: 3 }

export function Pista({ i, ganadas, previa, gana, cierra }: { i: number; ganadas: number[]; previa: boolean; gana: () => void; cierra: () => void }) {
  const { h, tipo, n, regla, t, letra } = PISTAS[i], de = NIV[tipo], J = JUEGO[tipo], clave = `esp:nivel${i}`
  const [nv, setNv] = useState(() => { if (ganadas.includes(i)) return de; try { return previa ? 0 : Math.min(de - 1, Number(localStorage.getItem(clave)) || 0) } catch { return 0 } })
  const sigue = () => { const q = nv + 1; setNv(q); vibra([20, 40, 60]); if (q >= de) gana(); else if (!previa) try { localStorage.setItem(clave, String(q)) } catch { /* sin espacio */ } }
  const fin = nv >= de, tengo = PISTAS.map((_, j) => ganadas.includes(j) || (fin && j === i))
  return (
    <div className="esp-hoja" role="group" aria-label={`Pista de las ${h}`}>
      <div className="pi">
        <h3>{fin ? 'Te la ganaste' : n}</h3>
        {fin ? <>
          <p className="pr">{t}</p>
          {tengo.every(Boolean) ? <Palabra /> : <><div className="le" aria-label={`Ganaste la letra ${letra}`}>{PISTAS.map((p, j) => <i key={j} className={tengo[j] ? 'ok' : ''}>{tengo[j] ? p.letra : '?'}</i>)}</div><p className="pi-m">Guarda las letras. Con las cinco se arma una palabra</p></>}
        </> : <><p>{regla}</p><Nivel n={nv} de={de} /><J key={nv} nv={nv} sigue={sigue} /></>}
        <div className="pi-p">{fin && <button onClick={() => setNv(0)}>Jugar otra vez</button>}{previa && !fin && <button onClick={sigue}>Saltar nivel</button>}<button onClick={cierra}>{fin ? 'Guardar la pista' : 'Seguir después'}</button></div>
      </div>
    </div>
  )
}
