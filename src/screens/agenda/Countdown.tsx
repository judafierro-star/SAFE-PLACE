import { useEffect, useState } from 'react'
import { setDoc, useDoc } from '../../data/store'
import { Sheet, toast } from '../../ui/kit'

export interface CD { title: string; at: string; on: boolean }
const DEF: CD = { title: 'Fin de año', at: `${new Date().getFullYear()}-12-31T23:59`, on: true }
export const useCountdown = () => useDoc<CD>('countdown', DEF)

export function CountdownCard() {
  const cd = useCountdown()
  const [, tick] = useState(0)
  const [edit, setEdit] = useState(false)
  useEffect(() => { const t = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(t) }, [])
  if (!cd.on) return <button className="btn plain" onClick={() => setEdit(true)}>＋ Contador</button>
  const ms = new Date(cd.at).getTime() - Date.now()
  const s = Math.max(0, Math.floor(ms / 1000))
  const parts = [[Math.floor(s / 86400), 'días'], [Math.floor(s / 3600) % 24, 'horas'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 'seg']] as const
  return (
    <>
      <button className="card countdown" onClick={() => setEdit(true)}>
        <span className="kpi-l">{ms > 0 ? 'Falta para' : '¡Llegó el momento!'}</span>
        <b className="cd-t">{cd.title}</b>
        <div className="cd-g">{parts.map(([n, l]) => <span key={l}><b className="num">{n}</b><small>{l}</small></span>)}</div>
      </button>
      {edit && <CountdownSheet cd={cd} onClose={() => setEdit(false)} />}
    </>
  )
}

function CountdownSheet({ cd, onClose }: { cd: CD; onClose: () => void }) {
  const [c, setC] = useState(cd)
  return (
    <Sheet title="Contador" onClose={onClose} action={<button className="btn plain" style={{ fontWeight: 600 }} onClick={() => { setDoc('countdown', c); toast('Contador guardado'); onClose() }}>Guardar</button>}>
      <div className="group">
        <label className="row"><input className="field" style={{ textAlign: 'left' }} value={c.title} onChange={e => setC({ ...c, title: e.target.value })} placeholder="¿Para qué cuentas?" /></label>
        <label className="row"><span className="grow">Fecha y hora</span><input className="field" type="datetime-local" style={{ maxWidth: 210 }} value={c.at} onChange={e => setC({ ...c, at: e.target.value })} /></label>
        <label className="row"><span className="grow">Mostrar</span><input type="checkbox" className="toggle" checked={c.on} onChange={e => setC({ ...c, on: e.target.checked })} /></label>
      </div>
    </Sheet>
  )
}
