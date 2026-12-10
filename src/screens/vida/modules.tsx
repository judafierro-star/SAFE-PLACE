import { useEffect, useState } from 'react'
import { add, remove, update, useList } from '../../data/store'
import type { Base, Person } from '../../data/types'
import { addDays, fmt, mondayOf, parse, today } from '../../logic/dates'
import { occursOn, type Ev } from '../../logic/agenda'
import { dayScore, gp, useChecks, useHabits } from '../../logic/habits'
import { monthSummary, money, type Tx } from '../../logic/finance'
import { Section, toast } from '../../ui/kit'
import { FormSheet } from '../juntos/Form'
import { ListModule, type ListCfg } from './ListModule'

export type M = { who: Person; owner: Person }
const short = (d?: string) => d ? fmt(d, { day: 'numeric', month: 'short' }) : ''
const daysSince = (d: string) => Math.round((parse(today()).getTime() - parse(d).getTime()) / 864e5)
const num = (s: unknown) => Number(String(s ?? '').replace(',', '.').replace(/[^\d.]/g, '')) || 0

/* ---------------- Universidad ---------------- */
interface Course extends Base { name: string; credits: number; prof: string; sched: string }
interface Grade extends Base { course: string; name: string; weight: number; grade?: number }
const PASS = 3

export function courseStats(gs: Grade[]) {
  const graded = gs.filter(g => g.grade != null && !isNaN(g.grade))
  const w = graded.reduce((s, g) => s + g.weight, 0)
  const acc = graded.reduce((s, g) => s + g.grade! * g.weight, 0)
  const left = Math.max(0, 100 - gs.reduce((s, g) => s + g.weight, 0)) + gs.filter(g => g.grade == null).reduce((s, g) => s + g.weight, 0)
  const avg = w ? acc / w : null
  const need = left > 0 ? (PASS * 100 - acc) / left : null   // nota que falta en lo que queda para pasar con 3.0
  return { avg, acum: acc / 100, w, left, need }
}

