import { useRef, useState } from 'react'
import { remove, update } from '../../data/store'
import type { Person } from '../../data/types'
import { fmt, today } from '../../logic/dates'
import { RX, isSealed, type Post, type RetoSt } from '../../logic/posts'
import { esRef } from '../../logic/fotos'
import { Foto } from '../../ui/Foto'
import { Avatar } from '../../ui/kit'

const ago = (ts: number) => {
  const m = Math.round((Date.now() - ts) / 60000)
  return m < 1 ? 'ahora' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : new Date(ts).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
}
const ST_NEXT: Record<RetoSt, RetoSt | null> = { propuesto: 'aceptado', aceptado: 'cumplido', cumplido: null }
const ST_LABEL: Record<RetoSt, string> = { propuesto: 'Propuesto', aceptado: 'Aceptado', cumplido: '¡Cumplido!' }

export function PostCard({ p, who, names, colors, avatars, onEdit, onZoom }: {
  p: Post; who: Person; names: Record<Person, string>; colors: Record<Person, string>; avatars: Record<Person, string | undefined>
  onEdit: (p: Post) => void; onZoom: (src: string) => void
}) {
  const [menu, setMenu] = useState(false)
  const [burst, setBurst] = useState(false)
  const [reply, setReply] = useState('')
  const lastTap = useRef(0), press = useRef<number>(0)
  const mine = p.by === who
  const sealed = isSealed(p, who)

  const react = (e: string) => {
    update<Post>('posts', p.id, { rx: { [who]: p.rx?.[who] === e ? '' : e } })
    setMenu(false)
  }
  const heart = () => { if (p.rx?.[who] !== '❤️') update<Post>('posts', p.id, { rx: { [who]: '❤️' } }); setBurst(true); setTimeout(() => setBurst(false), 800) }
  const onTap = () => { const t = Date.now(); if (t - lastTap.current < 300) heart(); lastTap.current = t }
  const down = () => { press.current = window.setTimeout(() => setMenu(true), 450) }
  const up = () => clearTimeout(press.current)
  const sendReply = () => { if (!reply.trim()) return; update<Post>('posts', p.id, { replies: [...p.replies, { by: who, text: reply.trim(), ts: Date.now() }] }); setReply('') }

  if (sealed) {
    const ready = p.until! <= today()
    return (
      <article className="post">
        <Head p={p} names={names} colors={colors} avatars={avatars} />
        <button className={'envelope' + (ready ? ' ready' : '')} disabled={!ready} onClick={() => update<Post>('posts', p.id, { opened: true, seen: { [who]: Date.now() } })}>
          <span className="flap" /><span className="seal">💌</span>
          <b>{ready ? 'Tienes una sorpresa' : 'Sorpresa sellada'}</b>
          <span className="sub">{ready ? 'Toca para abrirla' : `Se abre el ${fmt(p.until!, { day: 'numeric', month: 'long' })}`}</span>
        </button>
      </article>
    )
  }

  const rxList = (Object.entries(p.rx || {}) as [Person, string][]).filter(([, e]) => e)
  return (
    <article className={'post' + (p.pin ? ' pinned' : '')}>
      <Head p={p} names={names} colors={colors} avatars={avatars}
        extra={<>{p.pin && '📌 '}{mine && p.until && p.until > today() && `🎁 ${names[who === 'j' ? 's' : 'j']} la ve el ${fmt(p.until, { day: 'numeric', month: 'short' })}`}</>} />
      <div className="post-body" onClick={onTap} onPointerDown={down} onPointerUp={up} onPointerLeave={up} onContextMenu={e => { e.preventDefault(); setMenu(true) }}>
        {p.img && (
          <figure className="polaroid" style={{ rotate: `${(p.ts % 5) - 2}deg` }}>
            <span className="tape" />
            <Foto src={p.img} alt={p.text || 'Foto'} onClick={e => { e.stopPropagation(); if (Date.now() - lastTap.current > 300) setTimeout(() => Date.now() - lastTap.current > 300 && onZoom(p.img!), 320) }} />
            <figcaption><span className="hand">{p.text}</span>{p.place && <small>📍 {p.place}</small>}</figcaption>
          </figure>
        )}
        {p.sticker && <div className="sticker-big">{p.sticker.startsWith('data:') || esRef(p.sticker) ? <Foto src={p.sticker} alt="Sticker" /> : p.sticker}</div>}
        {!p.img && !p.sticker && p.kind !== 'reto' && (
          <div className={'postit ' + p.kind} style={{ background: p.color, rotate: `${(p.ts % 4) - 1.5}deg` }}>
            {p.kind === 'gratitud' && <span className="ptag">🙏 Gratitud</span>}
            <p className="hand">{p.text}</p>
          </div>
        )}
        {p.kind === 'reto' && (
          <div className="reto">
            <span className={'stamp ' + p.st}>{ST_LABEL[p.st ?? 'propuesto']}</span>
            <span className="ptag">🏁 Reto</span>
            <p className="hand">{p.text}</p>
            {ST_NEXT[p.st ?? 'propuesto'] && (!mine || p.st === 'aceptado') && (
              <button className="btn filled" onClick={e => { e.stopPropagation(); update<Post>('posts', p.id, { st: ST_NEXT[p.st ?? 'propuesto']! }) }}>
                {p.st === 'aceptado' ? 'Marcar cumplido' : 'Acepto el reto'}
              </button>
            )}
          </div>
        )}
        {burst && <span className="burst" aria-hidden>❤️</span>}
        {menu && (
          <div className="rxmenu" role="menu" onClick={e => e.stopPropagation()}>
            {RX.map(e => <button key={e} role="menuitem" aria-pressed={p.rx?.[who] === e} onClick={() => react(e)}>{e}</button>)}
          </div>
        )}
      </div>

      <div className="post-actions">
        <button onClick={heart} aria-label="Me encanta" className={p.rx?.[who] === '❤️' ? 'on' : ''}>{p.rx?.[who] === '❤️' ? '❤️' : '♡'}</button>
        <button onClick={() => setMenu(!menu)} aria-label="Reaccionar">☺︎</button>
        <span className="grow" />
        {rxList.length > 0 && <span className="rxs">{rxList.map(([w, e]) => <span key={w} title={names[w]}>{e} {names[w]}</span>)}</span>}
      </div>
      {mine && p.seen?.[who === 'j' ? 's' : 'j'] && <p className="seen">Visto ✓</p>}

      {p.replies.length > 0 && <div className="replies">{p.replies.map((r, i) => <p key={i}><b style={{ color: colors[r.by] }}>{names[r.by]}</b> {r.text}</p>)}</div>}
      <div className="reply-box">
        <input placeholder="Comentar…" value={reply} onChange={e => setReply(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendReply()} aria-label="Comentar" />
        {reply && <button className="btn plain" onClick={sendReply}>Enviar</button>}
      </div>
      <div className="post-more">
        <button onClick={() => update<Post>('posts', p.id, { pin: !p.pin })}>{p.pin ? 'Desfijar' : 'Fijar'}</button>
        {mine && <button onClick={() => onEdit(p)}>Editar</button>}
        {mine && <button style={{ color: 'var(--red)' }} onClick={() => confirm('¿Borrar esta publicación?') && remove('posts', p.id)}>Borrar</button>}
      </div>
    </article>
  )
}

function Head({ p, names, colors, avatars, extra }: { p: Post; names: Record<Person, string>; colors: Record<Person, string>; avatars: Record<Person, string | undefined>; extra?: React.ReactNode }) {
  return (
    <header className="post-h">
      <Avatar name={names[p.by]} src={avatars[p.by]} size={34} color={colors[p.by]} />
      <span className="grow"><b>{names[p.by]}</b><span className="sub">{ago(p.ts)} {extra}</span></span>
    </header>
  )
}
