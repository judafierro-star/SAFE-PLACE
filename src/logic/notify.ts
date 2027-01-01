/**
 * Qué notificaciones mandar en una ventana de tiempo. Lo usa el envío programado
 * (scripts/notify.ts, en GitHub Actions); es puro para poder probarlo.
 */
import type { Person } from '../data/types'
import { dayOccs, occursOn, warnings, type Ev } from './agenda'
import { addDays, key } from './dates'
import { habitsFor, isDone, valueOf, type Checks, type Habit } from './habits'
import type { Post } from './posts'
import type { GiftLog } from './regalo'

export interface Prefs {
  habits: boolean; agenda: boolean; muro: boolean; resumen: boolean
  respuestas: boolean; ore: boolean; presupuesto: boolean; diezmo: boolean; animo: boolean; viaje: boolean
  /** Sin uso: iguales = nunca callar. Se guardan así para las versiones viejas del servidor. */
  quietFrom: string; quietTo: string
}
export const DEFAULT_PREFS: Prefs = { habits: true, agenda: true, muro: true, resumen: true, respuestas: true, ore: true, presupuesto: true, diezmo: true, animo: true, viaje: true, quietFrom: '00:00', quietTo: '00:00' }
export interface Note {
  who: Person; type: keyof Omit<Prefs, 'quietFrom' | 'quietTo'>; title: string; body: string; url: string; tag: string
  /** Si existe, el aviso se manda una sola vez: el envío guarda esta marca en meta/notify cuando se entrega. */
  mark?: string
}
export interface PrayedFor { date: string; to: Person; by: Person; ts: number }
export interface BudgetLite { by: Person; cat: string; amount: number }
export interface TxLite { by: Person; type: string; cat: string; amount: number; date: string; note?: string }
export interface NotifyData {
  habits: Habit[]; events: Ev[]; posts: Post[]; checks: Checks; names: Record<Person, string>; since: string
  giftLogs?: GiftLog[]
  /** Avisos de Nuestra ruta: los calcula la página al guardar, cada uno con su hora exacta. */
  ruta?: Record<string, { t: number; ti: string; tx: string }>
  prayed?: PrayedFor[]; budgets?: BudgetLite[]; txs?: TxLite[]
  moods?: Record<string, { v: number }>
  /** Marcas de avisos únicos ya enviados (meta/notify.marks). */
  marks?: Record<string, unknown>
}

/** Días seguidos con ánimo 1-2 hasta `t` (o ayer si hoy aún no hay registro). Devuelve días y fecha de inicio de la racha. */
export function lowStreak(moods: Record<string, { v: number }>, p: Person, t: string) {
  let d = moods[`${t}_${p}`] ? t : addDays(t, -1), n = 0, start = ''
  while (moods[`${d}_${p}`] && moods[`${d}_${p}`].v <= 2) { n++; start = d; d = addDays(d, -1) }
  return { n, start }
}
const TITHE = /diezmo|ofrenda/i

const at = (date: string, time: string) => { const [y, m, d] = date.split('-').map(Number); const [h, mi] = time.split(':').map(Number); return new Date(y, m - 1, d, h, mi) }

