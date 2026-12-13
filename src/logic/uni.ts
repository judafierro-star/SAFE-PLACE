/** Lógica pura de Universidad: notas (escala 0-5, se pasa con 3.0), horario y pendientes. */
import { addDays, weekday } from './dates'

export const PASS = 3
export const MAX_GRADE = 5

export interface Slot { day: number; start: string; end: string; room?: string; building?: string }
export interface GradeLike { weight: number; grade?: number | null }

export function courseStats(gs: GradeLike[]) {
  const graded = gs.filter(g => g.grade != null && !isNaN(g.grade as number))
  const w = graded.reduce((s, g) => s + g.weight, 0)
  const acc = graded.reduce((s, g) => s + (g.grade as number) * g.weight, 0)
  const left = Math.max(0, 100 - gs.reduce((s, g) => s + g.weight, 0)) + gs.filter(g => g.grade == null).reduce((s, g) => s + g.weight, 0)
  const avg = w ? acc / w : null
  const need = left > 0 ? (PASS * 100 - acc) / left : null
  return { avg, acum: acc / 100, w, left, need }
}

/** Texto de "lo que necesitas sacar" para llegar a 3.0. */
export function needText(s: ReturnType<typeof courseStats>): string {
  if (s.need == null) return s.acum >= PASS ? 'Aprobada ✅' : 'Sin cortes por evaluar'
  if (s.need <= 0) return 'Ya pasaste, pase lo que pase ✅'
  if (s.need > MAX_GRADE) return `Necesitas ${s.need.toFixed(1)}: ya no alcanza ⚠️`
  return `Necesitas ${s.need.toFixed(1)} en el ${Math.round(s.left)}% que falta`
}

export function semesterAvg(items: { avg: number | null; credits: number }[]): number | null {
  const l = items.filter(x => x.avg != null)
  const cr = l.reduce((s, x) => s + (x.credits || 1), 0)
  return cr ? l.reduce((s, x) => s + x.avg! * (x.credits || 1), 0) / cr : null
}

export const timeMin = (t: string) => { const [h, m] = t.split(':').map(Number); return (h || 0) * 60 + (m || 0) }
export const slotText = (s: Slot) => `${s.start}–${s.end}${s.room ? ' · ' + s.room : ''}${s.building ? ' · ' + s.building : ''}`

/** Clases (materia + franja) de un día concreto (YYYY-MM-DD), ordenadas por hora. */
export function classesOn<C extends { slots?: Slot[] }>(courses: C[], date: string): { c: C; slot: Slot }[] {
  const wd = weekday(date)
  const out: { c: C; slot: Slot }[] = []
  for (const c of courses) for (const slot of c.slots ?? []) if (slot.day === wd) out.push({ c, slot })
  return out.sort((a, b) => timeMin(a.slot.start) - timeMin(b.slot.start))
}

/* ---------- pendientes ---------- */
export type TaskKind = 'tarea' | 'parcial' | 'quiz' | 'exposición' | 'otro'
export const TASK_KINDS: TaskKind[] = ['tarea', 'parcial', 'quiz', 'exposición', 'otro']
export const TASK_ICON: Record<TaskKind, string> = { tarea: '📝', parcial: '📚', quiz: '❓', exposición: '🎤', otro: '📌' }
export interface TaskLike { kind: TaskKind; date: string; time?: string; done?: boolean }

export const daysBetween = (a: string, b: string) => {
  const p = (k: string) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) }
  return Math.round((p(b) - p(a)) / 864e5)
}

/** Pendientes sin hacer, por fecha y hora. */
export function pending<T extends TaskLike>(ts: T[]): T[] {
  return ts.filter(t => !t.done).sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '99').localeCompare(b.time ?? '99'))
}

export function nextTask<T extends TaskLike>(ts: T[], today: string): T | null {
  const p = pending(ts)
  return p.find(t => t.date >= today) ?? p[0] ?? null
}

export interface Alert { level: 'hoy' | 'mañana' | 'pronto' | 'libre'; text: string }
/** Aviso destacado: parciales en los próximos 7 días; si no hay pendientes, "¡Al día!". */
export function alertFor<T extends TaskLike & { title?: string }>(ts: T[], today: string): Alert {
  const p = pending(ts).filter(t => t.date >= today && daysBetween(today, t.date) <= 7)
  const parcial = p.find(t => t.kind === 'parcial')
  if (parcial) {
    const n = daysBetween(today, parcial.date)
    if (n === 0) return { level: 'hoy', text: '¡Parcial hoy!' }
    if (n === 1) return { level: 'mañana', text: 'Parcial mañana' }
    return { level: 'pronto', text: `Parcial en ${n} días` }
  }
  if (p.length) {
    const t = p[0], n = daysBetween(today, t.date)
    const what = t.kind === 'otro' ? 'Pendiente' : t.kind[0].toUpperCase() + t.kind.slice(1)
    return { level: n === 0 ? 'hoy' : n === 1 ? 'mañana' : 'pronto', text: n === 0 ? `${what} hoy` : n === 1 ? `${what} mañana` : `${what} en ${n} días` }
  }
  return { level: 'libre', text: '¡Al día!' }
}

export const CHEER = [
  '¡Eso! Una menos 💜', '¡Qué orgullo de ti! 🌻', 'Lo hiciste, como siempre 💪', '¡Bien hecho! Respira y celebra 🎉',
  'Paso a paso, y mira cuánto avanzas ✨', '¡Esa es mi Saimar! 🌟', 'Una cosa menos en la cabeza 🧠💜', '¡Lo lograste! Te lo mereces 🥳',
]
export const cheer = (r = Math.random()) => CHEER[Math.floor(r * CHEER.length) % CHEER.length]

