import { useEffect, useState } from 'react'
import { add, remove, update, useList } from '../../data/store'
import type { Base, Person } from '../../data/types'
import { DAY_NAMES, addDays, fmt, mondayOf, parse, today } from '../../logic/dates'
import { PASS, clashText, clashes, slotClashes, TASK_ICON, TASK_KINDS, alertFor, cheer, classesOn, courseStats as uniStats, daysBetween, needText, nextTask, pending as pendingTasks, semesterAvg, slotText, studyPhrase, studyProgress, type Slot, type TaskKind } from '../../logic/uni'
import { occursOn, type Ev } from '../../logic/agenda'
import { dayScore, gp, useChecks, useHabits } from '../../logic/habits'
import { monthSummary, money, type Tx } from '../../logic/finance'
import { Section, toast } from '../../ui/kit'
import { Pomodoro } from '../../ui/Pomodoro'
import { FeHoy } from '../../ui/FeHoy'
import { FormSheet } from '../juntos/Form'
import { ListModule, type ListCfg } from './ListModule'

export type M = { who: Person; owner: Person }
const short = (d?: string) => d ? fmt(d, { day: 'numeric', month: 'short' }) : ''
const daysSince = (d: string) => Math.round((parse(today()).getTime() - parse(d).getTime()) / 864e5)
const num = (s: unknown) => Number(String(s ?? '').replace(',', '.').replace(/[^\d.]/g, '')) || 0

/* ---------------- Universidad ---------------- */
interface Course extends Base { name: string; credits: number; prof: string; sched: string; color?: string; campus?: string; slots?: Slot[] }
interface Grade extends Base { course: string; name: string; weight: number; grade?: number }
interface Topic { id: string; text: string; done?: boolean }
interface UniTask extends Base { title: string; kind: TaskKind; date: string; time?: string; course?: string; grade?: number; done?: boolean; topics?: Topic[] }
const COLORS: Record<string, string> = { Azul: '#2563EB', Verde: '#16A34A', Rosa: '#EC4899', Morado: '#7B5CD6', Naranja: '#F97316', Turquesa: '#14B8A6', Rojo: '#DC2626', Gris: '#475569' }
const COLOR_NAMES = Object.keys(COLORS)
const colorName = (hex?: string) => COLOR_NAMES.find(n => COLORS[n] === hex) ?? COLOR_NAMES[0]
const normTime = (s: unknown) => { const m = String(s ?? '').trim().match(/^(\d{1,2})(?:[:.h](\d{2}))?$/); return m ? `${String(Math.min(23, +m[1])).padStart(2, '0')}:${m[2] ?? '00'}` : '' }

export function courseStats(gs: Grade[]) { return uniStats(gs) }

function confetti() {
  if (typeof document === 'undefined') return
  const box = document.createElement('div'); box.className = 'uni-confetti'
  const cols = ['#FF2D55', '#F5B700', '#16A34A', '#2563EB', '#7B5CD6', '#EC4899']
  for (let i = 0; i < 36; i++) {
    const p = document.createElement('i')
    p.style.left = Math.random() * 100 + '%'; p.style.background = cols[i % cols.length]
    p.style.animationDelay = Math.random() * 0.4 + 's'; p.style.transform = `rotate(${Math.random() * 360}deg)`
    box.appendChild(p)
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 2400)
}

