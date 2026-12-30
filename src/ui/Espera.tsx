import { useEffect, useRef, useState } from 'react'
import { abiertas, encendidos, enEspera, faltan, NO, partes, PISTAS, titulo } from '../logic/espera'
import { Pista } from './Pista'
import '../styles/espera.css'

const PREVIA = new URLSearchParams(location.search).has('espera')
const BOMB = Array.from({ length: 24 }, (_, i) => { const a = Math.PI * (.5 + (i + .5) / 12); return [195 + Math.cos(a) * 177, 402 + Math.sin(a) * 172] })
const ESTR = Array.from({ length: 70 }, (_, i) => [(i * .618034 % 1) * 390, (i * .6486 % 1) * 844, .5 + (i * 7 % 5) * .3])

const guardadas = (): number[] => { try { const v = JSON.parse(localStorage.getItem('esp:ganadas') || '[]'); return Array.isArray(v) ? v : [] } catch { return [] } }

/** Todo el día: algo viene en camino. Se puede cerrar para usar la app y queda como tarjeta. */
export function Espera({ who }: { who: string }) {
  const previa = PREVIA && who === 'j'
  const [now, setNow] = useState(Date.now)
  const [abierta, setAbierta] = useState(true)
  const [k, setK] = useState(-1)
  const [esc, setEsc] = useState(1)
  const [leidas, setLeidas] = useState<number[]>(() => previa ? [] : guardadas())
  const [pista, setPista] = useState(-1)
  const caja = useRef<HTMLDivElement>(null), tapa = useRef<SVGGElement>(null)
  const activa = previa || (who === 's' && enEspera(now))
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), activa ? 250 : 5000); return () => clearInterval(id) }, [activa])
  useEffect(() => { const f = () => setEsc(Math.min(innerWidth / 390, innerHeight / 844, 1.25)); f(); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  const tapada = activa && abierta
  useEffect(() => { if (!tapada) return; const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; caja.current?.focus({ preventScroll: true }); return () => { document.body.style.overflow = o } }, [tapada])
  if (!activa) return null
  const seg = faltan(now, previa), p = partes(seg), on = encendidos(seg), hay = previa ? PISTAS.length : abiertas(seg)
  const nueva = PISTAS.some((_, i) => i < hay && !leidas.includes(i))
  if (!abierta) return <button className="esp-mini" onClick={() => setAbierta(true)} aria-label="Ver la cuenta regresiva"><span aria-hidden="true">🎁</span><b>{nueva ? 'Hay una pista' : p.join(':')}</b></button>
  const gana = (i: number) => {
    if (leidas.includes(i)) return
    const l = [...leidas, i]; setLeidas(l)
    if (!previa) try { localStorage.setItem('esp:ganadas', JSON.stringify(l)) } catch { /* sin espacio */ }
  }
  const toca = () => {
    setK(k + 1); navigator.vibrate?.([12, 40, 12])
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) tapa.current?.animate([{ transform: 'none' }, { transform: 'translateY(-9px) rotate(-3deg)' }, { transform: 'translateY(-5px) rotate(3deg)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' })
  }
  return (
    <div ref={caja} tabIndex={-1} className="esp" role="dialog" aria-modal="true" aria-label="Cuenta regresiva">
      <div className="esp-m" style={{ transform: `translate(-50%,-50%) scale(${esc})` }}>
        <svg className="esp-f" viewBox="0 0 390 844" aria-hidden="true">
          {ESTR.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#FFF3CF" className="esp-e" style={{ animationDelay: `${-i * .37}s` }} />)}
          <polygon points={BOMB.map(b => b.join()).join(' ')} fill="none" stroke="#4A3486" strokeWidth="2.5" />
          {BOMB.map(([x, y], i) => <g key={i}>{i <= on && <circle cx={x} cy={y} r="17" fill="#FFD977" className={i === on ? 'esp-s' : 'esp-h'} />}<circle cx={x} cy={y} r="6" fill={i < on ? '#FFE9A6' : i === on ? '#C9A25E' : '#3A2872'} /></g>)}
        </svg>
        <h2>{titulo(seg)}</h2>
        <p className="esp-ho">Se abre hoy a las 12 de la noche</p>
        <div className="esp-pis" role="group" aria-label="Pistas">
          {PISTAS.map(({ h }, i) => <button key={h} disabled={i >= hay} className={i >= hay ? '' : leidas.includes(i) ? 'ya' : 'nu'} onClick={() => { setPista(i); navigator.vibrate?.(15) }} aria-label={i < hay ? `Abrir la pista de las ${h}` : `La pista de las ${h} todavía no se abre`}>{h}</button>)}
        </div>
        <button className="esp-c" onClick={toca} aria-label="Una caja cerrada. Todavía no se puede abrir">
          <svg viewBox="0 0 240 290" aria-hidden="true">
            <defs><linearGradient id="espg"><stop stopColor="#6B3FB0" /><stop offset=".5" stopColor="#8450C4" /><stop offset="1" stopColor="#5E34A0" /></linearGradient></defs>
            <ellipse cx="120" cy="276" rx="104" ry="12" fill="#070320" opacity=".5" />
            <path d="M26 128H214L206 274H34Z" fill="url(#espg)" /><path d="M103 128H137L136 274H104Z" fill="#F6C93F" />
            <path className="esp-r" d="M20 124H220" stroke="#FFF6CF" strokeWidth="7" strokeLinecap="round" />
            <g ref={tapa} className="esp-t">
              <path d="M14 84H226V122H14Z" fill="#9462D4" /><path d="M14 112H226V122H14Z" fill="#6B3FB0" /><path d="M101 84H139V122H101Z" fill="#FFD95A" />
              <path d="M120 84C82 78 48 62 58 38C70 16 108 44 120 84C132 44 170 16 182 38C192 62 158 78 120 84Z" fill="#F6C93F" />
              <path d="M118 80C98 72 72 62 74 46C82 38 106 58 118 80ZM122 80C142 72 168 62 166 46C158 38 134 58 122 80Z" fill="#D9A22B" />
              <g transform="translate(120 82)">{Array.from({ length: 10 }, (_, i) => <ellipse key={i} cy="-14" rx="6" ry="11" fill="#FFD95A" transform={`rotate(${i * 36})`} />)}<circle r="10" fill="#5A2E18" /></g>
            </g>
            <g transform="translate(120 190)"><path d="M-15 -10V-24A15 15 0 0 1 15 -24V-10" fill="none" stroke="#FFF3CF" strokeWidth="7" /><rect x="-25" y="-12" width="50" height="42" rx="9" fill="#FFF3CF" /><circle cy="6" r="6" fill="#5E34A0" /><path d="M0 8V20" stroke="#5E34A0" strokeWidth="5" strokeLinecap="round" /></g>
          </svg>
        </button>
        <div className="esp-n" role="timer">{['horas', 'minutos', 'segundos'].map((n, i) => <span key={n}><b>{p[i]}</b>{n}</span>)}</div>
        <p className="esp-p" aria-live="polite">{k < 0 ? 'Tiene tu nombre, pero todavía no puedes abrirlo' : NO[k % NO.length]}</p>
        {pista >= 0 && <Pista key={pista} i={pista} ganadas={leidas} previa={previa} gana={() => gana(pista)} cierra={() => setPista(-1)} />}
        <button className="esp-x" onClick={() => setAbierta(false)}>Seguir a la app</button>
      </div>
    </div>
  )
}
