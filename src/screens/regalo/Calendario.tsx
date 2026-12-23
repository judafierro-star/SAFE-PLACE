import { useEffect, useMemo, useRef, useState } from 'react'
import { byTime, chapters, dayLabel, hourLabel, youtubeId, type Card, type Door, type Meta } from '../../logic/regalo'
import { Sunflower } from '../../ui/alma/art'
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
  const [open, setOpen] = useState<Card | null>(null)
  const [busy, setBusy] = useState(''), [msg, setMsg] = useState('')
  const cards = useMemo(() => [...src.meta.cards].sort(byTime), [src.meta])
  const now = src.now(), opened = cards.filter(c => c.at <= now).length
  const next = cards.find(c => c.at > now)

  const tap = async (d: Door) => {
    setMsg('')
    if (d.at > src.now()) { setMsg(`Todavía no 🤫 Se abre ${hourLabel(d.at, src.meta.off)}`); return }
    setBusy(d.id)
    try { const c = await src.card(d.id); setOpen(c); if (!src.seen.has(d.id)) src.log('visto', c) }
    catch { setMsg('No abrió. Revisa el internet y tócala otra vez en unos segundos.') }
    setBusy('')
  }
  return (
    <div className="rg" role="dialog" aria-modal="true" aria-label="Tus 18">
      <header className="rg-h">
        <button className="rg-x" onClick={onClose}>‹ Volver</button>
        <span className="rg-sun" aria-hidden><Sunflower lit={12} size={92} /></span>
        <h1>Tus 18</h1>
        <p>{next ? <>{opened} de {cards.length} casillas abiertas. La próxima, {wait(next.at - now)}.</> : 'Todas tus casillas están abiertas 💜'}</p>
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
      {open && <Abierta c={open} src={src} onClose={() => { setOpen(null); tick(n => n + 1) }} />}
    </div>
  )
}

function Foto({ id, cap, src }: { id: string; cap: string; src: Source }) {
  const [img, setImg] = useState('')
  useEffect(() => { let on = true; src.pic(id).then(x => on && setImg(x)).catch(() => {}); return () => { on = false } }, [id, src])
  return <figure className="rg-pic">{img ? <img src={img} alt={cap || 'Foto'} /> : <span className="rg-load" />}{cap && <figcaption>{cap}</figcaption>}</figure>
}

function Abierta({ c, src, onClose }: { c: Card; src: Source; onClose: () => void }) {
  const yt = youtubeId(c.video)
  const [reply, setReply] = useState(''), [sent, setSent] = useState(false), [used, setUsed] = useState(src.used.has(c.id))
  const x = useRef<HTMLButtonElement>(null)
  useEffect(() => { x.current?.focus() }, [])
  return (
    <div className="rg-open" role="dialog" aria-modal="true" aria-label={c.title}>
      <button ref={x} className="rg-x" onClick={onClose}>‹ Casillas</button>
      <span className="rg-big" aria-hidden>{c.icon}</span>
      <h2>{c.title}</h2>
      {yt && <div className="rg-vid"><iframe src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0&playsinline=1`} title={c.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>}
      {c.video && <a className="rg-link" href={c.video} target="_blank" rel="noreferrer">{yt ? '¿No carga? Ábrelo en YouTube' : 'Ver el video'}</a>}
      {c.pics.length > 0 && <div className="rg-pics">{c.pics.map(p => <Foto key={p.id} id={p.id} cap={p.cap} src={src} />)}</div>}
      {c.text && (c.coupon
        ? <div className={'rg-ticket' + (used ? ' used' : '')}><small>Vale por</small><p>{c.text}</p>
            <button className="rg-btn" disabled={used} onClick={() => { if (confirm('¿Usar este cupón ahora?')) { src.log('cupon', c); setUsed(true) } }}>{used ? 'Cupón usado' : 'Usar cupón'}</button></div>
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
