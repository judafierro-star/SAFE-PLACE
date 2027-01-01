import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { PISTAS } from '../logic/espera'
import { abreCaja } from './Caja'
import { Pista } from './Pista'
import '../styles/espera.css'

const BOMB = Array.from({ length: 24 }, (_, i) => { const a = Math.PI * (.5 + (i + .5) / 12); return [195 + Math.cos(a) * 177, 402 + Math.sin(a) * 172] })
const ESTR = Array.from({ length: 70 }, (_, i) => [(i * .618034 % 1) * 390, (i * .6486 % 1) * 844, .5 + (i * 7 % 5) * .3])

const guardadas = (): number[] => { try { const v = JSON.parse(localStorage.getItem('esp:ganadas') || '[]'); return Array.isArray(v) ? v : [] } catch { return [] } }

/** Casilla fija en Más: guarda lo de ese día para volver cuando se quiera. */
export function Cumple() {
  const [ver, setVer] = useState(false)
  return <>
    <button className="caja-t" onClick={() => setVer(true)}><span aria-hidden="true">🌻</span><span style={{ fontSize: 'inherit' }}><b>Tus 18</b>Tu regalo y las diez pistas</span></button>
    {ver && createPortal(<Sala cierra={() => setVer(false)} />, document.body)}
  </>
}

function Sala({ cierra }: { cierra: () => void }) {
  const [leidas, setLeidas] = useState<number[]>(guardadas), [pista, setPista] = useState(-1), [esc, setEsc] = useState(1)
  const caja = useRef<HTMLDivElement>(null)
  useEffect(() => { const f = () => setEsc(Math.min(innerWidth / 390, innerHeight / 844, 1.25)); f(); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; caja.current?.focus({ preventScroll: true }); return () => { document.body.style.overflow = o } }, [])
  const gana = (i: number) => {
    if (leidas.includes(i)) return
    const l = [...leidas, i]; setLeidas(l)
    try { localStorage.setItem('esp:ganadas', JSON.stringify(l)) } catch { /* sin espacio */ }
  }
  return (
    <div ref={caja} tabIndex={-1} className="esp" role="dialog" aria-modal="true" aria-label="Tus 18" onKeyDown={e => { if (e.key === 'Escape') { if (pista >= 0) setPista(-1); else cierra() } }}>
      <div className="esp-m" style={{ transform: `translate(-50%,-50%) scale(${esc})` }}>
        <svg className="esp-f" viewBox="0 0 390 844" aria-hidden="true">
          {ESTR.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#FFF3CF" className="esp-e" style={{ animationDelay: `${-i * .37}s` }} />)}
          <polygon points={BOMB.map(b => b.join()).join(' ')} fill="none" stroke="#4A3486" strokeWidth="2.5" />
          {BOMB.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="17" fill="#FFD977" className="esp-h" /><circle cx={x} cy={y} r="6" fill="#FFE9A6" /></g>)}
        </svg>
        <h2>Tus 18</h2>
        <p className="esp-ho" style={{ top: 64 }}>Toca la caja para abrir tu regalo</p>
        <button className="esp-c" style={{ top: 210 }} onClick={() => { cierra(); abreCaja() }} aria-label="Abrir tu regalo">
          <svg viewBox="0 0 240 290" aria-hidden="true">
            <defs><linearGradient id="espg"><stop stopColor="#6B3FB0" /><stop offset=".5" stopColor="#8450C4" /><stop offset="1" stopColor="#5E34A0" /></linearGradient></defs>
            <ellipse cx="120" cy="276" rx="104" ry="12" fill="#070320" opacity=".5" />
            <path d="M26 128H214L206 274H34Z" fill="url(#espg)" /><path d="M103 128H137L136 274H104Z" fill="#F6C93F" />
            <path className="esp-r" d="M20 124H220" stroke="#FFF6CF" strokeWidth="7" strokeLinecap="round" />
            <g className="esp-t">
              <path d="M14 84H226V122H14Z" fill="#9462D4" /><path d="M14 112H226V122H14Z" fill="#6B3FB0" /><path d="M101 84H139V122H101Z" fill="#FFD95A" />
              <path d="M120 84C82 78 48 62 58 38C70 16 108 44 120 84C132 44 170 16 182 38C192 62 158 78 120 84Z" fill="#F6C93F" />
              <path d="M118 80C98 72 72 62 74 46C82 38 106 58 118 80ZM122 80C142 72 168 62 166 46C158 38 134 58 122 80Z" fill="#D9A22B" />
              <g transform="translate(120 82)">{Array.from({ length: 10 }, (_, i) => <ellipse key={i} cy="-14" rx="6" ry="11" fill="#FFD95A" transform={`rotate(${i * 36})`} />)}<circle r="10" fill="#5A2E18" /></g>
            </g>
          </svg>
        </button>
        <p className="esp-ho" style={{ top: 612 }}>{leidas.length ? `Las pistas. Llevas ${leidas.length} de ${PISTAS.length}` : 'Las pistas de ese día'}</p>
        <div className="esp-pis" style={{ top: 648 }} role="group" aria-label="Pistas">
          {PISTAS.map(({ h, n }, i) => <button key={h} className={leidas.includes(i) ? 'ya' : ''} style={{ height: 46, fontSize: 21 }} onClick={() => setPista(i)} aria-label={`Pista ${i + 1}: ${n}`}>{i + 1}</button>)}
        </div>
        {pista >= 0 && <Pista key={pista} i={pista} ganadas={leidas} previa={false} gana={() => gana(pista)} cierra={() => setPista(-1)} />}
        <button className="esp-x" onClick={cierra}>Volver a la app</button>
      </div>
    </div>
  )
}