export function compute(d: NotifyData, now: Date, last: Date): Note[] {
  const out: Note[] = []
  const t = key(now)
  const due = (date: string, time: string) => { const x = at(date, time); return x > last && x <= now }
  const other = (p: Person): Person => (p === 'j' ? 's' : 'j')

  for (const p of ['j', 's'] as Person[]) {
    for (const [id, x] of Object.entries(d.ruta ?? {})) if (x?.t > last.getTime() && x.t <= now.getTime())
      out.push({ who: p, type: 'viaje', title: x.ti, body: x.tx, url: '/?go=mas', tag: `ruta-${id}-${x.t}` })
    // Hábitos con hora de recordatorio, si aún no están hechos
    for (const h of habitsFor(d.habits, p, t)) {
      if (h.remindAt && due(t, h.remindAt) && !isDone(h, valueOf(d.checks, p, t, h.id)))
        out.push({ who: p, type: 'habits', title: `⏰ ${h.name}`, body: h.goal ? `Meta: ${h.goal.n} ${h.goal.unit}` : 'Es la hora de tu hábito', url: '/?go=hoy', tag: `h-${h.id}-${t}` })
    }
    // Eventos: 30 minutos antes
    const mine = d.events.filter(e => e.by === p || e.vis !== 'privado')
    for (const e of mine) {
      if (!e.time || !occursOn(e, t)) continue
      const start = at(t, e.time), before = new Date(start.getTime() - 30 * 60e3)
      if (before > last && before <= now && start > now) out.push({ who: p, type: 'agenda', title: `📅 En ${Math.ceil((start.getTime() - now.getTime()) / 60e3)} min: ${e.title}`, body: [e.time, e.place].filter(Boolean).join(' · '), url: '/?go=agenda', tag: `e-${e.id}-${t}` })
    }
    // Resumen de la mañana (7:00): agenda de hoy, avisos y sorpresas
    if (due(t, '07:00')) {
      const occs = dayOccs(d.events, p, t, d.since)
      const warns = warnings(d.events, p, t).filter(w => w.days > 0)
      const hs = habitsFor(d.habits, p, t).length
      const lines = [
        occs.length ? `Hoy: ${occs.slice(0, 3).map(o => (o.time ? o.time + ' ' : '') + o.title).join(', ')}${occs.length > 3 ? '…' : ''}` : '',
        warns.length ? `Pronto: ${warns.slice(0, 2).map(w => `${w.e.title} en ${w.days} ${w.days === 1 ? 'día' : 'días'}`).join(', ')}` : '',
        hs ? `${hs} hábitos para hoy` : '',
      ].filter(Boolean)
      if (lines.length) out.push({ who: p, type: 'resumen', title: p === 'j' ? '🏁 Briefing del día' : '🌻 Buenos días', body: lines.join('\n'), url: '/?go=hoy', tag: `r-${t}` })
      const gifts = d.posts.filter(x => x.by === other(p) && x.until === t && !x.opened)
      if (gifts.length) out.push({ who: p, type: 'muro', title: '🎁 Tienes una sorpresa', body: `${d.names[other(p)]} te dejó algo para hoy`, url: '/?go=nosotros', tag: `g-${t}` })
    }
    // Muro: mensajes nuevos del otro que aún no ha visto
    const fresh = d.posts.filter(x => x.by === other(p) && x.ts > last.getTime() && x.ts <= now.getTime() && (!x.until || x.until <= t) && !x.seen?.[p])
    if (fresh.length) {
      const f = fresh[fresh.length - 1]
      const what = f.sticker ? 'te mandó un sticker' : f.img ? 'subió una foto' : f.kind === 'reto' ? 'te puso un reto' : f.kind === 'gratitud' ? 'escribió una gratitud' : 'te dejó un mensaje'
      out.push({ who: p, type: 'muro', title: `💌 ${d.names[other(p)]} ${fresh.length > 1 ? `te dejó ${fresh.length} mensajes` : what}`, body: f.text?.slice(0, 120) || 'Toca para ver el muro', url: '/?go=nosotros', tag: `m-${f.id}` })
    }
    // Respuestas del otro a tus publicaciones
    const newReplies = d.posts.filter(x => x.by === p).flatMap(x => (x.replies ?? []).filter(r => r.by === other(p) && r.ts > last.getTime() && r.ts <= now.getTime()).map(r => ({ x, r })))
    if (newReplies.length) {
      const { x, r } = newReplies[newReplies.length - 1]
      out.push({ who: p, type: 'respuestas', title: `💬 ${d.names[other(p)]} ${newReplies.length > 1 ? `te respondió ${newReplies.length} veces` : 'te respondió'}`, body: r.text?.slice(0, 120) || 'Toca para ver el muro', url: '/?go=nosotros', tag: `rp-${x.id}-${r.ts}` })
    }
    // Calendario de casillas: lo que responde o usa quien lo recibe
    const gl = p === 'j' ? (d.giftLogs ?? []).filter(x => x.by === 's' && x.kind !== 'visto' && x.ts > last.getTime() && x.ts <= now.getTime()) : []
    for (const x of gl.slice(-3)) out.push({ who: 'j', type: 'muro', title: x.kind === 'cupon' ? `🎟️ ${d.names.s} usó un cupón` : `💬 ${d.names.s} respondió a una casilla`, body: x.text?.slice(0, 120) || x.title, url: '/?go=mas', tag: `gl-${x.id}` })
    // "Oré por ti"
    const prayed = (d.prayed ?? []).filter(x => x.to === p && x.by !== p && x.ts > last.getTime() && x.ts <= now.getTime())
    if (prayed.length) out.push({ who: p, type: 'ore', title: `${d.names[other(p)]} oró por ti hoy 🙏`, body: 'Dios te tiene en su corazón', url: '/?go=nosotros', tag: `pr-${t}-${other(p)}` })
    // Presupuesto al 80 %, una vez por categoría y mes
    const month = t.slice(0, 7)
    for (const b of (d.budgets ?? []).filter(x => x.by === p && x.amount > 0)) {
      const spent = (d.txs ?? []).filter(x => x.by === p && x.type === 'gasto' && x.cat === b.cat && x.date.startsWith(month)).reduce((a, x) => a + x.amount, 0)
      const mark = `bud-${month}-${p}-${b.cat}`
      if (spent >= b.amount * 0.8 && !d.marks?.[mark]) {
        const pct = Math.round((spent / b.amount) * 100)
        out.push({ who: p, type: 'presupuesto', title: `💸 ${b.cat}: ${pct}% del presupuesto`, body: pct >= 100 ? 'Ya superaste el presupuesto de este mes' : 'Vas al 80% o más de lo presupuestado este mes', url: '/?go=vida', tag: mark, mark })
      }
    }
    // Diezmo: días 5 y 20 a las 9:00 si hay ingresos del mes y ningún diezmo/ofrenda
    if ((t.endsWith('-05') || t.endsWith('-20')) && due(t, '09:00')) {
      const mine = (d.txs ?? []).filter(x => x.by === p && x.date.startsWith(month))
      if (mine.some(x => x.type === 'ingreso') && !mine.some(x => x.type === 'gasto' && (TITHE.test(x.cat) || TITHE.test(x.note ?? ''))))
        out.push({ who: p, type: 'diezmo', title: '⛪ Diezmo y ofrendas', body: 'Este mes tienes ingresos y aún no registras tu diezmo', url: '/?go=vida', tag: `dz-${t}-${p}` })
    }
    // Ánimo bajo de Saimar → aviso a Juanda, una vez por racha
    if (p === 'j' && d.moods) {
      const { n, start } = lowStreak(d.moods, 's', t), mark = `mood-s-${start}`
      if (n >= 2 && !d.marks?.[mark])
        out.push({ who: 'j', type: 'animo', title: `💜 ${d.names.s} ha tenido días difíciles`, body: 'Escríbele, un mensaje tuyo ayuda', url: '/?go=nosotros', tag: mark, mark })
    }
    // Revisión del domingo (19:00) para Juanda
    if (p === 'j' && now.getDay() === 0 && due(t, '19:00')) out.push({ who: p, type: 'resumen', title: '📝 Revisión del domingo', body: '¿Cómo te fue esta semana? Tómate 5 minutos.', url: '/?go=vida', tag: `rev-${t}` })
  }
  return out
}

/** ¿El dispositivo quiere este tipo de aviso? A cualquier hora: no hay horas de silencio. */
export function allowed(n: Note, prefs: Prefs) {
  return prefs[n.type] !== false
}
export { addDays }
