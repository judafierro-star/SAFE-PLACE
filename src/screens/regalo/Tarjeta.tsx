import { useEffect, useRef, useState } from 'react'
import { add, useList } from '../../data/store'
import { EARLIEST, type GiftLog, type Meta } from '../../logic/regalo'
import { abreCaja } from '../../ui/Caja'
import { Flor } from './Flor'
import { Calendario, type Source } from './Calendario'

/** Entrada al calendario en el inicio. No existe hasta que la nube lo permite. */
export default function Tarjeta() {
  const [meta, setMeta] = useState<Meta | null>(null), [open, setOpen] = useState(false)
  const logs = useList<GiftLog>('cumple').filter(l => l.by === 's')
  const have = useRef(false)
  useEffect(() => {
    let on = true
    const ask = async () => {
      if (Date.now() < EARLIEST) return
      // Se vuelve a pedir de vez en cuando por si se agregó una casilla durante el día.
      try { const g = await import('../../firebase/gift'); const m = await g.readMeta(); if (on) { have.current = true; setMeta(m) } } catch { /* aún no */ }
    }
    ask()
    let n = 0
    const t = setInterval(() => { if (!have.current || ++n % 20 === 0) ask() }, 15000)
    const v = () => { if (document.visibilityState === 'visible') ask() }
    document.addEventListener('visibilitychange', v)
    return () => { on = false; clearInterval(t); document.removeEventListener('visibilitychange', v) }
  }, [])
  if (!meta?.cards.length) return null
  if (meta.cards.some(c => c.id.startsWith('caja'))) return <button className="caja-t" onClick={abreCaja}><span aria-hidden="true">🎁</span><span style={{ fontSize: 'inherit' }}><b>Tu caja</b>Entra otra vez cuando quieras</span></button>
  const seen = new Set(logs.filter(l => l.kind === 'visto').map(l => l.card))
  const fresh = meta.cards.filter(c => !c.secret && c.at <= Date.now() && !seen.has(c.id)).length
  const src: Source = {
    meta, seen, used: new Set(logs.filter(l => l.kind === 'cupon').map(l => l.card)), now: Date.now,
    card: async id => (await import('../../firebase/gift')).readCard(id),
    pic: async id => (await import('../../firebase/gift')).readPic(id),
    log: (kind, c, text) => { add<GiftLog>('cumple', { card: c.id, title: c.title, kind, ...(text ? { text } : {}) }, 's', 'compartido') },
  }
  return <>
    <button className="rg-entry" onClick={() => setOpen(true)}>
      <span className="rg-eflor"><Flor petals={meta.cards.filter(c => !c.secret).map(c => seen.has(c.id))} open={false} /></span>
      <b>Tus 18 💜</b><span>{fresh ? `${fresh} ${fresh === 1 ? 'casilla lista' : 'casillas listas'} para abrir` : 'Vuelve a ver tus casillas'}</span>
    </button>
    {open && <Calendario src={src} onClose={() => setOpen(false)} />}
  </>
}
