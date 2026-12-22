import { useEffect, useState } from 'react'
import { add, useList } from '../data/store'
import type { Person } from '../data/types'
import { EventSheet } from '../screens/agenda/EventSheet'
import { FormSheet, type Field } from '../screens/juntos/Form'
import { LINK_FIELDS, fixUrl, type Link } from '../screens/vida/Enlaces'
import { today } from '../logic/dates'
import { GASTO_CATS, INGRESO_CATS, type Account, type Tx } from '../logic/finance'
import { habitsFor, isDone, setCheck, useChecks, useHabits, valueOf } from '../logic/habits'
import { NOTE_COLORS, type Post } from '../logic/posts'
import { Sheet, toast } from './kit'
import '../styles/juanda.css'

type Mode = null | 'menu' | 'habito' | 'evento' | 'gasto' | 'ingreso' | 'nota' | 'pendiente' | 'enlace'
const num = (s: unknown) => Number(String(s ?? '').replace(',', '.').replace(/[^\d.]/g, '')) || 0

const ITEMS: [Exclude<Mode, null | 'menu'>, string, string][] = [
  ['habito', '✅', 'Hábito'], ['evento', '📅', 'Evento'], ['gasto', '💸', 'Gasto'],
  ['ingreso', '💰', 'Ingreso'], ['nota', '📝', 'Nota al muro'], ['pendiente', '📌', 'Pendiente'], ['enlace', '🔗', 'Enlace'],
]

/** Botón flotante "+" (a la izquierda; el del muro va a la derecha). */
export function QuickAdd({ who }: { who: Person }) {
  const [m, setM] = useState<Mode>(null)
  const close = () => setM(null)
  return <>
    <button className="qa-fab" aria-label="Añadir rápido" onClick={() => setM('menu')}>＋</button>
    {m === 'menu' && <Sheet title="Añadir" onClose={close}>
      <div className="qa-menu">{ITEMS.map(([k, ic, l]) => <button key={k} onClick={() => setM(k)}><span>{ic}</span>{l}</button>)}</div>
    </Sheet>}
    {m === 'habito' && <HabitPick who={who} onClose={close} />}
    {m === 'evento' && <EventSheet who={who} date={today()} onClose={close} />}
    {(m === 'gasto' || m === 'ingreso') && <TxForm who={who} type={m} onClose={close} />}
    {m === 'nota' && <FormSheet title="Nota al muro" saveLabel="Publicar" fields={[{ k: 'text', label: 'Nota', type: 'area', req: true, ph: 'Escribe algo…' }]} onClose={close}
      onSave={v => { add<Post>('posts', { kind: 'mensaje', text: v.text, color: NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)], rx: {}, replies: [], seen: {} } as any, who, 'compartido'); toast('Publicado') }} />}
    {m === 'pendiente' && <TaskForm who={who} onClose={close} />}
    {m === 'enlace' && <FormSheet title="Nuevo enlace" fields={LINK_FIELDS} initial={{ _shared: false }} onClose={close}
      onSave={({ _shared, ...v }) => { add<Link>('links', { ...v, url: fixUrl(v.url) } as any, who, _shared ? 'compartido' : 'privado'); toast('Enlace guardado') }} />}
  </>
}

function HabitPick({ who, onClose }: { who: Person; onClose: () => void }) {
  const habits = useHabits(), c = useChecks(), d = today()
  const hs = habitsFor(habits, who, d)
  return <Sheet title="Marcar hábito de hoy" onClose={onClose}>
    <div className="group">
      {hs.map(h => {
        const v = valueOf(c, who, d, h.id), done = isDone(h, v)
        return <button key={h.id} className="row" onClick={() => { setCheck(who, d, h.id, h.goal ? (done ? v : v + 1) : done ? 0 : 1); if (!h.goal) toast(done ? 'Desmarcado' : '¡Hecho!') }}>
          <span className="grow">{h.name}{h.goal && <span className="sub">{v}/{h.goal.n} {h.goal.unit}</span>}</span>
          <span className={'tcheck' + (done ? ' on' : '')}>{done ? '✓' : ''}</span>
        </button>
      })}
      {!hs.length && <div className="row"><span className="grow det">No hay hábitos para hoy</span></div>}
    </div>
  </Sheet>
}

function TxForm({ who, type, onClose }: { who: Person; type: 'gasto' | 'ingreso'; onClose: () => void }) {
  const accs = useList<Account>('accounts').filter(a => a.by === who)
  const none = !accs.length
  useEffect(() => { if (none) { toast('Crea una cuenta en Mi vida › Finanzas'); onClose() } }, [none]) // eslint-disable-line react-hooks/exhaustive-deps
  if (none) return null
  const fields: Field[] = [
    { k: 'amount', label: 'Valor', type: 'number', req: true, ph: '0' },
    { k: 'cat', label: 'Categoría', type: 'select', options: type === 'gasto' ? GASTO_CATS : INGRESO_CATS },
    { k: 'acc', label: 'Cuenta', type: 'select', options: accs.map(a => a.name) },
    { k: 'date', label: 'Fecha', type: 'date', req: true }, { k: 'note', label: 'Nota', type: 'text' },
  ]
  return <FormSheet title={type === 'gasto' ? 'Nuevo gasto' : 'Nuevo ingreso'} fields={fields} initial={{ date: today() }} onClose={onClose}
    onSave={v => {
      const amount = num(v.amount)
      if (!amount) return toast('Pon un valor')
      add<Tx>('tx', { type, amount, cat: v.cat, acc: (accs.find(a => a.name === v.acc) ?? accs[0]).id, date: v.date, note: v.note ?? '' } as any, who, 'privado')
      toast(type === 'gasto' ? 'Gasto guardado' : 'Ingreso guardado')
    }} />
}

function TaskForm({ who, onClose }: { who: Person; onClose: () => void }) {
  if (who === 's') return <FormSheet title="Nuevo pendiente" fields={[{ k: 'title', label: 'Qué es', type: 'text', req: true }, { k: 'date', label: 'Fecha', type: 'date', req: true }]} initial={{ date: today() }} onClose={onClose}
    onSave={v => { add('unitasks', { kind: 'tarea', title: v.title, date: v.date, done: false } as any, who, 'privado'); toast('Pendiente guardado') }} />
  return <FormSheet title="Nuevo pendiente" fields={[{ k: 'text', label: 'Pendiente', type: 'text', req: true }, { k: 'area', label: 'Área', type: 'select', options: ['Trabajo', 'Iglesia'] }, { k: 'due', label: 'Para', type: 'date' }]} onClose={onClose}
    onSave={v => { add('tasks', { text: v.text, area: v.area, due: v.due ?? '', note: '' } as any, who, 'privado'); toast('Pendiente guardado') }} />
}
