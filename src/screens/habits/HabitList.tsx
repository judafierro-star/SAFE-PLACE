import { useState } from 'react'
import type { Person } from '../../data/types'
import { today } from '../../logic/dates'
import { CATS, habitStreak, habitsFor, isDone, progress, setCheck, useChecks, useHabits, valueOf, type Habit } from '../../logic/habits'
import { HabitSheet } from './HabitSheet'

/** Lista de hábitos de hoy: toque para marcar; con meta, + y − para sumar. */
export function HabitList({ who, date = today(), readOnly = false }: { who: Person; date?: string; readOnly?: boolean }) {
  const habits = useHabits()
  const c = useChecks()
  const [edit, setEdit] = useState<Habit | 'new' | null>(null)
  const hs = habitsFor(habits, who, date)
  const now = new Date().toTimeString().slice(0, 5)

  return (
    <>
      <div className="group">
        {hs.length === 0 && <div className="row"><span className="grow det">{readOnly ? 'Sin hábitos hoy' : 'Agrega tu primer hábito'}</span></div>}
        {hs.map(h => {
          const v = valueOf(c, who, date, h.id), done = isDone(h, v), pr = progress(h, v)
          const st = habitStreak(h, c, who).now
          const late = !done && h.remindAt && date === today() && h.remindAt <= now
          const tap = () => !readOnly && setCheck(who, date, h.id, h.goal ? (done ? 0 : v + 1) : done ? 0 : 1)
          return (
            <div key={h.id} className="row habit">
              <button className={'check' + (done ? ' on' : '')} style={{ '--c': CATS[h.cat].color, '--p': pr } as React.CSSProperties}
                onClick={tap} disabled={readOnly} aria-label={`${done ? 'Desmarcar' : 'Marcar'} ${h.name}`}>
                {done ? '✓' : ''}
              </button>
              <button className="grow" style={{ textAlign: 'left' }} onClick={() => !readOnly && setEdit(h)} disabled={readOnly}>
                <span style={done ? { color: 'var(--label2)' } : undefined}>{h.name}</span>
                <span className="sub">
                  {h.goal && <span className="num">{v}/{h.goal.n} {h.goal.unit} · </span>}
                  {h.pts} pt{h.pts > 1 ? 's' : ''}{h.team && ' · equipo'}{h.remindAt && <span style={late ? { color: 'var(--red)' } : undefined}> · {h.remindAt}</span>}
                </span>
              </button>
              {st > 1 && <span className="streak num" title="Racha del hábito">🔥{st}</span>}
              {h.goal && !readOnly && (
                <span className="stepper"><button onClick={() => setCheck(who, date, h.id, v - 1)} aria-label="Restar">−</button><button onClick={() => setCheck(who, date, h.id, v + 1)} aria-label="Sumar">+</button></span>
              )}
            </div>
          )
        })}
        {!readOnly && <button className="row" onClick={() => setEdit('new')}><span className="grow" style={{ color: 'var(--accent)' }}>＋ Agregar hábito</span></button>}
      </div>
      {edit && <HabitSheet who={who} habit={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
    </>
  )
}