type UTab = 'hoy' | 'sem' | 'pend' | 'notas' | 'estudio'
export function Universidad({ who, owner }: M) {
  const ro = who !== owner
  const courses = useList<Course>('courses').filter(c => c.by === owner && (!ro || c.vis !== 'privado'))
  const grades = useList<Grade>('grades').filter(g => g.by === owner && (!ro || g.vis !== 'privado'))
  const tasks = useList<UniTask>('unitasks').filter(x => x.by === owner && (!ro || x.vis !== 'privado'))
  const events = useList<Ev>('events').filter(e => e.by === owner && e.kind === 'u' && (!ro || e.vis !== 'privado'))
  const [tab, setTab] = useState<UTab>('hoy')
  const [ed, setEd] = useState<Course | 'new' | null>(null)
  const [gEd, setGEd] = useState<{ c: Course; g?: Grade } | null>(null)
  const [sEd, setSEd] = useState<{ c: Course; i?: number } | null>(null)
  const [tEd, setTEd] = useState<UniTask | 'new' | null>(null)
  const [studyId, setStudyId] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const t = today()
  const cname = (id?: string) => courses.find(c => c.id === id)?.name ?? ''

  const upcoming: { e: Ev; d: string }[] = []
  for (let k = 0; k <= 21; k++) { const d = addDays(t, k); events.forEach(e => occursOn(e, d) && upcoming.push({ e, d })) }
  const agendaAsTasks = upcoming.map(({ e, d }) => ({ kind: (/^parcial/i.test(e.title) ? 'parcial' : /^tarea/i.test(e.title) ? 'tarea' : 'otro') as TaskKind, date: d, time: e.time }))
  const alert = alertFor([...tasks, ...agendaAsTasks], t)

  const stats = courses.map(c => ({ c, s: uniStats(grades.filter(g => g.course === c.id)) }))
  const sem = semesterAvg(stats.map(x => ({ avg: x.s.avg, credits: x.c.credits })))
  const color = (n: number | null) => n == null ? 'var(--label3)' : n >= 4 ? 'var(--green)' : n >= PASS ? '#F5B700' : 'var(--red)'
  const pend = pendingTasks(tasks)
  const study = tasks.find(x => x.id === studyId) ?? nextTask(tasks, t)

  const toggleDone = (x: UniTask) => {
    update<UniTask>('unitasks', x.id, { done: !x.done })
    if (!x.done) { toast(cheer()); confetti() }
  }
  const setTopics = (x: UniTask, topics: Topic[]) => update<UniTask>('unitasks', x.id, { topics })

  const ClassRow = ({ c, slot }: { c: Course; slot: Slot }) => <div className="row">
    <span className="uni-dot" style={{ background: c.color ?? 'var(--accent)' }} />
    <span className={'grow' + (slotClashes(clashList, c.id, c.slots?.indexOf(slot) ?? -1) ? ' slot-clash' : '')}>{c.name}<span className="sub">{slotText(slot)}{c.campus ? ' · ' + c.campus : ''}{c.prof ? ' · ' + c.prof : ''}</span></span>
  </div>
  const TaskRow = ({ x }: { x: UniTask }) => {
    const n = daysBetween(t, x.date)
    return <div className="row">
      <button aria-label={x.done ? 'Marcar pendiente' : 'Marcar hecho'} disabled={ro} onClick={() => toggleDone(x)} style={{ fontSize: 20 }}>{x.done ? '✅' : '⬜'}</button>
      <button className="grow" style={{ textAlign: 'left' }} disabled={ro} onClick={() => setTEd(x)}>
        <span className={x.done ? 'uni-done' : ''}>{TASK_ICON[x.kind]} {x.title}</span>
        <span className="sub">{[x.kind, cname(x.course), n === 0 ? 'hoy' : n === 1 ? 'mañana' : n < 0 && !x.done ? `vencido hace ${-n} d` : short(x.date), x.time, x.grade != null ? `nota ${x.grade}` : ''].filter(Boolean).join(' · ')}</span>
      </button>
      {!ro && !x.done && <button className="chip" onClick={() => { setStudyId(x.id); setTab('estudio') }}>Estudiar</button>}
    </div>
  }

  const clashList = clashes(courses)
  const today0 = classesOn(courses, t)
  const todayTasks = tasks.filter(x => x.date === t)
  const tabs: [UTab, string][] = [['hoy', 'Hoy'], ['sem', 'Semana'], ['pend', 'Pendientes'], ['notas', 'Notas'], ...(ro ? [] : [['estudio', 'Estudio'] as [UTab, string]])]
  const monday = mondayOf(t)

  return <>
    <div className={'uni-alert ' + alert.level} role="status">{alert.text}</div>
    {clashList.length > 0 && <div className="uni-clash" role="alert">{clashList.map((c, i) => <span key={i}>⚠️ Choque: {clashText(c)}</span>)}</div>}
    <div className="segmented scroll" style={{ marginBottom: 12 }}>{tabs.map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>

    {tab === 'hoy' && <>
      <Section title="Clases de hoy">
        <div className="group">
          {today0.map(({ c, slot }) => <ClassRow key={c.id + slot.start} c={c} slot={slot} />)}
          {!today0.length && <div className="row"><span className="grow det">{courses.some(c => c.slots?.length) ? 'Hoy no tienes clases 🎉' : 'Agrega el horario de tus materias (en Notas → materia)'}</span></div>}
        </div>
      </Section>
      {todayTasks.length > 0 && <Section title="Para hoy"><div className="group">{todayTasks.map(x => <TaskRow key={x.id} x={x} />)}</div></Section>}
    </>}

    {tab === 'sem' && <>{[0, 1, 2, 3, 4, 5, 6].map(i => {
      const d = addDays(monday, i), cl = classesOn(courses, d)
      return <Section key={d} title={DAY_NAMES[i] + (d === t ? ' · hoy' : '')}>
        <div className="group">
          {cl.map(({ c, slot }) => <ClassRow key={c.id + slot.start} c={c} slot={slot} />)}
          {!cl.length && <div className="row"><span className="grow det">Sin clases</span></div>}
        </div>
      </Section>
    })}</>}

    {tab === 'pend' && <>
      <Section title="Pendientes" footer={ro ? undefined : 'Lo nuevo es privado salvo que marques compartir.'}>
        <div className="group">
          {pend.map(x => <TaskRow key={x.id} x={x} />)}
          {!pend.length && <div className="row"><span className="grow det">¡Al día! 💜</span></div>}
          {!ro && <button className="row" onClick={() => setTEd('new')}><span className="grow" style={{ color: 'var(--accent)' }}>＋ Pendiente</span></button>}
        </div>
      </Section>
      {tasks.some(x => x.done) && <Section title="Hechos"><div className="group">{tasks.filter(x => x.done).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15).map(x => <TaskRow key={x.id} x={x} />)}</div></Section>}
      {upcoming.length > 0 && <Section title="De la Agenda" footer="Eventos tipo U de la Agenda.">
        <div className="group">{upcoming.slice(0, 6).map(({ e, d }) => <div key={e.id + d} className="row"><span>📌</span><span className="grow">{e.title}<span className="sub">{d === t ? 'Hoy' : fmt(d, { weekday: 'long', day: 'numeric', month: 'short' })}{e.time ? ' · ' + e.time : ''}</span></span></div>)}</div>
      </Section>}
    </>}

    {tab === 'notas' && <>
      <div className="grid2" style={{ marginBottom: 12 }}>
        <div className="card"><span className="kpi-l">Promedio del semestre</span><b className="num" style={{ fontSize: 30, color: color(sem) }}>{sem?.toFixed(2) ?? '—'}</b></div>
        <div className="card"><span className="kpi-l">Créditos</span><b className="num" style={{ fontSize: 30 }}>{courses.reduce((s, c) => s + (c.credits || 0), 0)}</b></div>
      </div>
      <Section title="Materias" footer="Toca una materia para ver cortes y notas. Se pasa con 3.0 (escala 0 a 5).">
        <div className="group">
          {stats.map(({ c, s }) => <div key={c.id}>
            <button className="row" onClick={() => setOpen(open === c.id ? null : c.id)}>
              <span className="grade-pill" style={{ background: color(s.avg) }}>{s.avg?.toFixed(1) ?? '—'}</span>
              <span className="grow">{c.name}<span className="sub">{[c.credits ? `${c.credits} créditos` : '', c.prof, c.campus, c.slots?.length ? '' : c.sched].filter(Boolean).join(' · ')}</span>
                <span className="sub">{s.w}% evaluado · {needText(s)}</span></span>
              <span className="chev">{open === c.id ? '⌄' : '›'}</span>
            </button>
            {open === c.id && <div className="subrows">
              {grades.filter(g => g.course === c.id).map(g => <button key={g.id} className="row" disabled={ro} onClick={() => setGEd({ c, g })}><span className="grow">{g.name}<span className="sub">{g.weight}%</span></span><b className="num" style={{ color: color(g.grade ?? null) }}>{g.grade ?? 'pendiente'}</b></button>)}
              {!ro && <button className="row" onClick={() => setGEd({ c })}><span className="grow" style={{ color: 'var(--accent)' }}>＋ Nota o corte</span></button>}
              {(c.slots ?? []).map((sl, i) => <button key={i} className="row" disabled={ro} onClick={() => setSEd({ c, i })}><span className={'grow det' + (slotClashes(clashList, c.id, i) ? ' slot-clash' : '')}>{slotClashes(clashList, c.id, i) ? '⚠️ ' : ''}{DAY_NAMES[sl.day]} · {slotText(sl)}</span></button>)}
              {!ro && <button className="row" onClick={() => setSEd({ c })}><span className="grow" style={{ color: 'var(--accent)' }}>＋ Horario (día y hora)</span></button>}
              {!ro && <button className="row" onClick={() => setEd(c)}><span className="grow det">Editar materia</span></button>}
            </div>}
          </div>)}
          {!courses.length && <div className="row"><span className="grow det">{ro ? 'Nada compartido todavía' : 'Agrega las materias del semestre'}</span></div>}
          {!ro && <button className="row" onClick={() => setEd('new')}><span className="grow" style={{ color: 'var(--accent)' }}>＋ Materia</span></button>}
        </div>
      </Section>
    </>}

    {tab === 'estudio' && (study ? <>
      <Section title="Modo estudio">
        <div className="card uni-study">
          <b>{TASK_ICON[study.kind]} {study.title}</b>
          <span className="sub" style={{ display: 'block' }}>{[study.kind, cname(study.course), daysBetween(t, study.date) === 0 ? 'hoy' : short(study.date), study.time].filter(Boolean).join(' · ')}</span>
          {(() => { const p = studyProgress(study.topics ?? []); return <>
            <p className="uni-phrase">{studyPhrase(p.pct)} <span className="det">({p.done}/{p.n})</span></p>
            <div className="pomo-bar"><i style={{ width: p.pct + '%' }} /></div>
          </> })()}
        </div>
        <div className="group" style={{ marginTop: 10 }}>
          {(study.topics ?? []).map(tp => <div key={tp.id} className="row">
            <button aria-label="Repasado" style={{ fontSize: 20 }} onClick={() => setTopics(study, study.topics!.map(x => x.id === tp.id ? { ...x, done: !x.done } : x))}>{tp.done ? '✅' : '⬜'}</button>
            <span className={'grow' + (tp.done ? ' uni-done' : '')}>{tp.text}</span>
            <button aria-label="Quitar tema" className="det" onClick={() => setTopics(study, study.topics!.filter(x => x.id !== tp.id))}>✕</button>
          </div>)}
          <TopicAdd onAdd={text => setTopics(study, [...(study.topics ?? []), { id: Math.random().toString(36).slice(2, 9), text }])} />
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          {!study.done && <button className="btn" onClick={() => toggleDone(study)}>Marcar hecho</button>}
          {pend.length > 1 && <select className="field" value={study.id} onChange={e => setStudyId(e.target.value)}>{pend.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select>}
        </div>
      </Section>
      <Section title="Pomodoro"><Pomodoro /></Section>
    </> : <>
      <div className="card" style={{ marginBottom: 12 }}><b>¡Al día! 💜</b><span className="sub" style={{ display: 'block' }}>No hay pendientes para estudiar. Puedes usar el Pomodoro igual.</span></div>
      <Pomodoro />
    </>)}

    {ed && <FormSheet title={ed === 'new' ? 'Nueva materia' : 'Editar materia'} fields={[{ k: 'name', label: 'Materia', type: 'text', req: true }, { k: 'credits', label: 'Créditos', type: 'number' }, { k: 'prof', label: 'Profesor', type: 'text' }, { k: 'campus', label: 'Sede', type: 'text' }, { k: 'colorName', label: 'Color', type: 'select', options: COLOR_NAMES }, { k: 'sched', label: 'Horario (texto)', type: 'text', ph: 'Solo si no usas días y horas' }, { k: '_shared', label: 'El otro lo ve', type: 'toggle' }]}
      initial={ed === 'new' ? { _shared: false } : { ...ed, credits: String(ed.credits || ''), colorName: colorName(ed.color), _shared: ed.vis !== 'privado' }} onClose={() => setEd(null)}
      onDelete={ed !== 'new' ? () => { grades.filter(g => g.course === ed.id).forEach(g => remove('grades', g.id)); remove('courses', ed.id) } : undefined}
      onSave={({ _shared, colorName: cn, ...v }) => { const d = { ...v, credits: num(v.credits), color: COLORS[cn] }, vis = _shared ? 'compartido' : 'privado'; ed === 'new' ? add<Course>('courses', d as any, who, vis) : update<Course>('courses', ed.id, { ...d, vis } as any) }} />}
    {gEd && <FormSheet title={gEd.g ? 'Editar nota' : 'Nueva nota'} fields={[{ k: 'name', label: 'Corte o evaluación', type: 'text', req: true, ph: 'Primer corte' }, { k: 'weight', label: 'Porcentaje', type: 'number', req: true, ph: '30' }, { k: 'grade', label: 'Nota (0 a 5)', type: 'number', ph: 'Vacío si aún no sale' }]}
      initial={gEd.g ? { ...gEd.g, weight: String(gEd.g.weight), grade: gEd.g.grade != null ? String(gEd.g.grade) : '' } : {}} onClose={() => setGEd(null)}
      onDelete={gEd.g ? () => remove('grades', gEd.g!.id) : undefined}
      onSave={v => {
        const grade = String(v.grade ?? '').trim() === '' ? undefined : Math.min(5, num(v.grade))
        const d = { course: gEd.c.id, name: v.name, weight: num(v.weight), grade }
        gEd.g ? update<Grade>('grades', gEd.g.id, d) : add<Grade>('grades', d, who, gEd.c.vis)
      }} />}
    {sEd && (() => {
      const cur = sEd.i != null ? sEd.c.slots?.[sEd.i] : undefined
      const save = (slots: Slot[]) => update<Course>('courses', sEd.c.id, { slots } as any)
      return <FormSheet title={cur ? 'Editar horario' : 'Nuevo horario'} fields={[{ k: 'day', label: 'Día', type: 'select', options: DAY_NAMES }, { k: 'start', label: 'Inicio', type: 'text', req: true, ph: '08:00' }, { k: 'end', label: 'Fin', type: 'text', req: true, ph: '10:00' }, { k: 'room', label: 'Salón', type: 'text' }, { k: 'building', label: 'Bloque / edificio', type: 'text' }]}
        initial={cur ? { ...cur, day: DAY_NAMES[cur.day] } : {}} onClose={() => setSEd(null)}
        onDelete={cur ? () => save((sEd.c.slots ?? []).filter((_, i) => i !== sEd.i)) : undefined}
        onSave={v => {
          const slot: Slot = { day: Math.max(0, DAY_NAMES.indexOf(v.day)), start: normTime(v.start) || '00:00', end: normTime(v.end) || '00:00', room: v.room || undefined, building: v.building || undefined }
          const all = [...(sEd.c.slots ?? [])]
          cur ? all[sEd.i!] = slot : all.push(slot)
          save(all)
          const after = clashes(courses.map(c => c.id === sEd.c.id ? { ...c, slots: all } : c)).filter(x => (x.a.course === sEd.c.id && x.a.slot === (cur ? sEd.i! : all.length - 1)) || (x.b.course === sEd.c.id && x.b.slot === (cur ? sEd.i! : all.length - 1)))
          if (after.length) toast('⚠️ Guardado, pero choca: ' + clashText(after[0]))
        }} />
    })()}
    {tEd && <FormSheet title={tEd === 'new' ? 'Nuevo pendiente' : 'Editar pendiente'} fields={[{ k: 'kind', label: 'Tipo', type: 'select', options: TASK_KINDS }, { k: 'title', label: 'Qué es', type: 'text', req: true, ph: 'Parcial de cálculo' }, { k: 'date', label: 'Fecha', type: 'date', req: true }, { k: 'time', label: 'Hora', type: 'text', ph: '08:00' }, { k: 'courseName', label: 'Materia', type: 'select', options: ['—', ...courses.map(c => c.name)] }, { k: 'grade', label: 'Nota (0 a 5)', type: 'number', ph: 'Cuando salga' }, { k: '_shared', label: 'El otro lo ve', type: 'toggle' }]}
      initial={tEd === 'new' ? { date: t, _shared: false } : { ...tEd, courseName: cname(tEd.course) || '—', grade: tEd.grade != null ? String(tEd.grade) : '', _shared: tEd.vis !== 'privado' }} onClose={() => setTEd(null)}
      onDelete={tEd !== 'new' ? () => remove('unitasks', tEd.id) : undefined}
      onSave={({ _shared, courseName, ...v }) => {
        const grade = String(v.grade ?? '').trim() === '' ? undefined : Math.min(5, num(v.grade))
        const d = { title: v.title, kind: v.kind, date: v.date, time: normTime(v.time) || undefined, course: courses.find(c => c.name === courseName)?.id, grade }, vis = _shared ? 'compartido' : 'privado'
        tEd === 'new' ? add<UniTask>('unitasks', { ...d, done: false } as any, who, vis) : update<UniTask>('unitasks', tEd.id, { ...d, vis } as any)
      }} />}
  </>
}

function TopicAdd({ onAdd }: { onAdd: (t: string) => void }) {
  const [v, setV] = useState('')
  const go = () => { if (v.trim()) { onAdd(v.trim()); setV('') } }
  return <div className="row">
    <input className="field grow" style={{ textAlign: 'left' }} placeholder="＋ Tema a repasar" value={v} onChange={e => setV(e.target.value)} onKeyDown={e => e.key === 'Enter' && go()} />
    <button className="chip" onClick={go}>Añadir</button>
  </div>
}

/* ---------------- Fe ---------------- */
interface Prayer extends Base { text: string; for: string; answered?: string; note: string }
interface Devo extends Base { date: string; passage: string; note: string }
const prayerCfg: ListCfg<Prayer> = {
  col: 'prayers', addLabel: 'Petición de oración', empty: 'Escribe por qué estás orando',
  fields: [{ k: 'text', label: 'Petición', type: 'text', req: true }, { k: 'for', label: 'Por', type: 'text', ph: 'Persona o situación' }, { k: 'answered', label: 'Respondida el', type: 'date' }, { k: 'note', label: 'Cómo respondió Dios', type: 'area' }],
  title: p => p.text, sub: p => [p.for, p.answered ? `respondida ${short(p.answered)} 🙌` : ''].filter(Boolean).join(' · '), icon: p => p.answered ? '🙌' : '🙏',
  groups: [{ label: 'Orando', test: p => !p.answered }, { label: 'Respondidas', test: p => !!p.answered }],
}
const devoCfg: ListCfg<Devo> = {
  col: 'devos', addLabel: 'Devocional de hoy', empty: 'Registra tu lectura',
  fields: [{ k: 'date', label: 'Fecha', type: 'date', req: true }, { k: 'passage', label: 'Pasaje', type: 'text', req: true, ph: 'Salmo 23' }, { k: 'note', label: 'Lo que Dios me habló', type: 'area' }],
  title: d => d.passage, sub: d => `${short(d.date)}${d.note ? ' · ' + d.note : ''}`, icon: () => '📖',
  sort: (a, b) => b.date.localeCompare(a.date), defaults: () => ({ date: today() }),
}
interface SavedVerse extends Base { ref: string; text: string }
const verseCfg: ListCfg<SavedVerse> = {
  col: 'verses', addLabel: 'Versículo propio', empty: 'Guarda versículos desde la pestaña Hoy',
  fields: [{ k: 'ref', label: 'Cita', type: 'text', req: true, ph: 'Salmo 23:1' }, { k: 'text', label: 'Texto', type: 'area', req: true }],
  title: v => v.ref, sub: v => v.text, icon: () => '📖', shared: false,
}
export function Fe({ who, owner }: M) {
  const [tab, setTab] = useState<'hoy' | 'dev' | 'ora' | 'gua'>('hoy')
  const tabs: [typeof tab, string][] = [['hoy', 'Hoy'], ['dev', 'Devocional'], ['ora', 'Oración'], ['gua', 'Guardados']]
  return <>
    <div className="segmented" style={{ marginBottom: 12 }}>{tabs.map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
    {tab === 'hoy' ? (who === owner ? <FeHoy who={who} /> : <div className="card det">El versículo del día es de cada quien. Mira la pestaña Guardados.</div>)
      : tab === 'dev' ? <ListModule cfg={devoCfg} who={who} owner={owner} header={items => {
      const set = new Set(items.map(i => i.date)); let n = 0; for (let d = set.has(today()) ? today() : addDays(today(), -1); set.has(d); d = addDays(d, -1)) n++
      const month = items.filter(i => i.date.startsWith(today().slice(0, 7))).length
      return <div className="grid2"><div className="card"><span className="kpi-l">Racha</span><b className="num" style={{ fontSize: 28 }}>{n} 🔥</b></div><div className="card"><span className="kpi-l">Este mes</span><b className="num" style={{ fontSize: 28 }}>{month} 📖</b></div></div>
    }} /> : tab === 'ora' ? <ListModule cfg={prayerCfg} who={who} owner={owner} /> : <ListModule cfg={verseCfg} who={who} owner={owner} />}
  </>
}

/* ---------------- Taller ---------------- */
export { Taller } from './Taller'

/* ---------------- Salud ---------------- */
interface Health extends Base { date: string; type: string; value: string; note: string }
const H_TYPES = ['Ejercicio', 'Peso', 'Sueño', 'Cita médica', 'Medicamento', 'Otro']
const H_IC: Record<string, string> = { Ejercicio: '🏃', Peso: '⚖️', Sueño: '😴', 'Cita médica': '🩺', Medicamento: '💊', Otro: '•' }
const healthCfg: ListCfg<Health> = {
  col: 'health', addLabel: 'Registro', shared: false,
  fields: [{ k: 'type', label: 'Tipo', type: 'select', options: H_TYPES }, { k: 'date', label: 'Fecha', type: 'date', req: true }, { k: 'value', label: 'Valor', type: 'text', ph: '45 min, 72.5 kg, 7 h…' }, { k: 'note', label: 'Nota', type: 'text' }],
  title: h => `${h.type}${h.value ? ': ' + h.value : ''}`, sub: h => `${short(h.date)}${h.note ? ' · ' + h.note : ''}`, icon: h => H_IC[h.type] ?? '•',
  sort: (a, b) => b.date.localeCompare(a.date) || b.ts - a.ts, defaults: () => ({ date: today() }),
}
export function Salud({ who, owner }: M) {
  return <ListModule cfg={healthCfg} who={who} owner={owner} header={items => {
    const mon = mondayOf(today())
    const workouts = items.filter(i => i.type === 'Ejercicio' && i.date >= mon).length
    const weights = items.filter(i => i.type === 'Peso' && num(i.value)).sort((a, b) => a.date.localeCompare(b.date)).slice(-12)
    const sleep = items.filter(i => i.type === 'Sueño' && i.date >= addDays(today(), -7)).map(i => num(i.value)).filter(Boolean)
    const ws = weights.map(w => num(w.value)), lo = Math.min(...ws), hi = Math.max(...ws)
    return <>
      <div className="grid3">
        <div className="card"><span className="kpi-l">Ejercicio semana</span><b className="num" style={{ fontSize: 24 }}>{workouts}</b></div>
        <div className="card"><span className="kpi-l">Peso</span><b className="num" style={{ fontSize: 24 }}>{weights.length ? weights[weights.length - 1].value : '—'}</b></div>
        <div className="card"><span className="kpi-l">Sueño prom.</span><b className="num" style={{ fontSize: 24 }}>{sleep.length ? (sleep.reduce((a, b) => a + b, 0) / sleep.length).toFixed(1) + ' h' : '—'}</b></div>
      </div>
      {ws.length > 1 && <div className="card" style={{ marginTop: 10 }}><span className="kpi-l">Peso (últimos registros)</span>
        <svg viewBox="0 0 100 30" className="spark" preserveAspectRatio="none"><polyline fill="none" stroke="var(--accent)" strokeWidth="1.5" points={ws.map((w, i) => `${i / (ws.length - 1) * 100},${hi === lo ? 15 : 28 - (w - lo) / (hi - lo) * 26}`).join(' ')} /></svg>
        <span className="sub">{lo} – {hi}</span></div>}
    </>
  }} />
}

/* ---------------- Proyectos ---------------- */
interface Project extends Base { name: string; area: string; progress: string; next: string; due: string; status: string }
const projCfg: ListCfg<Project> = {
  col: 'projects', addLabel: 'Proyecto',
  fields: [{ k: 'name', label: 'Proyecto o meta', type: 'text', req: true }, { k: 'area', label: 'Área', type: 'select', options: ['Crecimiento', 'Trabajo', 'Iglesia', 'Finanzas', 'Estudio', 'Personal'] }, { k: 'status', label: 'Estado', type: 'select', options: ['Activo', 'En pausa', 'Terminado'] }, { k: 'progress', label: 'Avance (%)', type: 'number', ph: '0' }, { k: 'next', label: 'Siguiente paso', type: 'text' }, { k: 'due', label: 'Fecha meta', type: 'date' }],
  title: p => p.name, icon: p => p.status === 'Terminado' ? '🏁' : p.status === 'En pausa' ? '⏸️' : '🚀',
  sub: p => <><span className="goalbar"><i style={{ width: `${Math.min(100, num(p.progress))}%`, background: 'var(--accent)' }} /></span>{[p.area, `${num(p.progress)}%`, p.next && `→ ${p.next}`, p.due && `meta ${short(p.due)}`].filter(Boolean).join(' · ')}</>,
  groups: [{ label: 'Activos', test: p => p.status === 'Activo' }, { label: 'En pausa', test: p => p.status === 'En pausa' }, { label: 'Terminados', test: p => p.status === 'Terminado' }],
}
export const Proyectos = ({ who, owner }: M) => <ListModule cfg={projCfg} who={who} owner={owner} />

/* ---------------- Amigos ---------------- */
interface Friend extends Base { name: string; last: string; every: string; note: string }
const EVERY: Record<string, number> = { Semanal: 7, Quincenal: 15, Mensual: 30, Trimestral: 90 }
export function Amigos({ who, owner }: M) {
  const cfg: ListCfg<Friend> = {
    col: 'friends', addLabel: 'Amigo', shared: false, footer: 'Te avisa cuando llevas mucho sin hablar con alguien.',
    fields: [{ k: 'name', label: 'Nombre', type: 'text', req: true }, { k: 'every', label: 'Hablar cada', type: 'select', options: Object.keys(EVERY) }, { k: 'last', label: 'Última vez', type: 'date' }, { k: 'note', label: 'Para no olvidar', type: 'area' }],
    title: f => f.name, icon: f => f.last && daysSince(f.last) > (EVERY[f.every] ?? 30) ? '⏰' : '🤝',
    sub: f => f.last ? `hace ${daysSince(f.last)} días · ${f.every.toLowerCase()}` : 'sin registrar',
    sort: (a, b) => ((b.last ? daysSince(b.last) : 999) - (EVERY[b.every] ?? 30)) - ((a.last ? daysSince(a.last) : 999) - (EVERY[a.every] ?? 30)),
    right: f => who === owner ? <span className="btn" role="button" onClick={e => { e.stopPropagation(); update<Friend>('friends', f.id, { last: today() }); toast(`Anotado: hablaste con ${f.name}`) }}>Hablamos</span> : null,
  }
  return <ListModule cfg={cfg} who={who} owner={owner} />
}

/* ---------------- Trabajo e Iglesia ---------------- */
interface Task extends Base { text: string; area: string; due: string; done?: boolean; note: string }
const taskCfg = (area: string): ListCfg<Task> => ({
  col: 'tasks', addLabel: 'Pendiente',
  fields: [{ k: 'text', label: 'Pendiente', type: 'text', req: true }, { k: 'due', label: 'Para', type: 'date' }, { k: 'note', label: 'Notas', type: 'area' }],
  defaults: () => ({ area }),
  title: t => <span style={t.done ? { textDecoration: 'line-through', color: 'var(--label3)' } : undefined}>{t.text}</span>,
  sub: t => t.due ? (t.due < today() && !t.done ? `⚠️ vencido ${short(t.due)}` : short(t.due)) : '',
  sort: (a, b) => (a.due || '9').localeCompare(b.due || '9'),
  right: t => <span className={'tcheck' + (t.done ? ' on' : '')} role="button" onClick={e => { e.stopPropagation(); update<Task>('tasks', t.id, { done: !t.done }) }}>{t.done ? '✓' : ''}</span>,
  groups: [{ label: 'Pendientes', test: t => t.area === area && !t.done }, { label: 'Hechos', test: t => t.area === area && !!t.done }],
})
const T_TRABAJO = taskCfg('Trabajo'), T_IGLESIA = taskCfg('Iglesia')
export const Trabajo = ({ who, owner }: M) => <ListModule cfg={T_TRABAJO} who={who} owner={owner} />
export const Iglesia = ({ who, owner }: M) => <ListModule cfg={T_IGLESIA} who={who} owner={owner} />

/* ---------------- Paddock: F1 y Barça ---------------- */
interface F1Race { round: string; raceName: string; date: string; time?: string; Circuit: { circuitName: string; Location: { country: string } } }
interface Standing { position: string; points: string; Driver: { givenName: string; familyName: string }; Constructors: { name: string }[] }
const F1 = 'https://api.jolpi.ca/ergast/f1'
async function getJSON(u: string) { const r = await fetch(u); if (!r.ok) throw new Error(String(r.status)); return r.json() }
function useF1() {
  const [s, setS] = useState<{ next?: F1Race; season?: string; standings?: Standing[]; sSeason?: string; err?: boolean }>({})
  useEffect(() => {
    (async () => {
      try {
        const sched = await getJSON(`${F1}/current.json`)
        const races: F1Race[] = sched.MRData.RaceTable.Races
        const next = races.find(r => r.date >= today())
        let st = await getJSON(`${F1}/current/driverStandings.json`)
        let list = st.MRData.StandingsTable.StandingsLists[0]
        if (!list) { st = await getJSON(`${F1}/${Number(sched.MRData.RaceTable.season) - 1}/driverStandings.json`); list = st.MRData.StandingsTable.StandingsLists[0] }
        setS({ next, season: sched.MRData.RaceTable.season, standings: list?.DriverStandings?.slice(0, 10), sSeason: list?.season })
      } catch { setS({ err: true }) }
    })()
  }, [])
  return s
}
interface Match extends Base { rival: string; date: string; comp: string; home: string; result: string; pred: string }
const matchCfg: ListCfg<Match> = {
  col: 'matches', addLabel: 'Partido', footer: 'Anota partidos, tu pronóstico y el resultado.',
  fields: [{ k: 'rival', label: 'Rival', type: 'text', req: true }, { k: 'date', label: 'Fecha', type: 'date', req: true }, { k: 'comp', label: 'Competición', type: 'select', options: ['LaLiga', 'Champions', 'Copa del Rey', 'Supercopa', 'Amistoso'] }, { k: 'home', label: 'Condición', type: 'select', options: ['Local', 'Visitante'] }, { k: 'pred', label: 'Mi pronóstico', type: 'text', ph: '2-1' }, { k: 'result', label: 'Resultado', type: 'text', ph: '3-1' }],
  title: m => `${m.home === 'Local' ? 'Barça vs ' + m.rival : m.rival + ' vs Barça'}`, icon: () => '🔵🔴',
  sub: m => [short(m.date), m.comp, m.pred && `pronóstico ${m.pred}`, m.result && `final ${m.result}${m.pred && m.pred.replace(/\s/g, '') === m.result.replace(/\s/g, '') ? ' 🎯' : ''}`].filter(Boolean).join(' · '),
  sort: (a, b) => b.date.localeCompare(a.date), defaults: () => ({ date: today() }),
  groups: [{ label: 'Próximos', test: m => m.date >= today() && !m.result }, { label: 'Jugados', test: m => m.date < today() || !!m.result }],
}
export function Paddock({ who, owner }: M) {
  const [tab, setTab] = useState<'f1' | 'barca'>('f1')
  const f1 = useF1()
  return <>
    <div className="segmented" style={{ marginBottom: 12 }}><button aria-pressed={tab === 'f1'} onClick={() => setTab('f1')}>🏎️ Fórmula 1</button><button aria-pressed={tab === 'barca'} onClick={() => setTab('barca')}>🔵🔴 Barça</button></div>
    {tab === 'f1' && <>
      {f1.err && <div className="empty">No se pudo cargar la F1 (sin conexión)</div>}
      {!f1.err && !f1.season && <div className="empty">Cargando…</div>}
      {f1.season && <div className="card fin-hero">
        <span className="kpi-l">Próximo Gran Premio · {f1.season}</span>
        {f1.next ? <><b>{f1.next.raceName}</b><span className="sub">{f1.next.Circuit.circuitName} · {fmt(f1.next.date, { weekday: 'long', day: 'numeric', month: 'long' })}{f1.next.time ? ' · ' + new Date(`${f1.next.date}T${f1.next.time}`).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }) : ''}</span>
          <span className="sub">Faltan {Math.max(0, Math.ceil((parse(f1.next.date).getTime() - parse(today()).getTime()) / 864e5))} días · ronda {f1.next.round}</span></> : <span className="sub">El calendario de la temporada aún no está publicado</span>}
      </div>}
      {f1.standings && <Section title={`Campeonato de pilotos ${f1.sSeason}`} footer="Datos de la API pública Jolpica (Ergast).">
        <div className="group">{f1.standings.map(s => <div key={s.position} className="row"><b className="num" style={{ width: 22 }}>{s.position}</b><span className="grow">{s.Driver.givenName} {s.Driver.familyName}<span className="sub">{s.Constructors[0]?.name}</span></span><span className="num det">{s.points}</span></div>)}</div>
      </Section>}
    </>}
    {tab === 'barca' && <ListModule cfg={matchCfg} who={who} owner={owner} />}
  </>
}

