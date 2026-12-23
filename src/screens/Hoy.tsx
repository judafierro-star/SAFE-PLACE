import { GPResult } from '../ui/GPResult'
import { LevelBadge } from '../ui/LevelBadge'
import { FeHoy, FraseDia } from '../ui/FeHoy'
import { Mensajitos } from '../ui/Mensajitos'
import { LegalCountdown } from '../ui/Legal'
import { MiDia } from '../ui/MiDia'
import { Pomodoro } from '../ui/Pomodoro'
import { useList } from '../data/store'
import { monthSummary, money, type Tx } from '../logic/finance'
import { unseenCount, usePosts } from '../logic/posts'
import { lazy, Suspense, useState } from 'react'
import type { Person } from '../data/types'
import { useProfiles } from '../auth/session'
import { visibleTo } from '../data/store'
import { mondayOf, today } from '../logic/dates'
import { dayScore, gp, gpName, habitsFor, isDone, streak, useChecks, useHabits, valueOf } from '../logic/habits'
import { lowDays, moodInfo, moodOf, useMoods } from '../logic/mood'
import { useNav } from '../ui/nav'
import { HabitList } from './habits/HabitList'
import { MoodChip, MoodSheet } from './mood/Mood'
import { dayOccs, useEvents, warnings, type Ev } from '../logic/agenda'
import { useSettings } from '../data/settings'
import { OccList } from './agenda/Agenda'
import { EventSheet } from './agenda/EventSheet'
import { Parrilla } from '../ui/alma/Parrilla'
import { Pregunta } from '../ui/alma/Pregunta'
import { Board, EmptyCow, Note, PetRow, Sky, saludoDe } from '../ui/alma/Saimar'

const Tarjeta = lazy(() => import('./regalo/Tarjeta'))

/** Eventos de hoy y avisos próximos de `who`. */
function useAgendaToday(who: Person) {
  const events = useEvents(), { since } = useSettings()
  return { occs: dayOccs(events, who, today(), since), warns: warnings(events, who, today()).filter(w => w.days > 0 && w.days <= 3) }
}
function AgendaToday({ who }: { who: Person }) {
  const { occs } = useAgendaToday(who), names = useProfiles()
  const [open, setOpen] = useState<Ev | null>(null)
  return <><OccList list={occs} who={who} names={names} onOpen={setOpen} empty="Nada en la agenda hoy" />{open && <EventSheet who={who} ev={open} date={today()} onClose={() => setOpen(null)} />}</>
}

const fmtDate = () => { const s = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }); return s[0].toUpperCase() + s.slice(1) }

export function Hoy({ who, onNosotros }: { who: Person; onNosotros?: () => void }) {
  return <>{onNosotros && <WallNotice who={who} onGo={onNosotros} />}<GPResult who={who} />{who === 'j' ? <HoyJuanda /> : <HoySaimar />}<LevelBadge who={who} /></>
}

function BalanceKpi() {
  const txs = useList<Tx>('tx').filter(t => t.by === 'j')
  const s = monthSummary(txs, today().slice(0, 7))
  return <Kpi label="Balance mes" value={money(s.net)} foot={`+${money(s.inc)} · −${money(s.exp).replace('$', '$')}`} />
}

function WallNotice({ who, onGo }: { who: Person; onGo: () => void }) {
  const n = unseenCount(usePosts(), who)
  const other = useProfiles()[who === 'j' ? 's' : 'j'].name
  if (!n) return null
  return <button className="card notice" onClick={onGo}><span style={{ fontSize: 26 }}>💌</span><span className="grow"><b>{other} te dejó {n === 1 ? 'un mensaje' : `${n} mensajes`}</b><span className="sub">Toca para ver el muro</span></span><span className="chev">›</span></button>
}

/** Lo que ve `viewer` de los hábitos de `p` hoy (respeta lo privado). */
function useDay(p: Person, viewer: Person) {
  const habits = useHabits(), c = useChecks()
  const seen = visibleTo(habits, viewer)
  const s = dayScore(seen, c, p, today())
  return { ...s, pct: s.max ? s.pts / s.max : 0, streak: streak(seen, c, p) }
}

