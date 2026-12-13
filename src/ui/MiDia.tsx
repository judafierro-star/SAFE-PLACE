import { useEffect, useMemo, useState } from 'react'
import { useList } from '../data/store'
import { useSettings } from '../data/settings'
import type { Base, Person } from '../data/types'
import { dayOccs, useEvents } from '../logic/agenda'
import { today } from '../logic/dates'
import { dayPlan, inText, type Slot, type TaskKind } from '../logic/uni'

interface Course extends Base { name: string; color?: string; campus?: string; slots?: Slot[] }
interface UniTask extends Base { title: string; kind: TaskKind; date: string; time?: string; done?: boolean }

const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() }

/** "Mi día": línea de tiempo de hoy (clases, agenda, pendientes de la U). Nota de corcho. */
export function MiDia({ who }: { who: Person }) {
  const courses = useList<Course>('courses').filter(c => c.by === who)
  const tasks = useList<UniTask>('unitasks').filter(x => x.by === who)
  const events = useEvents(), { since } = useSettings()
  const [n, setN] = useState(nowMin)
  useEffect(() => { const i = setInterval(() => setN(nowMin()), 30000); return () => clearInterval(i) }, [])
  const date = today()
  const plan = useMemo(() => dayPlan({ date, nowMin: n, courses, tasks, occs: dayOccs(events, who, date, since) }), [date, n, courses, tasks, events, who, since])
  const empty = !plan.timed.length && !plan.untimed.length

  const Row = ({ i }: { i: (typeof plan.timed)[number] }) => <li className={'midia-row' + (plan.current === i.id ? ' now' : '') + (i.done ? ' done' : '')}>
    <span className="midia-time">{i.time ?? ''}</span>
    <span className="midia-dot" style={i.color ? { background: i.color } : undefined} />
    <span className="midia-body">
      <b>{i.icon} {i.title}</b>
      {(i.end || i.place) && <span className="sub">{[i.end && i.time ? `hasta ${i.end}` : '', i.place].filter(Boolean).join(' · ')}</span>}
      {plan.current === i.id && <em className="midia-tag">Ahora</em>}
    </span>
  </li>

  return <section className="midia" aria-label="Mi día">
    <h3 className="midia-h">📌 Mi día</h3>
    {plan.next && <p className="midia-next">Siguiente: <b>{plan.next.item.title}</b> en {inText(plan.next.inMin)}</p>}
    {empty ? <p className="midia-empty">Hoy no tienes nada apuntado. Un día libre para respirar 🌻</p> : <>
      {plan.timed.length > 0 && <ol className="midia-list">{plan.timed.map(i => <Row key={i.id} i={i} />)}</ol>}
      {plan.untimed.length > 0 && <><h4 className="midia-sub">Durante el día</h4><ol className="midia-list">{plan.untimed.map(i => <Row key={i.id} i={i} />)}</ol></>}
    </>}
    {plan.upcoming.length > 0 && <div className="midia-warn">{plan.upcoming.map(u => <span key={u.id}>{u.icon} {u.title}: {u.days === 1 ? 'mañana' : `en ${u.days} días`}{u.time ? ' · ' + u.time : ''}</span>)}</div>}
  </section>
}
