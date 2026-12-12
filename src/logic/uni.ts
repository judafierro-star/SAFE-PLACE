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

/** Compat: horario viejo en texto. */
export const hasSlots = (c: { slots?: Slot[] }) => !!c.slots?.length
export { addDays }
