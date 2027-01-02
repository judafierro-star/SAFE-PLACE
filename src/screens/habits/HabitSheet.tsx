import { useState } from 'react'
import { add, canDelete, canSetVis, remove, update } from '../../data/store'
import type { Person, Visibility } from '../../data/types'
import { DAY_LETTERS, today } from '../../logic/dates'
import { CATS, nextOrder, type Cat, type Habit } from '../../logic/habits'
import { Sheet, toast } from '../../ui/kit'

const SUGGEST: Partial<Habit>[] = [
  { name: 'Orar', cat: 'fe', pts: 3 },
  { name: 'Leer la Biblia', cat: 'fe', pts: 2, goal: { n: 1, unit: 'capítulo' } },
  { name: 'Tomar agua', cat: 'cuerpo', pts: 1, goal: { n: 8, unit: 'vasos' } },
  { name: 'Ejercicio', cat: 'cuerpo', pts: 3, goal: { n: 30, unit: 'min' } },
  { name: 'Leer', cat: 'mente', pts: 2, goal: { n: 20, unit: 'min' } },
  { name: 'Dormir antes de las 11', cat: 'cuerpo', pts: 2 },
  { name: 'Mensaje bonito al otro', cat: 'nosotros', pts: 2, team: true },
]

export function HabitSheet({ who, habit, onClose }: { who: Person; habit?: Habit; onClose: () => void }) {
  const [h, setH] = useState<Partial<Habit>>(habit ?? { name: '', cat: 'fe', pts: 2, days: [0, 1, 2, 3, 4, 5, 6], team: false })
  const [vis, setVis] = useState<Visibility>(habit?.vis ?? 'compartido')
  const set = (p: Partial<Habit>) => setH({ ...h, ...p })
  const setsVis = canSetVis(habit, who)
  const ok = !!h.name?.trim() && (h.days?.length ?? 0) > 0 && (!h.goal || h.goal.n > 0)

  const save = () => {
    const data = { name: h.name!.trim(), cat: h.cat as Cat, pts: h.pts!, days: [...h.days!].sort(), team: !!h.team, remindAt: h.remindAt || undefined, goal: h.goal }
    if (habit) update<Habit>('habits', habit.id, setsVis ? { ...data, vis } : data)
    else add<Habit>('habits', { ...data, order: nextOrder(), start: today() }, who, h.team ? 'juntos' : vis)
    toast(habit ? 'Hábito actualizado' : 'Hábito creado'); onClose()
  }

  return (
    <Sheet title={habit ? 'Editar hábito' : 'Nuevo hábito'} onClose={onClose}
      action={<button className="btn plain" style={{ fontWeight: 600 }} disabled={!ok} onClick={save}>{habit ? 'Guardar' : 'Agregar'}</button>}>
      {!habit && (
        <div className="chips" style={{ marginBottom: 14 }}>
          {SUGGEST.map(s => <button key={s.name} className="chip" onClick={() => setH({ ...h, ...s, days: h.days })}>{s.name}</button>)}
        </div>
      )}
      <div className="group">
        <label className="row"><input className="field" style={{ textAlign: 'left' }} placeholder="Nombre del hábito" value={h.name} onChange={e => set({ name: e.target.value })} autoFocus={!habit} /></label>
      </div>

      <h3 className="section-h">Categoría</h3>
      <div className="chips">
        {(Object.keys(CATS) as Cat[]).map(c => (
          <button key={c} className="chip" aria-pressed={h.cat === c} style={{ '--c': CATS[c].color } as React.CSSProperties} onClick={() => set({ cat: c })}>{CATS[c].icon} {CATS[c].label}</button>
        ))}
      </div>

      <h3 className="section-h">Días</h3>
      <div className="days">
        {DAY_LETTERS.map((l, i) => {
          const on = h.days?.includes(i)
          return <button key={i} aria-pressed={on} aria-label={`Día ${i + 1}`} onClick={() => set({ days: on ? h.days!.filter(d => d !== i) : [...h.days!, i] })}>{l}</button>
        })}
      </div>

      <h3 className="section-h">Detalles</h3>
      <div className="group">
        <div className="row"><span className="grow">Puntos</span>
          <span className="stepper"><button onClick={() => set({ pts: Math.max(1, h.pts! - 1) })} aria-label="Menos">−</button><b className="num">{h.pts}</b><button onClick={() => set({ pts: Math.min(5, h.pts! + 1) })} aria-label="Más">+</button></span>
        </div>
        <label className="row"><span className="grow">Recordatorio</span><input className="field" type="time" style={{ maxWidth: 110 }} value={h.remindAt ?? ''} onChange={e => set({ remindAt: e.target.value })} /></label>
        <label className="row"><span className="grow">Meta numérica<span className="sub">Ej.: 8 vasos, 20 min</span></span>
          <input type="checkbox" className="toggle" checked={!!h.goal} onChange={e => set({ goal: e.target.checked ? { n: 8, unit: 'veces' } : undefined })} /></label>
        {h.goal && (
          <div className="row">
            <input className="field num" style={{ textAlign: 'left', maxWidth: 70 }} inputMode="numeric" value={h.goal.n || ''} onChange={e => set({ goal: { ...h.goal!, n: Number(e.target.value.replace(/\D/g, '')) } })} aria-label="Cantidad" />
            <input className="field" style={{ textAlign: 'left' }} value={h.goal.unit} onChange={e => set({ goal: { ...h.goal!, unit: e.target.value } })} aria-label="Unidad" placeholder="unidad" />
          </div>
        )}
        <label className="row"><span className="grow">De equipo<span className="sub">Suma solo si los dos lo cumplen{!setsVis && '. Solo lo cambia quien lo creó'}</span></span>
          <input type="checkbox" className="toggle" checked={!!h.team} disabled={!setsVis} onChange={e => set({ team: e.target.checked })} /></label>
        {!h.team && (
          <label className="row"><span className="grow">El otro lo ve</span>
            <input type="checkbox" className="toggle" checked={vis !== 'privado'} disabled={!setsVis} onChange={e => setVis(e.target.checked ? 'compartido' : 'privado')} /></label>
        )}
      </div>
      <p className="section-f">{h.goal ? 'Si queda a medias suma puntos proporcionales; la racha cuenta solo al llegar a la meta.' : 'La notificación a la hora del recordatorio llega cuando se instale la app (Parte 8).'}</p>

      {habit && (
        <div className="group" style={{ marginTop: 24 }}>
          <button className="row" onClick={() => { update<Habit>('habits', habit.id, { archived: !habit.archived }); onClose() }}>
            <span className="grow" style={{ color: 'var(--accent)' }}>{habit.archived ? 'Restaurar' : 'Archivar (conserva los puntos ganados)'}</span></button>
          {canDelete(habit, who) && <button className="row" onClick={() => { if (confirm('¿Borrar el hábito y su historial de puntos?')) { remove('habits', habit.id); onClose() } }}>
            <span className="grow" style={{ color: 'var(--red)' }}>Borrar</span></button>}
        </div>
      )}
    </Sheet>
  )
}