/* ---------- modo estudio ---------- */
export function studyProgress(topics: { done?: boolean }[]) {
  const n = topics.length, d = topics.filter(t => t.done).length
  return { n, done: d, pct: n ? Math.round((d / n) * 100) : 0 }
}
export function studyPhrase(pct: number): string {
  if (pct <= 0) return 'Empecemos con un solo tema…'
  if (pct < 50) return 'Vas encaminada…'
  if (pct < 100) return 'Ya casi…'
  return '¡Todo repasado! Ahora a confiar en ti 💜'
}


/* ---------- choques de horario ---------- */
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
export interface Clash { day: number; a: { course: string; name: string; slot: number }; b: { course: string; name: string; slot: number }; start: string; end: string }
const hm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`

/** Franjas que se solapan el mismo día (entre materias distintas o dentro de la misma). Rozarse (fin = inicio) no es choque. */
export function clashes<C extends { id?: string; name: string; slots?: Slot[] }>(courses: C[]): Clash[] {
  const all: { course: string; name: string; slot: number; s: Slot }[] = []
  courses.forEach((c, ci) => (c.slots ?? []).forEach((s, slot) => all.push({ course: c.id ?? String(ci), name: c.name, slot, s })))
  const out: Clash[] = []
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const x = all[i], y = all[j]
    if (x.s.day !== y.s.day) continue
    const st = Math.max(timeMin(x.s.start), timeMin(y.s.start)), en = Math.min(timeMin(x.s.end), timeMin(y.s.end))
    if (st < en) out.push({ day: x.s.day, a: { course: x.course, name: x.name, slot: x.slot }, b: { course: y.course, name: y.name, slot: y.slot }, start: hm(st), end: hm(en) })
  }
  return out.sort((p, q) => p.day - q.day || timeMin(p.start) - timeMin(q.start))
}
export function clashText(c: Clash): string {
  const who = c.a.course === c.b.course ? `${c.a.name} se cruza consigo misma` : `${c.a.name} y ${c.b.name}`
  return `${who} el ${DIAS[c.day] ?? 'día'} ${c.start}–${c.end}`
}
/** ¿La franja (course, slot) está en algún choque? */
export const slotClashes = (cs: Clash[], course: string, slot: number) => cs.some(c => (c.a.course === course && c.a.slot === slot) || (c.b.course === course && c.b.slot === slot))

/* ---------- Mi día ---------- */
export type DayKind = 'clase' | 'evento' | 'pendiente' | 'parcial'
export interface DayItem { id: string; kind: DayKind; icon: string; title: string; time?: string; end?: string; place?: string; color?: string; done?: boolean }
export interface DayPlan { timed: DayItem[]; untimed: DayItem[]; upcoming: (DayItem & { days: number })[]; current: string | null; next: { item: DayItem; inMin: number } | null }
interface OccLike { id: string; title: string; time?: string; auto?: boolean; ev?: { end?: string; place?: string } }

/** Arma "Mi día": clases, eventos y pendientes de hoy en orden por hora; parciales próximos (≤ 7 días) aparte. `nowMin` = minutos desde 00:00 (null = sin marcar "ahora"). */
export function dayPlan(o: {
  date: string; nowMin: number | null
  courses: { id?: string; name: string; color?: string; campus?: string; slots?: Slot[] }[]
  occs: OccLike[]
  tasks: { id: string; title: string; kind: TaskKind; date: string; time?: string; done?: boolean }[]
}): DayPlan {
  const items: DayItem[] = []
  for (const { c, slot } of classesOn(o.courses, o.date))
    items.push({ id: `c${c.id ?? c.name}${slot.start}`, kind: 'clase', icon: '🎓', title: c.name, time: slot.start, end: slot.end, place: [slot.room, slot.building ?? c.campus].filter(Boolean).join(' · ') || undefined, color: c.color })
  for (const oc of o.occs) {
    if (oc.auto && !oc.time) continue
    items.push({ id: 'e' + oc.id, kind: 'evento', icon: '📅', title: oc.title, time: oc.time, end: oc.ev?.end, place: oc.ev?.place })
  }
  for (const t of o.tasks) if (t.date === o.date)
    items.push({ id: 't' + t.id, kind: t.kind === 'parcial' ? 'parcial' : 'pendiente', icon: TASK_ICON[t.kind], title: t.title, time: t.time, done: t.done })
  const byTime = (a: DayItem, b: DayItem) => timeMin(a.time!) - timeMin(b.time!)
  const timed = items.filter(i => i.time).sort(byTime), untimed = items.filter(i => !i.time)
  const upcoming = o.tasks.filter(t => t.kind === 'parcial' && !t.done && t.date > o.date && daysBetween(o.date, t.date) <= 7)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(t => ({ id: 'u' + t.id, kind: 'parcial' as const, icon: TASK_ICON.parcial, title: t.title, time: t.time, days: daysBetween(o.date, t.date) }))
  let current: string | null = null, next: DayPlan['next'] = null
  if (o.nowMin != null) {
    const n = o.nowMin
    const cur = timed.find(i => !i.done && timeMin(i.time!) <= n && i.end && timeMin(i.end) > n)
    current = cur?.id ?? null
    const nx = timed.find(i => !i.done && timeMin(i.time!) > n)
    if (nx) next = { item: nx, inMin: timeMin(nx.time!) - n }
  }
  return { timed, untimed, upcoming, current, next }
}
export const inText = (m: number) => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}`

/** Compat: horario viejo en texto. */
export const hasSlots = (c: { slots?: Slot[] }) => !!c.slots?.length
export { addDays }