/* ---------------- Revisión del domingo ---------------- */
interface Review extends Base { week: string; score: string; wins: string; lessons: string; next: string; thanks: string }
export function Revision({ who, owner }: M) {
  const habits = useHabits(), checks = useChecks()
  const txs = useList<Tx>('tx').filter(t => t.by === owner)
  const outings = useList<Base & { doneOn?: string }>('outings')
  const mon = mondayOf(today()), sun = addDays(mon, 6)
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i)).filter(d => d <= today())
  const pct = days.length ? Math.round(days.reduce((s, d) => { const x = dayScore(habits, checks, owner, d); return s + (x.max ? x.pts / x.max : 0) }, 0) / days.length * 100) : 0
  const g = gp(habits, checks, mon)
  const spent = txs.filter(t => t.type === 'gasto' && t.date >= mon && t.date <= sun).reduce((s, t) => s + t.amount, 0)
  const outs = outings.filter(o => o.doneOn && o.doneOn >= mon && o.doneOn <= sun).length
  const cfg: ListCfg<Review> = {
    col: 'reviews', addLabel: 'Revisión de esta semana', shared: false,
    fields: [{ k: 'week', label: 'Semana del', type: 'date', req: true }, { k: 'score', label: 'Nota de la semana (1-10)', type: 'number' }, { k: 'wins', label: '¿Qué salió bien?', type: 'area' }, { k: 'lessons', label: '¿Qué aprendí o mejoro?', type: 'area' }, { k: 'next', label: 'Prioridades de la próxima semana', type: 'area' }, { k: 'thanks', label: 'Gratitud', type: 'area' }],
    title: r => `Semana del ${short(r.week)}`, sub: r => [r.score && `${r.score}/10`, r.wins].filter(Boolean).join(' · '), icon: () => '📝',
    sort: (a, b) => b.week.localeCompare(a.week), defaults: () => ({ week: mon }),
  }
  return <>
    <div className="card fin-hero">
      <span className="kpi-l">Tu semana en datos · {short(mon)} – {short(sun)}</span>
      <div className="grid2" style={{ marginTop: 6 }}>
        <span>✅ Hábitos <b className="num">{pct}%</b></span>
        <span>🏁 GP <b>{g.total[owner]} – {g.total[owner === 'j' ? 's' : 'j']}</b></span>
        {who === owner && <span>💸 Gastos <b className="num">{money(spent)}</b></span>}
        <span>🗺️ Salidas <b className="num">{outs}</b></span>
      </div>
    </div>
    {who === owner && new Date().getDay() === 0 && <p className="section-f">Es domingo: buen momento para tu revisión.</p>}
    <ListModule cfg={cfg} who={who} owner={owner} />
  </>
}
export { monthSummary }