export function Universidad({ who, owner }: M) {
  const ro = who !== owner
  const courses = useList<Course>('courses').filter(c => c.by === owner && (!ro || c.vis !== 'privado'))
  const grades = useList<Grade>('grades').filter(g => g.by === owner)
  const events = useList<Ev>('events').filter(e => e.by === owner && e.kind === 'u' && (!ro || e.vis !== 'privado'))
  const [ed, setEd] = useState<Course | 'new' | null>(null)
  const [gEd, setGEd] = useState<{ c: Course; g?: Grade } | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const t = today()
  const upcoming: { e: Ev; d: string }[] = []
  for (let k = 0; k <= 21; k++) { const d = addDays(t, k); events.forEach(e => occursOn(e, d) && upcoming.push({ e, d })) }
  const stats = courses.map(c => ({ c, s: courseStats(grades.filter(g => g.course === c.id)) }))
  const withAvg = stats.filter(x => x.s.avg != null)
  const credits = withAvg.reduce((s, x) => s + (x.c.credits || 1), 0)
  const sem = credits ? withAvg.reduce((s, x) => s + x.s.avg! * (x.c.credits || 1), 0) / credits : null
  const color = (n: number | null) => n == null ? 'var(--label3)' : n >= 4 ? 'var(--green)' : n >= PASS ? '#F5B700' : 'var(--red)'

  return <>
    <div className="grid2">
      <div className="card"><span className="kpi-l">Promedio del semestre</span><b className="num" style={{ fontSize: 30, color: color(sem) }}>{sem?.toFixed(2) ?? '—'}</b></div>
      <div className="card"><span className="kpi-l">Entregas en 3 semanas</span><b className="num" style={{ fontSize: 30 }}>{upcoming.length}</b></div>
    </div>
    {upcoming.length > 0 && <Section title="Próximas entregas y parciales" footer="Salen de la Agenda (tipo U).">
      <div className="group">{upcoming.slice(0, 6).map(({ e, d }) => <div key={e.id + d} className="row"><span>📌</span><span className="grow">{e.title}<span className="sub">{d === t ? 'Hoy' : fmt(d, { weekday: 'long', day: 'numeric', month: 'short' })}{e.time ? ' · ' + e.time : ''}</span></span></div>)}</div>
    </Section>}
    <Section title="Materias" footer="Toca una materia para ver y poner notas. Se pasa con 3.0.">
      <div className="group">
        {stats.map(({ c, s }) => <div key={c.id}>
          <button className="row" onClick={() => setOpen(open === c.id ? null : c.id)}>
            <span className="grade-pill" style={{ background: color(s.avg) }}>{s.avg?.toFixed(1) ?? '—'}</span>
            <span className="grow">{c.name}<span className="sub">{[c.credits ? `${c.credits} créditos` : '', c.prof, c.sched].filter(Boolean).join(' · ')}</span>
              <span className="sub">{s.w}% evaluado{s.need != null && s.left > 0 ? ` · necesita ${Math.max(0, s.need).toFixed(1)} en el ${Math.round(s.left)}% que falta` : ''}{s.need != null && s.need > 5 ? ' ⚠️' : ''}</span></span>
            <span className="chev">{open === c.id ? '⌄' : '›'}</span>
          </button>
          {open === c.id && <div className="subrows">
            {grades.filter(g => g.course === c.id).map(g => <button key={g.id} className="row" disabled={ro} onClick={() => setGEd({ c, g })}><span className="grow">{g.name}<span className="sub">{g.weight}%</span></span><b className="num" style={{ color: color(g.grade ?? null) }}>{g.grade ?? 'pendiente'}</b></button>)}
            {!ro && <button className="row" onClick={() => setGEd({ c })}><span className="grow" style={{ color: 'var(--accent)' }}>＋ Nota o corte</span></button>}
            {!ro && <button className="row" onClick={() => setEd(c)}><span className="grow det">Editar materia</span></button>}
          </div>}
        </div>)}
        {!courses.length && <div className="row"><span className="grow det">{ro ? 'Nada compartido todavía' : 'Agrega las materias del semestre'}</span></div>}
        {!ro && <button className="row" onClick={() => setEd('new')}><span className="grow" style={{ color: 'var(--accent)' }}>＋ Materia</span></button>}
      </div>
    </Section>
    {ed && <FormSheet title={ed === 'new' ? 'Nueva materia' : 'Editar materia'} fields={[{ k: 'name', label: 'Materia', type: 'text', req: true }, { k: 'credits', label: 'Créditos', type: 'number' }, { k: 'prof', label: 'Profesor', type: 'text' }, { k: 'sched', label: 'Horario', type: 'text', ph: 'Lun y Mié 8:00' }, { k: '_shared', label: 'El otro lo ve', type: 'toggle' }]}
      initial={ed === 'new' ? { _shared: true } : { ...ed, credits: String(ed.credits || ''), _shared: ed.vis !== 'privado' }} onClose={() => setEd(null)}
      onDelete={ed !== 'new' ? () => { grades.filter(g => g.course === ed.id).forEach(g => remove('grades', g.id)); remove('courses', ed.id) } : undefined}
      onSave={({ _shared, ...v }) => { const d = { ...v, credits: num(v.credits) }, vis = _shared ? 'compartido' : 'privado'; ed === 'new' ? add<Course>('courses', d as any, who, vis) : update<Course>('courses', ed.id, { ...d, vis } as any) }} />}
    {gEd && <FormSheet title={gEd.g ? 'Editar nota' : 'Nueva nota'} fields={[{ k: 'name', label: 'Evaluación', type: 'text', req: true, ph: 'Parcial 1' }, { k: 'weight', label: 'Porcentaje', type: 'number', req: true, ph: '30' }, { k: 'grade', label: 'Nota (0 a 5)', type: 'number', ph: 'Vacío si aún no sale' }]}
      initial={gEd.g ? { ...gEd.g, weight: String(gEd.g.weight), grade: gEd.g.grade != null ? String(gEd.g.grade) : '' } : {}} onClose={() => setGEd(null)}
      onDelete={gEd.g ? () => remove('grades', gEd.g!.id) : undefined}
      onSave={v => {
        const grade = String(v.grade ?? '').trim() === '' ? undefined : Math.min(5, num(v.grade))
        const d = { course: gEd.c.id, name: v.name, weight: num(v.weight), grade }
        gEd.g ? update<Grade>('grades', gEd.g.id, d) : add<Grade>('grades', d, who, gEd.c.vis)
      }} />}
  </>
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
export function Fe({ who, owner }: M) {
  const [tab, setTab] = useState<'dev' | 'ora'>('dev')
  return <>
    <div className="segmented" style={{ marginBottom: 12 }}><button aria-pressed={tab === 'dev'} onClick={() => setTab('dev')}>Devocional</button><button aria-pressed={tab === 'ora'} onClick={() => setTab('ora')}>Oración</button></div>
    {tab === 'dev' ? <ListModule cfg={devoCfg} who={who} owner={owner} header={items => {
      const set = new Set(items.map(i => i.date)); let n = 0; for (let d = set.has(today()) ? today() : addDays(today(), -1); set.has(d); d = addDays(d, -1)) n++
      const month = items.filter(i => i.date.startsWith(today().slice(0, 7))).length
      return <div className="grid2"><div className="card"><span className="kpi-l">Racha</span><b className="num" style={{ fontSize: 28 }}>{n} 🔥</b></div><div className="card"><span className="kpi-l">Este mes</span><b className="num" style={{ fontSize: 28 }}>{month} 📖</b></div></div>
    }} /> : <ListModule cfg={prayerCfg} who={who} owner={owner} />}
  </>
}

/* ---------------- Taller ---------------- */
interface Craft extends Base { name: string; status: string; img?: string; note: string; for: string }
const craftCfg: ListCfg<Craft> = {
  col: 'crafts', addLabel: 'Proyecto', empty: 'Ideas, encargos y lo que estás creando',
  fields: [{ k: 'name', label: 'Proyecto', type: 'text', req: true }, { k: 'status', label: 'Estado', type: 'select', options: ['Idea', 'En proceso', 'Terminado'] }, { k: 'for', label: 'Para', type: 'text', ph: 'Encargo, regalo…' }, { k: 'img', label: 'Agregar foto', type: 'img' }, { k: 'note', label: 'Materiales y notas', type: 'area' }],
  title: c => c.name, sub: c => [c.for, c.note].filter(Boolean).join(' · '), icon: c => c.status === 'Terminado' ? '✅' : c.status === 'Idea' ? '💡' : '🎨',
  right: c => c.img ? <img className="thumb" src={c.img} alt="" /> : null,
  groups: [{ label: 'En proceso', test: c => c.status === 'En proceso' }, { label: 'Ideas', test: c => c.status === 'Idea' }, { label: 'Terminados', test: c => c.status === 'Terminado' }],
}
export const Taller = ({ who, owner }: M) => <ListModule cfg={craftCfg} who={who} owner={owner} />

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