function GPMini({ who }: { who: Person }) {
  const { push } = useNav()
  const names = useProfiles()
  const g = gp(useHabits(), useChecks(), mondayOf(today()))
  const lead: Person = g.total.j >= g.total.s ? 'j' : 's'
  return (
    <button className="card gpmini" onClick={() => push('carrera')}>
      <span className="kpi-l">{gpName(g.mon)}</span>
      <div className="gprow">
        {(['j', 's'] as Person[]).map(p => (
          <span key={p} className={p === lead && g.total[p] > 0 ? 'lead' : ''}><b className="num">{g.total[p]}</b> {names[p].name}</span>
        ))}
      </div>
      <span className="sub">{who === 'j' ? 'Ver tabla, sectores y campeonato ›' : 'Ver la carrera de la semana ›'}</span>
    </button>
  )
}

/* ================= Juanda · Pit Wall ================= */
function HoyJuanda() {
  const p = useProfiles()
  const me = useDay('j', 'j'), sai = useDay('s', 'j')
  const moods = useMoods()
  const habits = useHabits(), c = useChecks()
  const [mood, setMood] = useState(false)
  const saiMood = moodOf(moods, 's'), low = lowDays(moods, 's')
  const now = new Date().toTimeString().slice(0, 5)
  const late = habitsFor(habits, 'j', today()).filter(h => h.remindAt && h.remindAt <= now && !isDone(h, valueOf(c, 'j', today(), h.id)))
  const alerts: { t: string; s?: string; c?: string }[] = []
  if (saiMood && saiMood.v <= 2) alerts.push({ t: `${p.s.name} se siente ${moodInfo(saiMood.v)!.label.toLowerCase()}`, s: low >= 3 ? `${low} días seguidos. Un mensajito, y estar ahí sin preguntar.` : 'Un mensajito puede ayudar.', c: 'var(--red)' })
  late.forEach(h => alerts.push({ t: `${h.name} pendiente`, s: `Recordatorio de las ${h.remindAt}`, c: 'var(--yellow)' }))
  const full = me.total > 0 && me.done === me.total
  const ag = useAgendaToday('j')
  ag.warns.forEach(w => alerts.push({ t: w.e.title, s: w.days === 1 ? 'Mañana' : `En ${w.days} días`, c: 'var(--accent)' }))
  const nextEv = ag.occs.find(o => o.time && o.time >= now)

  return (
    <>
      <div className="checker" />
      <p className="kpi-l">{fmtDate()}</p>
      <h1 className="large-title">Pit Wall</h1>
      {full && <div className="card flag" role="status"><span className="checkflag" /> <b>Bandera a cuadros</b><span className="sub">Todos los hábitos de hoy cumplidos</span></div>}
      <Parrilla done={me.done} total={me.total} />
      <div className="grid2" style={{ marginTop: 14 }}>
        <Kpi label="Hábitos" value={`${me.done}/${me.total}`} foot={`${me.pts} de ${me.max} pts · racha ${me.streak}`} gauge={me.pct} />
        <Kpi label="Agenda" value={String(ag.occs.length)} foot={nextEv ? `${nextEv.time} ${nextEv.title}` : 'eventos hoy'} />
        <BalanceKpi />
        <Kpi label={`${p.s.name} hoy`} value={moodInfo(saiMood?.v)?.e ?? '—'} foot={`${sai.done}/${sai.total} hábitos · racha ${sai.streak}`} />
      </div>
      <h2 className="section-h">Alertas</h2>
      <div className="group">
        {alerts.length === 0 && <div className="row"><span className="grow det">Sin alertas</span></div>}
        {alerts.map((a, i) => <div key={i} className="row"><span className="dot" style={{ background: a.c }} /><span className="grow">{a.t}{a.s && <span className="sub">{a.s}</span>}</span></div>)}
      </div>
      <h2 className="section-h">Hábitos de hoy</h2>
      <HabitList who="j" />
      <LegalCountdown who="j" />
      <FeHoy who="j" />
      <Mensajitos who="j" />
      <Pomodoro compact />
      <h2 className="section-h">Pregunta del día</h2>
      <Pregunta who="j" />
      <h2 className="section-h">Agenda de hoy</h2>
      <AgendaToday who="j" />
      <h2 className="section-h">Carrera</h2>
      <GPMini who="j" />
      <h2 className="section-h">Ánimo</h2>
      <div className="group"><MoodChip p="j" viewer="j" onClick={() => setMood(true)} /><MoodChip p="s" viewer="j" /></div>
      {mood && <MoodSheet who="j" onClose={() => setMood(false)} />}
    </>
  )
}

