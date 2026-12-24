import { useEffect, useMemo, useRef, useState } from 'react'
import { ageLabel, ageOptions, byTime, chapters, dayLabel, hourLabel, youtubeId, type Card, type Door, type Meta, type Pic } from '../../logic/regalo'
import { Flor } from './Flor'
import { Raspar } from './Raspar'
import { Caja, Candado, Chispas, Fondo, Girasol, Objeto, calm, temaDe } from './Escena'
import '@fontsource/yeseva-one/latin-400.css'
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
  const top = useRef<HTMLDivElement>(null), off = src.meta.off
  const fresh = cards.filter(c => c.at <= now && !src.seen.has(c.id))
  const go = (id: string) => top.current?.querySelector(`[data-door="${id}"]`)?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' })
  return (
    <div className="rg" ref={top} role="dialog" aria-modal="true" aria-label="Tus 18">
      <div className="rg-bar"><button onClick={onClose}>‹ Volver</button>
        <button onClick={() => top.current?.scrollTo({ top: 0, behavior: 'smooth' })} aria-label={`${lit} de ${cards.length} pétalos. Ver la flor`}><span className="rg-mini"><Flor petals={petals} open={full} /></span>{lit} de {cards.length}</button></div>
      <header className="rg-h">
        <Fondo t="inicio" /><i className="rg-fugaz" aria-hidden />{full && <Chispas modo="fuegos" />}
        <h1>Tus 18</h1>
        <button className={'rg-flor' + (full ? ' full' : '')} disabled={!full || !secret} aria-busy={busy === secret?.id} onClick={() => secret && tap(secret)}
          aria-label={full && secret ? 'Tu flor está completa. Toca el centro' : `Tu flor tiene ${lit} de ${cards.length} pétalos`}><Girasol petals={petals} open={full} /></button>
        <p>{full
          ? secret && !src.seen.has(secret.id) ? (secret.at > now ? <>¡Floreció! El centro se abre {hourLabel(secret.at, off)}.</> : <b>¡Floreció! Toca el centro.</b>) : 'Tu flor está completa 💜'
          : <>Cada casilla que abres le regala un pétalo.{!fresh.length && next && <> La próxima se abre {wait(next.at - now)}.</>}</>}</p>
        {fresh.length > 0 && <button className="rg-btn sun" onClick={() => go(fresh[0].id)}>{fresh.length === 1 ? 'Ver la casilla nueva' : `Ver las ${fresh.length} casillas nuevas`}</button>}
      </header>
      {chapters(cards).map(g => {
        const t = temaDe(g.cards[0].at, off)
        return (
          <section key={g.ch} className={`rg-ch t-${t}`}>
            <Fondo t={t} />{t === 'fiesta' ? <Chispas modo="fuegos" /> : (t === 'danza' || t === 'noche' || t === 'jardin') && <Chispas modo="polvo" />}
            <div className="rg-in">
              <h2>{g.ch}</h2><p className="rg-when">{hourLabel(g.cards[0].at, off)}</p>
              <div className={'rg-doors n' + (g.cards.length % 3)}>
                {g.cards.map(c => {
                  const lock = c.at > now, seen = src.seen.has(c.id), n = cards.indexOf(c) + 1
                  return (
                    <button key={c.id} data-door={c.id} className={'rg-door' + (lock ? ' lock' : seen ? ' seen' : ' new')} aria-busy={busy === c.id} onClick={() => tap(c)}
                      aria-label={`Casilla ${n}. ${lock ? 'Cerrada' : seen ? 'Ya la viste' : 'Lista para abrir'}. ${c.hint}`}>
                      <span className="rg-face">{seen ? <Objeto icon={c.icon} /> : <Caja t={t} />}{lock && <span className="rg-lk"><Candado /></span>}</span>
                      <span className="rg-hint">{c.hint}</span>
                    </button>
                  )
                })}
              </div>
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
  const yt = youtubeId(c.video), t = c.secret ? 'jardin' : temaDe(c.at, src.meta.off)
  // Primera vez: la caja tiembla, se abre y sale el objeto. Un toque la salta.
  const [wrap, setWrap] = useState(!again && !calm()), [pop, setPop] = useState(!!c.secret)
  useEffect(() => {
    if (!wrap) return
    const a = setTimeout(() => setPop(true), 1100), b = setTimeout(() => setWrap(false), 2700)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [wrap])
  const [reply, setReply] = useState(''), [sent, setSent] = useState(false), [used, setUsed] = useState(src.used.has(c.id)), [bare, setBare] = useState(again || used)
  const x = useRef<HTMLButtonElement>(null)
  useEffect(() => { x.current?.focus() }, [])
  return (
    <div className={`rg-open t-${t}${wrap ? ' wrap' : ''}`} role="dialog" aria-modal="true" aria-label={c.title}>
      <Fondo t={t} />
      <div className="rg-bar"><button ref={x} onClick={onClose}>‹ Casillas</button></div>
      <div className="rg-cover" onClick={() => setWrap(false)}>
        {!again && <Chispas key={String(pop)} modo={pop ? 'oro' : 'polvo'} />}
        {wrap && !c.secret && <span className={'rg-caja-big' + (pop ? ' pop' : '')}><i className="rg-luz" /><Caja t={t} /></span>}
        {(pop || !wrap) && <span className={'rg-show' + (again ? '' : ' in')}><Objeto icon={c.icon} live /></span>}
      </div>
      <div className="rg-body">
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
    </div>
  )
}
