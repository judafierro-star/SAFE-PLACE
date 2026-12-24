import { useEffect, useMemo, useRef, useState } from 'react'
import { ageLabel, ageOptions, byTime, chapters, dayLabel, hourLabel, youtubeId, type Card, type Door, type Meta, type Pic } from '../../logic/regalo'
import { Flor } from './Flor'
import { Raspar } from './Raspar'
import '../../styles/regalo.css'

export interface Source {
  meta: Meta
  card: (id: string) => Promise<Card>
  pic: (id: string) => Promise<string>
  /** Desfase respecto a la hora real (vista previa). */
  now: () => number
  seen: Set<string>; used: Set<string>
  log: (kind: 'visto' | 'mensaje' | 'cupon', c: Card, text?: string) => void
}

const wait = (ms: number) => {
  const m = Math.max(1, Math.ceil(ms / 60e3)), h = Math.floor(m / 60)
  return h >= 24 ? `faltan ${Math.floor(h / 24)} días` : h ? `en ${h} h ${m % 60} min` : `en ${m} min`
}

export function Calendario({ src, onClose }: { src: Source; onClose: () => void }) {
  const [, tick] = useState(0)
  useEffect(() => { const t = setInterval(() => tick(n => n + 1), 5000); return () => clearInterval(t) }, [])
  const [open, setOpen] = useState<{ c: Card; again: boolean } | null>(null)
  const [busy, setBusy] = useState(''), [msg, setMsg] = useState('')
  const cards = useMemo(() => src.meta.cards.filter(c => !c.secret).sort(byTime), [src.meta])
  const secret = src.meta.cards.find(c => c.secret)
  const now = src.now(), petals = cards.map(c => src.seen.has(c.id)), lit = petals.filter(Boolean).length
  const full = cards.length > 0 && lit === cards.length
  const next = cards.find(c => c.at > now)

  const tap = async (d: Door) => {
    setMsg('')
    if (d.at > src.now()) { setMsg(`Todavía no 🤫 Se abre ${hourLabel(d.at, src.meta.off)}`); return }
    setBusy(d.id)
    try { const c = await src.card(d.id), again = src.seen.has(d.id); setOpen({ c, again }); if (!again) src.log('visto', c) }
    catch { setMsg('No abrió. Revisa el internet y tócala otra vez en unos segundos.') }
    setBusy('')
  }
  return (
    <div className="rg" role="dialog" aria-modal="true" aria-label="Tus 18">
      <header className="rg-h">
        <button className="rg-x" onClick={onClose}>‹ Volver</button>
        <h1>Tus 18</h1>
        <button className={'rg-flor' + (full ? ' full' : '')} disabled={!full || !secret} aria-busy={busy === secret?.id} onClick={() => secret && tap(secret)}
          aria-label={full && secret ? 'Tu flor está completa. Toca el centro' : `Tu flor tiene ${lit} de ${cards.length} pétalos`}><Flor petals={petals} open={full} /></button>
        <p>{full
          ? secret ? (src.seen.has(secret.id) ? 'Tu flor está completa 💜' : secret.at > now ? <>¡Floreció! El centro se abre {hourLabel(secret.at, src.meta.off)}.</> : <b>¡Floreció! Toca el centro 🌻</b>) : 'Tu flor está completa 💜'
          : <>Cada casilla que abres le da un pétalo. Llevas {lit} de {cards.length}.{next && <> La próxima se abre {wait(next.at - now)}.</>}</>}</p>
      </header>
      {chapters(cards).map(g => {
        const locked = g.cards.every(c => c.at > now), first = g.cards[0].at
        return (
          <section key={g.ch} className={'rg-ch' + (locked ? ' off' : '')}>
            <h2>{g.ch}<small>{hourLabel(first, src.meta.off)}</small></h2>
            <div className="rg-doors">
              {g.cards.map(c => {
                const lock = c.at > now, seen = src.seen.has(c.id)
                return (
                  <button key={c.id} className={'rg-door' + (lock ? ' lock' : seen ? ' seen' : ' new')} aria-busy={busy === c.id} onClick={() => tap(c)}
                    aria-label={`Casilla ${cards.indexOf(c) + 1}. ${lock ? 'Cerrada' : seen ? 'Ya la viste' : 'Lista para abrir'}. ${c.hint}`}>
                    <b className="rg-n">{cards.indexOf(c) + 1}</b>
                    <span className="rg-ic" aria-hidden>{lock ? '🔒' : c.icon}</span>
                    <span className="rg-hint">{c.hint}</span>
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
      {msg && <div className="rg-msg" role="status">{msg}</div>}
      {open && <Abierta c={open.c} again={open.again} src={src} onClose={() => { setOpen(null); tick(n => n + 1) }} />}
    </div>
  )
}

function Foto({ p: { id, cap, age }, again, src }: { p: Pic; again: boolean; src: Source }) {
  const [done, setDone] = useState(again || age == null), [miss, setMiss] = useState<number[]>([])
  const [img, setImg] = useState('')
  useEffect(() => { let on = true; src.pic(id).then(x => on && setImg(x)).catch(() => {}); return () => { on = false } }, [id, src])
  return <figure className="rg-pic">{img ? <img src={img} alt={cap || 'Foto'} /> : <span className="rg-load" />}
    {done ? <figcaption>{age != null && <b>{ageLabel(age)}</b>}{age != null && cap && ' · '}{cap}</figcaption> : (
      <div className="rg-q"><b>{miss.length ? 'Casi 😂 Mira bien' : '¿Cuántos años tenías aquí?'}</b>
        <div>{ageOptions(age!, id.charCodeAt(id.length - 1)).map(n => <button key={n} disabled={miss.includes(n)} onClick={() => n === age ? setDone(true) : setMiss(m => [...m, n])}>{ageLabel(n)}</button>)}</div>
        <button className="rg-skip" onClick={() => setDone(true)}>Ver la respuesta</button></div>)}
  </figure>
}

function Abierta({ c, again, src, onClose }: { c: Card; again: boolean; src: Source; onClose: () => void }) {
  const yt = youtubeId(c.video)
  const [reply, setReply] = useState(''), [sent, setSent] = useState(false), [used, setUsed] = useState(src.used.has(c.id)), [bare, setBare] = useState(again || used)
  const x = useRef<HTMLButtonElement>(null)
  useEffect(() => { x.current?.focus() }, [])
  return (
    <div className="rg-open" role="dialog" aria-modal="true" aria-label={c.title}>
      <button ref={x} className="rg-x" onClick={onClose}>‹ Casillas</button>
      <span className="rg-big" aria-hidden>{c.icon}</span>
      <h2>{c.title}</h2>
      {yt && <div className="rg-vid"><iframe src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0&playsinline=1`} title={c.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>}
      {c.video && <a className="rg-link" href={c.video} target="_blank" rel="noreferrer">{yt ? '¿No carga? Ábrelo en YouTube' : 'Ver el video'}</a>}
      {c.pics.length > 0 && <div className="rg-pics">{c.pics.map(p => <Foto key={p.id} p={p} again={again} src={src} />)}</div>}
      {c.text && (c.coupon
        ? <div className={'rg-ticket' + (used ? ' used' : '')}><small>Vale por</small><Raspar done={again || used} onClear={() => setBare(true)}><p>{c.text}</p></Raspar>
            {bare && <button className="rg-btn" disabled={used} onClick={() => { if (confirm('¿Usar este cupón ahora?')) { src.log('cupon', c); setUsed(true) } }}>{used ? 'Cupón usado' : 'Usar cupón'}</button>}</div>
        : <div className="rg-letter">{c.text}</div>)}
      <div className="rg-reply">
        {sent ? <p>Enviado 💜</p> : <>
          <textarea rows={2} value={reply} onChange={e => setReply(e.target.value)} placeholder="Cuéntale a Juanda qué sentiste…" aria-label="Tu respuesta" />
          <button className="rg-btn" disabled={!reply.trim()} onClick={() => { src.log('mensaje', c, reply.trim()); setSent(true) }}>Enviar</button>
        </>}
      </div>
      <p className="rg-date">{dayLabel(c.at, src.meta.off)}</p>
    </div>
  )
}
