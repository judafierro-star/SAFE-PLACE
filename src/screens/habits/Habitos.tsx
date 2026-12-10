import { useState } from 'react'
import type { Person } from '../../data/types'
import { DAY_LETTERS } from '../../logic/dates'
import { CATS, habitStreak, useChecks, useHabits, type Habit } from '../../logic/habits'
import { update } from '../../data/store'
import { Section } from '../../ui/kit'
import { PageHead } from '../../ui/PageHead'
import { HabitSheet } from './HabitSheet'

export function Habitos({ who }: { who: Person }) {
  const all = useHabits(), c = useChecks()
  const [edit, setEdit] = useState<Habit | 'new' | null>(null)
  const mine = all.filter(h => h.by === who || h.team).sort((a, b) => a.order - b.order)
  const active = mine.filter(h => !h.archived), archived = mine.filter(h => h.archived)
  const move = (i: number, d: -1 | 1) => {
    const a = active[i], b = active[i + d]
    if (!a || !b) return
    update<Habit>('habits', a.id, { order: b.order }); update<Habit>('habits', b.id, { order: a.order })
  }
  const Row = ({ h, i }: { h: Habit; i?: number }) => {
    const s = habitStreak(h, c, who)
    return (
      <div className="row">
        <span className="ic" style={{ background: CATS[h.cat].color }}>{CATS[h.cat].icon}</span>
        <button className="grow" style={{ textAlign: 'left' }} onClick={() => setEdit(h)}>
          {h.name}
          <span className="sub">{h.days.length === 7 ? 'Todos los días' : h.days.map(d => DAY_LETTERS[d]).join(' ')} · {h.pts} pts{h.goal ? ` · ${h.goal.n} ${h.goal.unit}` : ''} · racha {s.now} (mejor {s.best})</span>
        </button>
        {i !== undefined && <span className="stepper"><button onClick={() => move(i, -1)} aria-label="Subir">↑</button><button onClick={() => move(i, 1)} aria-label="Bajar">↓</button></span>}
      </div>
    )
  }
  return (
    <>
      <PageHead title="Hábitos" />
      <Section title="Activos" footer="Toca un hábito para editarlo. Archivar conserva los puntos ganados.">
        <div className="group">
          {active.map((h, i) => <Row key={h.id} h={h} i={i} />)}
          <button className="row" onClick={() => setEdit('new')}><span className="grow" style={{ color: 'var(--accent)' }}>＋ Agregar hábito</span></button>
        </div>
      </Section>
      {archived.length > 0 && <Section title="Archivados"><div className="group">{archived.map(h => <Row key={h.id} h={h} />)}</div></Section>}
      {edit && <HabitSheet who={who} habit={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
    </>
  )
}
