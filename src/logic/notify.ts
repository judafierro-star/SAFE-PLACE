/**
 * Qué notificaciones mandar en una ventana de tiempo. Lo usa el envío programado
 * (scripts/notify.ts, en GitHub Actions); es puro para poder probarlo.
 */
import type { Person } from '../data/types'
import { dayOccs, occursOn, warnings, type Ev } from './agenda'
import { addDays, key } from './dates'
import { habitsFor, isDone, valueOf, type Checks, type Habit } from './habits'
import type { Post } from './posts'

export interface Prefs { habits: boolean; agenda: boolean; muro: boolean; resumen: boolean; quietFrom: string; quietTo: string }
export const DEFAULT_PREFS: Prefs = { habits: true, agenda: true, muro: true, resumen: true, quietFrom: '22:00', quietTo: '06:30' }
export interface Note { who: Person; type: keyof Omit<Prefs, 'quietFrom' | 'quietTo'>; title: string; body: string; url: string; tag: string }
export interface NotifyData { habits: Habit[]; events: Ev[]; posts: Post[]; checks: Checks; names: Record<Person, string>; since: string }

const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
const at = (date: string, time: string) => { const [y, m, d] = date.split('-').map(Number); const [h, mi] = time.split(':').map(Number); return new Date(y, m - 1, d, h, mi) }
export const inQuiet = (t: string, p: Prefs) => p.quietFrom <= p.quietTo ? t >= p.quietFrom && t < p.quietTo : t >= p.quietFrom || t < p.quietTo

export function compute(d: NotifyData, now: Date, last: Date): Note[] {
  const out: Note[] = []
  const t = key(now)
  const due = (date: string, time: string) => { const x = at(date, time); return x > last && x <= now }
  const other = (p: Person): Person => (p === 'j' ? 's' : 'j')

  for (const p of ['j', 's'] as Person[]) {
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
      if (before > last && before <= now) out.push({ who: p, type: 'agenda', title: `📅 En 30 min: ${e.title}`, body: [e.time, e.place].filter(Boolean).join(' · '), url: '/?go=agenda', tag: `e-${e.id}-${t}` })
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
    // Revisión del domingo (19:00) para Juanda
    if (p === 'j' && now.getDay() === 0 && due(t, '19:00')) out.push({ who: p, type: 'resumen', title: '📝 Revisión del domingo', body: '¿Cómo te fue esta semana? Tómate 5 minutos.', url: '/?go=vida', tag: `rev-${t}` })
  }
  return out
}

/** Filtra por preferencias y horas de silencio de cada dispositivo. */
export function allowed(n: Note, prefs: Prefs, now: Date) {
  return prefs[n.type] !== false && !inQuiet(hm(now), prefs)
}
export { addDays }