function Kpi({ label, value, foot, gauge }: { label: string; value: string; foot: string; gauge?: number }) {
  return (
    <div className="card" style={{ display: 'grid', gap: 4 }}>
      <span className="kpi-l">{label}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {gauge !== undefined && <Tach v={gauge} />}
        <span className="kpi-v">{value}</span>
      </div>
      <span style={{ fontSize: 12, color: 'var(--label2)' }}>{foot}</span>
    </div>
  )
}

/** Tacómetro: arco de 240° que se llena con el % de puntos del día. */
export function Tach({ v, size = 40 }: { v: number; size?: number }) {
  const r = 16, c = 2 * Math.PI * r, arc = c * (240 / 360)
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <g transform="rotate(150 20 20)">
        <circle cx="20" cy="20" r={r} fill="none" stroke="var(--fill)" strokeWidth="4" strokeDasharray={`${arc} ${c}`} strokeLinecap="round" />
        <circle cx="20" cy="20" r={r} fill="none" stroke={v >= 0.6 ? 'var(--green)' : 'var(--accent)'} strokeWidth="4" strokeDasharray={`${arc * v} ${c}`} strokeLinecap="round" />
      </g>
    </svg>
  )
}

/* ================= Saimar · Girasol (tablero de corcho) ================= */
function HoySaimar() {
  const now = new Date()
  const g = saludoDe(now, today())
  const me = useDay('s', 's')
  const m = moodOf(useMoods(), 's')
  const [mood, setMood] = useState(false)
  const full = me.total > 0 && me.done === me.total
  return (
    <>
      <p className="subtitle" style={{ margin: 0 }}>{fmtDate()}</p>
      <Suspense><Tarjeta /></Suspense>
      <Board>
        <Note i={0} washi className="al-greet">
          <Sky done={me.done} total={me.total} now={now} />
          <h1 className="hand">{g.t}, Sai {g.e}</h1>
          <span className="sub">{g.s}</span>
        </Note>
        <Note i={1}><PetRow /></Note>
        <Note i={0}>
          <span className="hand" style={{ fontSize: 24 }}>“Yo estoy contigo y te guardaré por dondequiera que vayas”</span>
          <span className="sub">Génesis 28:15</span>
        </Note>
        <div className="grid2">
          <button className="pin-note" style={{ rotate: '-2deg', textAlign: 'left' }} onClick={() => setMood(true)}>
            <b>¿Cómo estás?</b><span style={{ fontSize: 34 }}>{moodInfo(m?.v)?.e ?? '🤍'}</span><span className="sub">{m ? moodInfo(m.v)!.label : 'Toca para contarme'}</span>
          </button>
          <div className="pin-note" style={{ rotate: '2deg' }}>
            <b>Hábitos</b><span className="hand" style={{ fontSize: 34, lineHeight: 1 }}>{me.done}/{me.total}</span>
            <span className="sub">{full ? '¡Día completo! 🌻' : `racha ${me.streak} ${me.streak === 1 ? 'día' : 'días'}`}</span>
          </div>
        </div>
        <Note i={1} paper washi>
          <h2 className="section-h">Mis hábitos</h2>
          {me.total === 0 ? <EmptyCow>Hoy no tienes hábitos. ¡Día libre, mi niña!</EmptyCow> : <HabitList who="s" />}
        </Note>
        <Mensajitos who="s" />
        <FraseDia />
        <LegalCountdown />
        <FeHoy who="s" />
        <Pomodoro compact />
        <MiDia who="s" />
        <Pregunta who="s" />
        <GPMini who="s" />
        <Note i={1} paper>
          <h2 className="section-h">Juanda hoy</h2>
          <div className="group"><MoodChip p="j" viewer="s" /></div>
        </Note>
      </Board>
      {mood && <MoodSheet who="s" onClose={() => setMood(false)} />}
    </>
  )
}
