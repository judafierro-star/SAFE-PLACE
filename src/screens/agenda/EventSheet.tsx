import { useState } from 'react'
import { add, canDelete, canSetVis, remove, update } from '../../data/store'
import type { Person, Visibility } from '../../data/types'
import { KINDS, REPEATS, WARNS, downloadICS, type Ev, type Kind, type Repeat } from '../../logic/agenda'
import { Sheet, toast } from '../../ui/kit'

export function EventSheet({ who, ev, date, onClose }: { who: Person; ev?: Ev; date: string; onClose: () => void }) {
  const [e, setE] = useState<Partial<Ev>>(ev ?? { title: '', date, kind: 'personal', rep: '', warn: 0 })
  const [vis, setVis] = useState<Visibility>(ev?.vis ?? 'compartido')
  const set = (p: Partial<Ev>) => setE({ ...e, ...p })
  const mine = !ev || ev.by === who || ev.vis === 'juntos'
  const setsVis = canSetVis(ev, who)
  const ok = !!e.title?.trim() && !!e.date

  const save = () => {
    const data = { title: e.title!.trim(), date: e.date!, time: e.time || undefined, end: e.end || undefined, place: e.place?.trim() || undefined, notes: e.notes?.trim() || undefined, kind: e.kind as Kind, rep: e.rep as Repeat, warn: e.warn ?? 0 }
    if (ev) update<Ev>('events', ev.id, setsVis ? { ...data, vis } : data)
    else add<Ev>('events', data, who, vis)
    toast(ev ? 'Evento actualizado' : 'Evento creado'); onClose()
  }

  return (
    <Sheet title={ev ? (mine ? 'Editar evento' : 'Evento') : 'Nuevo evento'} onClose={onClose}
      action={mine ? <button className="btn plain" style={{ fontWeight: 600 }} disabled={!ok} onClick={save}>{ev ? 'Guardar' : 'Agregar'}</button> : undefined}>
      <fieldset disabled={!mine} style={{ border: 0, padding: 0, margin: 0 }}>
        <div className="group">
          <label className="row"><input className="field" style={{ textAlign: 'left' }} placeholder="Título" value={e.title} onChange={x => set({ title: x.target.value })} autoFocus={!ev} /></label>
          <label className="row"><input className="field" style={{ textAlign: 'left' }} placeholder="Lugar" value={e.place ?? ''} onChange={x => set({ place: x.target.value })} /></label>
        </div>

        <h3 className="section-h">Tipo</h3>
        <div className="chips">
          {(Object.keys(KINDS) as Kind[]).map(k => (
            <button key={k} type="button" className="chip" aria-pressed={e.kind === k} style={{ '--c': KINDS[k].color } as React.CSSProperties} onClick={() => set({ kind: k })}>
              <span className="dot" style={{ background: KINDS[k].color, display: 'inline-block', marginRight: 6 }} />{KINDS[k].label}
            </button>
          ))}
        </div>

        <h3 className="section-h">Cuándo</h3>
        <div className="group">
          <label className="row"><span className="grow">Fecha</span><input className="field" type="date" style={{ maxWidth: 160 }} value={e.date} onChange={x => set({ date: x.target.value })} /></label>
          <label className="row"><span className="grow">Hora</span><input className="field" type="time" style={{ maxWidth: 120 }} value={e.time ?? ''} onChange={x => set({ time: x.target.value })} /></label>
          {e.time && <label className="row"><span className="grow">Termina</span><input className="field" type="time" style={{ maxWidth: 120 }} value={e.end ?? ''} onChange={x => set({ end: x.target.value })} /></label>}
          <label className="row"><span className="grow">Repetir</span>
            <select className="field" style={{ maxWidth: 170 }} value={e.rep} onChange={x => set({ rep: x.target.value as Repeat })}>
              {(Object.keys(REPEATS) as Repeat[]).map(r => <option key={r} value={r}>{REPEATS[r]}</option>)}
            </select></label>
          <label className="row"><span className="grow">Avisar</span>
            <select className="field" style={{ maxWidth: 170 }} value={e.warn} onChange={x => set({ warn: Number(x.target.value) })}>
              {WARNS.map(w => <option key={w} value={w}>{w === 0 ? 'Sin aviso' : w === 1 ? '1 día antes' : `${w} días antes`}</option>)}
            </select></label>
        </div>

        <h3 className="section-h">Quién lo ve</h3>
        <div className="segmented" role="group" aria-label="Visibilidad">
          {([['privado', 'Solo yo'], ['compartido', 'Los dos'], ['juntos', 'Es de los dos']] as [Visibility, string][]).map(([v, l]) => (
            <button key={v} type="button" aria-pressed={vis === v} disabled={!setsVis} onClick={() => setVis(v)}>{l}</button>
          ))}
        </div>
        <p className="section-f">"Es de los dos": ambos pueden editarlo.{!setsVis && ' Quién lo ve solo lo cambia quien lo creó.'}</p>

        <h3 className="section-h">Notas</h3>
        <div className="group"><textarea className="field" style={{ padding: 14, minHeight: 80, resize: 'none' }} value={e.notes ?? ''} onChange={x => set({ notes: x.target.value })} /></div>
      </fieldset>

      {ev && (
        <div className="group" style={{ marginTop: 24 }}>
          {ev.place && <a className="row" href={`https://maps.apple.com/?q=${encodeURIComponent(ev.place)}`} target="_blank" rel="noreferrer"><span className="grow" style={{ color: 'var(--accent)' }}>Abrir en Mapas</span></a>}
          <button className="row" onClick={() => downloadICS([ev], ev.title)}><span className="grow" style={{ color: 'var(--accent)' }}> Agregar a Calendario</span></button>
          {canDelete(ev, who) && <button className="row" onClick={() => { if (confirm('¿Borrar este evento?')) { remove('events', ev.id); onClose() } }}><span className="grow" style={{ color: 'var(--red)' }}>Borrar evento</span></button>}
        </div>
      )}
    </Sheet>
  )
}
